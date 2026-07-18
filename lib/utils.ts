import type { Client, Meal, MealSlot } from './types';

const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];

// 날짜 포맷 유틸
export function dstr(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today(): string {
  return dstr(new Date());
}

export function formatKDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return `${d.getMonth() + 1}/${d.getDate()}(${DAY_NAMES[d.getDay()]})`;
}

// 약속 시작 시각 (time 비면 슬롯 기본값)
export function mealStart(m: Meal): Date {
  const t = m.time || (m.slot === 'dinner' ? '18:30' : m.slot === 'golf' ? '07:00' : '12:00');
  const [hh, mm] = t.split(':').map(Number);
  const d = new Date(`${m.date}T00:00:00`);
  d.setHours(hh || 0, mm || 0, 0, 0);
  return d;
}

// 시작 시각이 현재보다 이전이면 지난 약속
export function isMealPast(m: Meal, at: Date = new Date()): boolean {
  return mealStart(m).getTime() <= at.getTime();
}

// 유효한 약속 (취소 제외)
export function validMeals(meals: Meal[]): Meal[] {
  return meals.filter((m) => m.status !== 'cancelled');
}

// 마지막 식사일 맵 (고객ID → 날짜)
export function lastMealMap(meals: Meal[]): Record<string, string> {
  const map: Record<string, string> = {};
  validMeals(meals).forEach((m) => {
    if (!isMealPast(m)) return;
    (m.client_ids || []).forEach((id) => {
      if (!map[id] || m.date > map[id]) map[id] = m.date;
    });
  });
  return map;
}

// 날짜 차이 (일)
export function daysSince(dateStr: string): number {
  return Math.floor((new Date(today()).getTime() - new Date(dateStr).getTime()) / 86400000);
}

// 관리 주기
export function clientCycle(c: Client, defaultCycle: number = 30): number {
  return c.cycle_days || defaultCycle;
}

// 고객 이름 목록
export function clientNames(ids: string[], clients: Client[]): string {
  const byId = Object.fromEntries(clients.map((c) => [c.id, c]));
  return (ids || [])
    .map((id) => byId[id]?.name || '?')
    .join(', ') || '-';
}

// 약속 표시 라벨
export function mealLabel(m: Meal, clients: Client[]): string {
  const names = clientNames(m.client_ids || [], clients);
  if (names && names !== '-') return names;
  if (m.title?.trim()) return m.title.trim();
  if (m.memo?.trim()) return m.memo.trim();
  return m.source === 'google' ? '(구글 일정)' : '(이름 없음)';
}

// 슬롯 한글 라벨
export function slotLabel(slot: MealSlot): string {
  return slot === 'lunch' ? '점심' : slot === 'dinner' ? '저녁' : '골프';
}

// 슬롯 이모지
export function slotEmoji(slot: MealSlot): string {
  return slot === 'lunch' ? '☀️' : slot === 'dinner' ? '🌙' : '⛳';
}

// 주간 날짜 배열 (월~일)
export function weekDates(weekOffset: number = 0): string[] {
  const now = new Date();
  const mon = new Date(now);
  mon.setDate(now.getDate() - ((now.getDay() + 6) % 7) + weekOffset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return dstr(d);
  });
}

// 뱃지 상태 계산
export function badgeStatus(
  clientId: string,
  lmMap: Record<string, string>,
  cycle: number
): 'gray' | 'red' | 'amber' | 'green' {
  const lastDate = lmMap[clientId];
  if (!lastDate) return 'gray';
  const elapsed = daysSince(lastDate);
  if (elapsed >= cycle) return 'red';
  if (elapsed >= cycle * 0.7) return 'amber';
  return 'green';
}

// 뱃지 텍스트
export function badgeText(
  clientId: string,
  lmMap: Record<string, string>,
  cycle: number
): string {
  const lastDate = lmMap[clientId];
  if (!lastDate) return '첫 식사 대기';
  const elapsed = daysSince(lastDate);
  if (elapsed >= cycle) return `${elapsed}일 경과 ⚠️`;
  return `${elapsed}일 전`;
}

// 만남 횟수 맵
export function meetCountMap(
  meals: Meal[],
  from?: string
): Record<string, number> {
  const cnt: Record<string, number> = {};
  validMeals(meals)
    .filter((m) => isMealPast(m) && (!from || m.date >= from))
    .forEach((m) =>
      (m.client_ids || []).forEach((id) => {
        cnt[id] = (cnt[id] || 0) + 1;
      })
    );
  return cnt;
}

// person_key for Remember import dedup
export function personKey(name: string, phone: string, company: string): string {
  const n = (name || '').replace(/\s/g, '');
  const p = (phone || '').replace(/\D/g, '');
  if (p) return `${n}|p:${p}`;
  const c = (company || '').toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
  return `${n}|c:${c}`;
}
