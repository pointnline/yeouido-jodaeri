import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { parseIcs, toMin } from '@/lib/ics';
import type { Meal, Settings } from '@/lib/types';

// 일정 제목에서 고객 이름 매칭 (긴 이름 우선, 2글자 이상)
function matchClientsInSummary(
  summary: string,
  clients: { id: string; name: string; active: boolean }[]
): string[] {
  if (!summary) return [];
  const hits: string[] = [];
  const used = new Set<string>();
  const ranked = clients
    .filter((c) => c.active !== false && (c.name || '').trim().length >= 2)
    .sort((a, b) => b.name.length - a.name.length);

  for (const c of ranked) {
    const name = c.name.trim();
    if (summary.includes(name) && !used.has(c.id)) {
      hits.push(c.id);
      used.add(c.id);
    }
  }
  return hits;
}

export async function POST() {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ ok: false, reason: 'unauthorized' }, { status: 401 });
    }

    // 설정 조회
    const { data: settingsRow } = await supabase
      .from('settings')
      .select('*')
      .eq('user_id', user.id)
      .single();

    const settings = settingsRow as Settings | null;
    const icsUrl = (settings?.ics_url || '').trim();
    if (!icsUrl) {
      return NextResponse.json({ ok: false, reason: 'no_url', events: 0, new: 0, updated: 0, linked: 0 });
    }

    // ICS 가져오기 (서버 사이드 — CORS 우회)
    let raw: string;
    try {
      const resp = await fetch(icsUrl, {
        headers: { 'User-Agent': 'meal-crm-web/1.0' },
        signal: AbortSignal.timeout(20000),
      });
      raw = await resp.text();
    } catch (e) {
      return NextResponse.json({ ok: false, reason: `fetch_error: ${e}`, events: 0, new: 0, updated: 0, linked: 0 });
    }

    const slotConfig = settings?.slot_config || undefined;
    const allEvents = parseIcs(raw, slotConfig);
    const targets = allEvents.filter((e) => ['lunch', 'dinner', 'golf'].includes(e.slot) && e.uid);

    // 고객 목록
    const { data: clientsData } = await supabase
      .from('clients')
      .select('id, name, active')
      .eq('user_id', user.id);
    const clients = (clientsData || []) as { id: string; name: string; active: boolean }[];

    // 기존 약속 목록
    const { data: mealsData } = await supabase
      .from('meals')
      .select('*')
      .eq('user_id', user.id);
    const meals = (mealsData || []) as Meal[];

    const byUid: Record<string, number> = {};
    meals.forEach((m, i) => {
      if (m.gcal_uid) byUid[m.gcal_uid] = i;
    });

    let nNew = 0, nUpd = 0, nLink = 0;
    const toInsert: Partial<Meal>[] = [];
    const toUpdate: { id: string; data: Partial<Meal> }[] = [];

    for (const ev of targets) {
      const uid = ev.uid;
      const matched = matchClientsInSummary(ev.summary || '', clients);
      const base = {
        date: ev.date,
        slot: ev.slot as Meal['slot'],
        time: ev.time,
        place: (ev.location || '').trim(),
        title: (ev.summary || '').trim(),
        gcal_uid: uid,
        source: 'google' as const,
      };

      // 1) 이미 이 UID로 저장된 약속
      if (uid in byUid) {
        const old = meals[byUid[uid]];
        if (old.status === 'cancelled' || old.status === 'done') {
          const patch: Partial<Meal> = {};
          if (!(old.place || '').trim() && base.place) patch.place = base.place;
          if (!(old.title || '').trim() && base.title) patch.title = base.title;
          if (Object.keys(patch).length > 0) {
            toUpdate.push({ id: old.id, data: patch });
          }
          continue;
        }

        const patch: Partial<Meal> = {
          date: base.date,
          slot: base.slot,
          time: base.time,
          gcal_uid: base.gcal_uid,
          source: base.source,
        };
        if (!(old.title || '').trim() && base.title) patch.title = base.title;
        if (!(old.place || '').trim() && base.place) patch.place = base.place;

        // 고객: 기존 유지 + 신규 매칭만 추가 (삭제 금지)
        if (!(old.client_ids || []).length && matched.length) {
          patch.client_ids = matched;
        } else if (matched.length) {
          const seen = [...(old.client_ids || [])];
          for (const cid of matched) {
            if (!seen.includes(cid)) seen.push(cid);
          }
          patch.client_ids = seen;
        }

        toUpdate.push({ id: old.id, data: patch });
        nUpd++;
        continue;
      }

      // 2) 같은 날·슬롯·근접 시간 기존 약속에 UID 연결
      const tmin = toMin(ev.time);
      let linkIdx: number | null = null;
      for (let i = 0; i < meals.length; i++) {
        const m = meals[i];
        if (m.status === 'cancelled') continue;
        if (m.date !== ev.date || m.slot !== ev.slot) continue;
        if (Math.abs(toMin(m.time) - tmin) > 45) continue;
        const mids = new Set(m.client_ids || []);
        if (matched.length && mids.size && !matched.some((id) => mids.has(id))) continue;
        linkIdx = i;
        break;
      }

      if (linkIdx !== null) {
        const old = meals[linkIdx];
        const patch: Partial<Meal> = { gcal_uid: uid };
        if (!old.source) patch.source = old.source || 'app';
        if (!(old.title || '').trim()) patch.title = base.title;
        if (!(old.place || '').trim() && base.place) patch.place = base.place;
        if (!(old.client_ids || []).length && matched.length) {
          patch.client_ids = matched;
        }
        toUpdate.push({ id: old.id, data: patch });
        byUid[uid] = linkIdx;
        nLink++;
        continue;
      }

      // 3) 신규 저장
      toInsert.push({
        user_id: user.id,
        client_ids: matched,
        memo: '',
        status: 'planned',
        ...base,
      });
      nNew++;
    }

    // DB 반영
    if (toInsert.length > 0) {
      await supabase.from('meals').insert(toInsert);
    }
    for (const { id, data } of toUpdate) {
      await supabase.from('meals').update(data).eq('id', id);
    }

    return NextResponse.json({
      ok: true,
      new: nNew,
      updated: nUpd,
      linked: nLink,
      events: targets.length,
    });
  } catch (e) {
    return NextResponse.json({ ok: false, reason: String(e) }, { status: 500 });
  }
}
