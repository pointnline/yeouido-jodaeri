import type { CalendarEvent, SlotConfig } from './types';
import { DEFAULT_SLOT_CONFIG } from './types';

// ICS 접힌 줄 펴기 (RFC 5545: 다음 줄이 공백/탭으로 시작하면 앞줄에 이어붙임)
function unfoldIcs(text: string): string[] {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const out: string[] = [];
  for (const line of lines) {
    if ((line[0] === ' ' || line[0] === '\t') && out.length > 0) {
      out[out.length - 1] += line.slice(1);
    } else {
      out.push(line);
    }
  }
  return out;
}

// DTSTART/DTEND 값 → KST 기준 Date. 종일 일정은 null (식사 아님)
function parseIcsDt(value: string): Date | null {
  if (/^\d{8}$/.test(value)) return null; // 종일 일정

  const m = value.match(/^(\d{8})T(\d{6})(Z?)$/);
  if (!m) return null;

  const [, d, t, z] = m;
  const year = parseInt(d.slice(0, 4));
  const month = parseInt(d.slice(4, 6)) - 1;
  const day = parseInt(d.slice(6, 8));
  const hour = parseInt(t.slice(0, 2));
  const min = parseInt(t.slice(2, 4));
  const sec = parseInt(t.slice(4, 6));

  if (z === 'Z') {
    // UTC → KST (+9시간)
    const utc = new Date(Date.UTC(year, month, day, hour, min, sec));
    return new Date(utc.getTime() + 9 * 60 * 60 * 1000);
  }
  // TZID=Asia/Seoul 가정
  return new Date(year, month, day, hour, min, sec);
}

// 시간으로 점심/저녁/골프 분류
export function classifySlot(
  dt: Date,
  config?: { lunch?: SlotConfig; dinner?: SlotConfig; golf?: SlotConfig }
): 'lunch' | 'dinner' | 'golf' | 'other' {
  const h = dt.getHours() + dt.getMinutes() / 60;
  const lu = config?.lunch ?? DEFAULT_SLOT_CONFIG.lunch;
  const di = config?.dinner ?? DEFAULT_SLOT_CONFIG.dinner;
  const go = config?.golf ?? DEFAULT_SLOT_CONFIG.golf;

  if (lu.startHour <= h && h < lu.endHour) return 'lunch';
  if (di.startHour <= h && h < di.endHour) return 'dinner';
  if (go.startHour <= h && h < go.endHour) return 'golf';
  return 'other';
}

// ICS 텍스트 파싱 → 캘린더 이벤트 배열
export function parseIcs(
  raw: string,
  slotConfig?: { lunch?: SlotConfig; dinner?: SlotConfig; golf?: SlotConfig }
): CalendarEvent[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const winStart = new Date(today.getTime() - 35 * 86400000);
  const winEnd = new Date(today.getTime() + 45 * 86400000);

  const events: CalendarEvent[] = [];
  let cur: Record<string, string | Date | null> | null = null;

  for (const line of unfoldIcs(raw)) {
    if (line === 'BEGIN:VEVENT') {
      cur = {};
    } else if (line === 'END:VEVENT' && cur !== null) {
      const dt = cur._start as Date | null;
      if (dt && dt >= winStart && dt <= winEnd && cur._status !== 'CANCELLED') {
        const end = cur._end as Date | null;
        const pad = (n: number) => String(n).padStart(2, '0');
        events.push({
          date: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`,
          time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
          endTime: end ? `${pad(end.getHours())}:${pad(end.getMinutes())}` : '',
          summary: (cur.SUMMARY as string) || '(제목 없음)',
          location: (cur.LOCATION as string) || '',
          slot: classifySlot(dt, slotConfig),
          uid: (cur.UID as string) || '',
        });
      }
      cur = null;
    } else if (cur !== null && line.includes(':')) {
      const colonIdx = line.indexOf(':');
      const keyPart = line.slice(0, colonIdx);
      const val = line.slice(colonIdx + 1);
      const prop = keyPart.split(';')[0].toUpperCase();

      if (prop === 'DTSTART') {
        cur._start = parseIcsDt(val.trim());
      } else if (prop === 'DTEND') {
        cur._end = parseIcsDt(val.trim());
      } else if (prop === 'STATUS') {
        cur._status = val.trim().toUpperCase();
      } else if (['SUMMARY', 'LOCATION', 'UID'].includes(prop)) {
        cur[prop] = val
          .replace(/\\,/g, ',')
          .replace(/\\;/g, ';')
          .replace(/\\n/g, ' ')
          .trim();
      }
    }
  }

  events.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return events;
}

// 시간 문자열 → 분 단위
export function toMin(t: string): number {
  const parts = (t || '0:0').split(':');
  return parseInt(parts[0]) * 60 + parseInt(parts[1] || '0');
}
