'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Client, Meal, MealSlot, Settings } from '@/lib/types';
import {
  today, dstr, formatKDate, weekDates, validMeals, lastMealMap,
  clientCycle, daysSince, badgeStatus, badgeText, mealLabel,
  slotLabel, slotEmoji, meetCountMap, isMealPast, mealStart,
} from '@/lib/utils';
import { toMin } from '@/lib/ics';
import AdSlot from './AdSlot';

interface Props {
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
  meals: Meal[];
  setMeals: React.Dispatch<React.SetStateAction<Meal[]>>;
  settings: Settings;
  setSettings: React.Dispatch<React.SetStateAction<Settings | null>>;
  userId: string;
}

export default function Dashboard({ clients, setClients, meals, setMeals, settings, setSettings, userId }: Props) {
  const supabase = useMemo(() => createClient(), []);

  // 상태
  const [weekOffset, setWeekOffset] = useState(0);
  const [calStatus, setCalStatus] = useState('');
  const [dashPeriod, setDashPeriod] = useState<'all' | 'year' | '90'>('all');
  const [clientSearch, setClientSearch] = useState('');
  const [clientPage, setClientPage] = useState(0);

  // 모달 상태
  const [mealModal, setMealModal] = useState(false);
  const [clientModal, setClientModal] = useState(false);
  const [settingsModal, setSettingsModal] = useState(false);
  const [importModal, setImportModal] = useState(false);

  // 약속 모달 필드
  const [editMealId, setEditMealId] = useState<string | null>(null);
  const [mealDate, setMealDate] = useState(today());
  const [mealSlot, setMealSlot] = useState<MealSlot>('lunch');
  const [mealTime, setMealTime] = useState('12:00');
  const [mealPlace, setMealPlace] = useState('');
  const [mealTitle, setMealTitle] = useState('');
  const [mealMemo, setMealMemo] = useState('');
  const [mealClientIds, setMealClientIds] = useState<string[]>([]);
  const [chipSearch, setChipSearch] = useState('');

  // 고객 모달 필드
  const [editClientId, setEditClientId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cCompany, setCCompany] = useState('');
  const [cDept, setCDept] = useState('');
  const [cTitle, setCTitle] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cFood, setCFood] = useState('');
  const [cCycle, setCCycle] = useState('');
  const [cMemo, setCMemo] = useState('');

  // 설정 모달 필드
  const [sIcs, setSIcs] = useState('');
  const [sCycle, setSCycle] = useState('30');

  // Import 상태
  const [importStatus, setImportStatus] = useState('');

  // 파생 데이터
  const active = useMemo(() => clients.filter((c) => c.active !== false), [clients]);
  const valid = useMemo(() => validMeals(meals), [meals]);
  const lmMap = useMemo(() => lastMealMap(meals), [meals]);
  const dates = useMemo(() => weekDates(weekOffset), [weekOffset]);

  // 캘린더 동기화
  const syncCalendar = useCallback(async () => {
    if (!settings?.ics_url) {
      setCalStatus('캘린더 미연결 — 설정에서 iCal 주소 등록');
      return;
    }
    setCalStatus('캘린더 불러오는 중...');
    try {
      const resp = await fetch('/api/calendar/sync', { method: 'POST' });
      const data = await resp.json();
      if (data.ok) {
        const bits: string[] = [];
        if (data.new) bits.push(`신규 ${data.new}`);
        if (data.updated) bits.push(`갱신 ${data.updated}`);
        if (data.linked) bits.push(`연결 ${data.linked}`);
        const tail = bits.length ? ` · 저장 ${bits.join(', ')}` : ' · 저장 최신';
        setCalStatus(`구글 캘린더 연동됨 (일정 ${data.events}건${tail})`);
        // 약속 목록 새로고침
        const { data: mealsData } = await supabase.from('meals').select('*').eq('user_id', userId).order('date', { ascending: false });
        if (mealsData) setMeals(mealsData as Meal[]);
      } else {
        setCalStatus(`캘린더 동기화 실패: ${data.reason || '알 수 없는 오류'}`);
      }
    } catch {
      setCalStatus('캘린더 읽기/저장 실패');
    }
  }, [settings, supabase, userId, setMeals]);

  useEffect(() => { syncCalendar(); }, [syncCalendar]);

  // ── 약속 모달 ──
  function openMealModal(meal?: Meal, date?: string, slot?: MealSlot) {
    if (meal) {
      setEditMealId(meal.id);
      setMealDate(meal.date);
      setMealSlot(meal.slot);
      setMealTime(meal.time || '12:00');
      setMealPlace(meal.place || '');
      setMealTitle(meal.title || '');
      setMealMemo(meal.memo || '');
      setMealClientIds([...(meal.client_ids || [])]);
    } else {
      setEditMealId(null);
      setMealDate(date || today());
      setMealSlot(slot || 'lunch');
      setMealTime(slot === 'dinner' ? '18:30' : slot === 'golf' ? '07:00' : '12:00');
      setMealPlace('');
      setMealTitle('');
      setMealMemo('');
      setMealClientIds([]);
    }
    setChipSearch('');
    setMealModal(true);
  }

  async function saveMeal() {
    const mealData: Partial<Meal> = {
      user_id: userId,
      date: mealDate,
      slot: mealSlot,
      time: mealTime,
      place: mealPlace,
      title: mealTitle,
      memo: mealMemo,
      client_ids: mealClientIds,
      source: 'app',
    };

    if (editMealId) {
      const { data } = await supabase.from('meals').update(mealData).eq('id', editMealId).select().single();
      if (data) setMeals((prev) => prev.map((m) => (m.id === editMealId ? (data as Meal) : m)));
    } else {
      mealData.status = 'planned';
      const { data } = await supabase.from('meals').insert(mealData).select().single();
      if (data) setMeals((prev) => [data as Meal, ...prev]);
    }
    setMealModal(false);
  }

  async function cancelMeal() {
    if (!editMealId) return;
    const { data } = await supabase.from('meals').update({ status: 'cancelled' }).eq('id', editMealId).select().single();
    if (data) setMeals((prev) => prev.map((m) => (m.id === editMealId ? (data as Meal) : m)));
    setMealModal(false);
  }

  async function markDone(mealId: string, memo?: string) {
    const update: Partial<Meal> = { status: 'done' };
    if (memo !== undefined) update.memo = memo;
    const { data } = await supabase.from('meals').update(update).eq('id', mealId).select().single();
    if (data) setMeals((prev) => prev.map((m) => (m.id === mealId ? (data as Meal) : m)));
  }

  // ── 고객 모달 ──
  function openClientModal(client?: Client) {
    if (client) {
      setEditClientId(client.id);
      setCName(client.name || '');
      setCCompany(client.company || '');
      setCDept(client.dept || '');
      setCTitle(client.title || '');
      setCPhone(client.phone || '');
      setCEmail(client.email || '');
      setCFood(client.food || '');
      setCCycle(client.cycle_days ? String(client.cycle_days) : '');
      setCMemo(client.memo || '');
    } else {
      setEditClientId(null);
      setCName(''); setCCompany(''); setCDept(''); setCTitle('');
      setCPhone(''); setCEmail(''); setCFood(''); setCCycle(''); setCMemo('');
    }
    setClientModal(true);
  }

  async function saveClient() {
    if (!cName.trim()) return;
    const clientData: Partial<Client> = {
      user_id: userId,
      name: cName,
      company: cCompany,
      dept: cDept,
      title: cTitle,
      phone: cPhone,
      email: cEmail,
      food: cFood,
      cycle_days: cCycle ? parseInt(cCycle) : null,
      memo: cMemo,
      active: true,
      source: 'app',
    };

    if (editClientId) {
      const { data } = await supabase.from('clients').update(clientData).eq('id', editClientId).select().single();
      if (data) setClients((prev) => prev.map((c) => (c.id === editClientId ? (data as Client) : c)));
    } else {
      const { data } = await supabase.from('clients').insert(clientData).select().single();
      if (data) setClients((prev) => [data as Client, ...prev]);
    }
    setClientModal(false);
  }

  async function hideClient() {
    if (!editClientId) return;
    const { data } = await supabase.from('clients').update({ active: false }).eq('id', editClientId).select().single();
    if (data) setClients((prev) => prev.map((c) => (c.id === editClientId ? (data as Client) : c)));
    setClientModal(false);
  }

  // ── 설정 모달 ──
  function openSettings() {
    setSIcs(settings?.ics_url || '');
    setSCycle(String(settings?.default_cycle_days || 30));
    setSettingsModal(true);
  }

  async function saveSettings() {
    const update = {
      ics_url: sIcs,
      default_cycle_days: parseInt(sCycle) || 30,
    };
    const { data } = await supabase.from('settings').update(update).eq('user_id', userId).select().single();
    if (data) setSettings(data as Settings);
    setSettingsModal(false);
    syncCalendar();
  }

  // ── 리멤버 가져오기 ──
  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportStatus('파일 읽는 중...');

    try {
      const XLSX = await import('xlsx');
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: '' });

      const COLMAP: Record<string, string> = {
        '이름': 'name', '휴대폰': 'phone', '회사': 'company', '부서': 'dept',
        '직함': 'title', '전자 메일 주소': 'email', '근무처 전화': 'work_phone',
        '근무지 주소 번지': 'address', '명함 등록일': 'card_date', '그룹': 'group', '메모': 'card_memo',
      };

      const parseCardDate = (v: string) => {
        const m = String(v || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
        return m ? `${m[1]}-${String(parseInt(m[2])).padStart(2, '0')}-${String(parseInt(m[3])).padStart(2, '0')}` : '';
      };

      const personKey = (name: string, phone: string, company: string) => {
        const n = (name || '').replace(/\s/g, '');
        const p = (phone || '').replace(/\D/g, '');
        if (p) return `${n}|p:${p}`;
        return `${n}|c:${(company || '').toLowerCase().replace(/[^가-힣a-z0-9]/g, '')}`;
      };

      // 파일 내 중복 정리
      const seen: Record<string, Record<string, string>> = {};
      let nFiledup = 0;
      for (const row of rows) {
        const rec: Record<string, string> = {};
        for (const [kr, en] of Object.entries(COLMAP)) {
          if (row[kr] !== undefined) rec[en] = String(row[kr]).trim();
        }
        if (!rec.name) continue;
        rec.card_date = parseCardDate(rec.card_date || '');
        if (rec.email) rec.email = rec.email.replace(/\.$/, '');

        const k = personKey(rec.name, rec.phone || '', rec.company || '');
        const old = seen[k];
        if (old) {
          nFiledup++;
          const [newer, older] = (rec.card_date || '') >= (old.card_date || '') ? [rec, old] : [old, rec];
          for (const f of Object.keys(COLMAP).map((kr) => COLMAP[kr])) {
            if (!newer[f] && older[f]) newer[f] = older[f];
          }
          seen[k] = newer;
        } else {
          seen[k] = rec;
        }
      }

      // 기존 고객 대조
      const existingMap: Record<string, Client> = {};
      for (const c of clients) {
        existingMap[personKey(c.name, c.phone, c.company)] = c;
      }

      const FILL_FIELDS = ['phone', 'company', 'dept', 'title', 'email', 'work_phone', 'address', 'card_date'];
      const toInsert: Partial<Client>[] = [];
      const toUpdate: { id: string; data: Partial<Client> }[] = [];
      let nNew = 0, nFill = 0, nSame = 0;

      for (const [k, rec] of Object.entries(seen)) {
        const old = existingMap[k];
        if (old) {
          const patch: Partial<Client> = {};
          for (const f of FILL_FIELDS) {
            const recVal = rec[f] || '';
            const oldVal = (old as unknown as Record<string, string>)[f] || '';
            if (recVal && !oldVal.trim()) {
              (patch as unknown as Record<string, string>)[f] = recVal;
            }
          }
          if (Object.keys(patch).length === 0) {
            nSame++;
          } else {
            toUpdate.push({ id: old.id, data: patch });
            nFill++;
          }
        } else {
          const memoBits = [rec.group, rec.card_memo].filter(Boolean);
          toInsert.push({
            user_id: userId,
            name: rec.name,
            phone: rec.phone || '',
            company: rec.company || '',
            dept: rec.dept || '',
            title: rec.title || '',
            email: rec.email || '',
            work_phone: rec.work_phone || '',
            address: rec.address || '',
            card_date: rec.card_date || '',
            food: '',
            memo: memoBits.join(' / '),
            active: true,
            source: 'remember',
          });
          nNew++;
        }
      }

      setImportStatus(`분석 완료: 신규 ${nNew} · 빈칸 보충 ${nFill} · 변화 없음 ${nSame} · 파일 내 중복 ${nFiledup}장 합침\n저장 중...`);

      // 500건씩 배치 insert
      for (let i = 0; i < toInsert.length; i += 500) {
        const batch = toInsert.slice(i, i + 500);
        await supabase.from('clients').insert(batch);
      }
      for (const { id, data } of toUpdate) {
        await supabase.from('clients').update(data).eq('id', id);
      }

      // 전체 새로고침
      const { data: refreshed } = await supabase.from('clients').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (refreshed) setClients(refreshed as Client[]);

      setImportStatus(`완료! 신규 ${nNew}명 · 빈칸 보충 ${nFill}명 · 변화 없음 ${nSame}명`);
    } catch (err) {
      setImportStatus(`오류: ${err}`);
    }
  }

  // ── 로그아웃 ──
  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = '/';
  }

  // ── 통계 계산 ──
  const stats = useMemo(() => {
    let lunch = 0, dinner = 0, empty = 0;
    dates.forEach((d, i) => {
      for (const slot of ['lunch', 'dinner'] as MealSlot[]) {
        const n = valid.filter((m) => m.date === d && m.slot === slot).length;
        if (slot === 'lunch') lunch += n; else dinner += n;
        if (i < 5 && n === 0) empty++;
      }
    });
    const need = active.filter((c) => lmMap[c.id] && daysSince(lmMap[c.id]) >= clientCycle(c, settings?.default_cycle_days || 30)).length;
    return { lunch, dinner, empty, need };
  }, [dates, valid, active, lmMap, settings]);

  // ── 만남 대시보드 데이터 ──
  const dashData = useMemo(() => {
    let from: string | undefined;
    if (dashPeriod === '90') {
      const d = new Date();
      d.setDate(d.getDate() - 90);
      from = dstr(d);
    }
    if (dashPeriod === 'year') from = today().slice(0, 4) + '-01-01';

    const cnt = meetCountMap(meals, from);

    // 회사별
    const companyMap: Record<string, { members: number; meet: number }> = {};
    active.forEach((c) => {
      const k = (c.company || '').trim() || '소속 미상';
      if (!companyMap[k]) companyMap[k] = { members: 0, meet: 0 };
      companyMap[k].members++;
      companyMap[k].meet += cnt[c.id] || 0;
    });
    const byCompany = Object.entries(companyMap).sort((a, b) => b[1].meet - a[1].meet || b[1].members - a[1].members);

    // 고객별
    const byPerson = active
      .map((c) => ({ c, meet: cnt[c.id] || 0 }))
      .filter((x) => x.meet > 0)
      .sort((a, b) => b.meet - a.meet || (a.c.name || '').localeCompare(b.c.name || '', 'ko'));

    const totalMeet = Object.values(cnt).reduce((s, n) => s + n, 0);
    return { byCompany, byPerson, totalMeet };
  }, [dashPeriod, meals, active]);

  // ── 고객 목록 필터/페이징 ──
  const filteredClients = useMemo(() => {
    const q = clientSearch.toLowerCase();
    return active.filter((c) => {
      if (!q) return true;
      return (c.name || '').toLowerCase().includes(q) ||
             (c.company || '').toLowerCase().includes(q) ||
             (c.title || '').toLowerCase().includes(q);
    });
  }, [active, clientSearch]);

  const PAGE_SIZE = 10;
  const totalPages = Math.ceil(filteredClients.length / PAGE_SIZE);
  const pagedClients = filteredClients.slice(clientPage * PAGE_SIZE, (clientPage + 1) * PAGE_SIZE);

  // ── 다가오는/지난 약속 ──
  const upcoming = useMemo(() =>
    valid.filter((m) => m.status === 'planned' && !isMealPast(m))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .slice(0, 10),
    [valid]
  );

  const pending = useMemo(() =>
    valid.filter((m) => m.status === 'planned' && isMealPast(m))
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
      .slice(0, 10),
    [valid]
  );

  // 칩 목록: 상위 30 + 검색
  const chipCandidates = useMemo(() => {
    const cnt = meetCountMap(meals);
    let list = active.sort((a, b) => (cnt[b.id] || 0) - (cnt[a.id] || 0));
    if (chipSearch) {
      const q = chipSearch.toLowerCase();
      list = list.filter((c) =>
        (c.name || '').toLowerCase().includes(q) || (c.company || '').toLowerCase().includes(q)
      );
    }
    return list.slice(0, 30);
  }, [active, chipSearch, meals]);

  // ── 렌더 ──
  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <div className="max-w-[1180px] mx-auto px-5 py-5 pb-16">
        {/* 히어로 헤더 */}
        <header className="mb-5">
          <div className="relative overflow-hidden rounded-[22px] px-7 py-6 flex items-end justify-between flex-wrap gap-4"
               style={{ background: 'linear-gradient(135deg,#3182f6 0%,#1b64da 60%,#0048d6 100%)', boxShadow: '0 12px 34px rgba(33,114,235,.30)' }}>
            <div>
              <div className="text-[26px] font-extrabold text-white tracking-tight" style={{ textShadow: '0 2px 10px rgba(0,40,120,.26)' }}>
                🍽️ 점심·저녁 <span className="text-[#cfe4ff]">고객관리</span>
              </div>
              <div className="text-white/90 text-[13.5px] mt-1 font-medium">
                {new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => openMealModal()} className="bg-white text-[#1b64da] rounded-full px-4 py-2 text-[13px] font-bold hover:bg-[#e8f3ff] transition">+ 밥 약속 잡기</button>
              <button onClick={() => openClientModal()} className="border border-white/30 bg-white/15 text-white rounded-full px-4 py-2 text-[13px] font-bold hover:bg-white/25 transition">+ 고객 추가</button>
              <button onClick={() => setImportModal(true)} className="border border-white/30 bg-white/15 text-white rounded-full px-4 py-2 text-[13px] font-bold hover:bg-white/25 transition">📥 명함 가져오기</button>
              <button onClick={openSettings} className="border border-white/30 bg-white/15 text-white rounded-full px-4 py-2 text-[13px] font-bold hover:bg-white/25 transition">설정</button>
              <button onClick={handleLogout} className="border border-white/30 bg-white/15 text-white rounded-full px-4 py-2 text-[13px] font-bold hover:bg-white/25 transition">로그아웃</button>
            </div>
          </div>
        </header>

        {/* 통계 카드 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <StatCard label="이번 주 점심" value={stats.lunch} />
          <StatCard label="이번 주 저녁" value={stats.dinner} />
          <StatCard label="평일 빈 슬롯" value={stats.empty} />
          <StatCard label="관리 필요 고객" value={stats.need} warn={stats.need > 0} />
        </div>

        <AdSlot className="mb-4" />

        {/* 주간 보드 */}
        <div className="bg-white rounded-2xl p-5 mb-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <h2 className="text-base font-extrabold text-[var(--heading)]">📅 주간 보드</h2>
            <span className="text-xs text-[var(--sub)] ml-auto mr-2 font-medium">{calStatus}</span>
            <button onClick={() => setWeekOffset((w) => w - 1)} className="bg-[var(--gray-bg)] rounded-[10px] px-3 py-1 text-xs font-bold text-[#4e5968] hover:bg-[var(--blue50)] hover:text-[var(--accent)] transition">&lsaquo;</button>
            <button onClick={() => setWeekOffset(0)} className="bg-[var(--gray-bg)] rounded-[10px] px-3 py-1 text-xs font-bold text-[#4e5968] hover:bg-[var(--blue50)] hover:text-[var(--accent)] transition">이번 주</button>
            <button onClick={() => setWeekOffset((w) => w + 1)} className="bg-[var(--gray-bg)] rounded-[10px] px-3 py-1 text-xs font-bold text-[#4e5968] hover:bg-[var(--blue50)] hover:text-[var(--accent)] transition">&rsaquo;</button>
          </div>
          <div className="grid overflow-x-auto" style={{ gridTemplateColumns: '52px repeat(7, 1fr)', gap: '6px' }}>
            {/* 헤더 행 */}
            <div />
            {dates.map((d, i) => {
              const dt = new Date(d + 'T00:00:00');
              const isToday = d === today();
              const dayNames = ['월', '화', '수', '목', '금', '토', '일'];
              return (
                <div key={d} className={`text-center text-xs font-bold ${isToday ? 'text-[var(--accent)]' : 'text-[var(--caption)]'}`}>
                  <span className={`text-[15px] block font-extrabold ${isToday ? 'text-[var(--accent)]' : 'text-[var(--heading)]'}`}>{dt.getDate()}</span>
                  {dayNames[i]}
                </div>
              );
            })}
            {/* 행: 점심/저녁/골프 */}
            {(['lunch', 'dinner', 'golf'] as MealSlot[]).map((slot) => (
              <>
                <div key={`label-${slot}`} className={`flex items-center justify-center text-xs font-extrabold rounded-[10px] ${
                  slot === 'lunch' ? 'bg-[var(--lunch-bg)] text-[var(--lunch)]' :
                  slot === 'dinner' ? 'bg-[var(--dinner-bg)] text-[var(--dinner)]' :
                  'bg-[var(--golf-bg)] text-[var(--golf)]'
                }`}>
                  {slotLabel(slot)}
                </div>
                {dates.map((d, i) => {
                  const ms = valid.filter((m) => m.date === d && m.slot === slot);
                  return (
                    <div key={`${d}-${slot}`} className={`min-h-[64px] rounded-xl p-1 flex flex-col gap-1 ${i >= 5 ? 'bg-[#f4f6f8]' : 'bg-[var(--grey50)]'}`}>
                      {ms.map((m) => (
                        <button key={m.id} onClick={() => openMealModal(m)}
                          className={`rounded-[9px] px-2 py-1 text-left text-[11.5px] font-bold leading-snug cursor-pointer hover:-translate-y-px hover:shadow-md transition ${
                            slot === 'lunch' ? 'bg-[var(--lunch-bg)] text-[#c2410c]' :
                            slot === 'dinner' ? 'bg-[var(--dinner-bg)] text-[#4f46e5]' :
                            'bg-[var(--golf-bg)] text-[var(--golf)]'
                          } ${m.status === 'done' ? 'opacity-50 line-through' : ''}`}>
                          {m.gcal_uid && <span className="text-[10px] font-extrabold text-[var(--accent)] mr-0.5">G</span>}
                          {mealLabel(m, clients)}
                          {m.place && <span className="block font-medium opacity-70 text-[10.5px]">{m.place}</span>}
                        </button>
                      ))}
                      {ms.length === 0 && (
                        <button onClick={() => openMealModal(undefined, d, slot)}
                          className="m-auto text-[#c6cdd6] text-lg w-full h-full rounded-[10px] hover:bg-[var(--blue50)] hover:text-[var(--accent)] transition">+</button>
                      )}
                    </div>
                  );
                })}
              </>
            ))}
          </div>
        </div>

        {/* 만남 대시보드 */}
        <div className="bg-white rounded-2xl p-5 mb-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <h2 className="text-base font-extrabold text-[var(--heading)]">📊 만남 대시보드</h2>
            <div className="flex gap-1 ml-auto bg-[var(--gray-bg)] rounded-full p-0.5">
              {(['all', 'year', '90'] as const).map((p) => (
                <button key={p} onClick={() => setDashPeriod(p)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${dashPeriod === p ? 'bg-white text-[var(--accent)] font-extrabold shadow-sm' : 'text-[var(--sub)]'}`}>
                  {p === 'all' ? '전체' : p === 'year' ? '올해' : '최근 90일'}
                </button>
              ))}
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {/* 회사별 */}
            <div>
              <h4 className="text-xs text-[var(--caption)] font-extrabold mb-2 flex justify-between">
                <span>🏢 소속(회사)별</span>
                <span className="font-medium">{dashData.byCompany.length}개사 · 연인원 {dashData.totalMeet}회</span>
              </h4>
              {dashData.byCompany.length === 0 ? (
                <p className="text-[var(--caption)] text-sm text-center py-4">고객을 추가하면 여기에 분포가 나타납니다</p>
              ) : (
                dashData.byCompany.slice(0, 12).map(([k, v]) => {
                  const max = Math.max(1, ...dashData.byCompany.map(([, x]) => x.meet));
                  return (
                    <div key={k} className="flex items-center gap-2 mb-1.5">
                      <span className="w-[118px] text-xs font-bold truncate flex-shrink-0">{k}</span>
                      <div className="flex-1 h-3.5 bg-[var(--gray-bg)] rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-[var(--navy)]" style={{ width: `${v.meet ? Math.max(5, (v.meet / max) * 100) : 0}%` }} />
                      </div>
                      <span className="w-[84px] text-right text-[11.5px] text-[var(--caption)] flex-shrink-0 tabular-nums">
                        <b className="text-[var(--heading)] text-xs">{v.meet}</b>회 · {v.members}명
                      </span>
                    </div>
                  );
                })
              )}
            </div>
            {/* 고객별 */}
            <div>
              <h4 className="text-xs text-[var(--caption)] font-extrabold mb-2 flex justify-between">
                <span>👤 고객명</span>
                <span className="font-medium">{dashData.byPerson.length}명 · 만남순</span>
              </h4>
              {dashData.byPerson.length === 0 ? (
                <p className="text-[var(--caption)] text-sm text-center py-4">지난 약속이 쌓이면 고객명이 여기에 올라갑니다</p>
              ) : (
                <div className="max-h-80 overflow-y-auto">
                  {dashData.byPerson.map((x, i) => (
                    <div key={x.c.id} className="flex items-center gap-2 py-1.5 border-b border-[var(--line)] last:border-0">
                      <span className="w-5 text-right text-[11px] font-extrabold text-[var(--caption)] tabular-nums flex-shrink-0">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] font-extrabold truncate">{x.c.name || '(이름 없음)'}</div>
                        <div className="text-[11px] text-[var(--caption)] truncate">{[x.c.company, x.c.title].filter(Boolean).join(' · ') || '—'}</div>
                      </div>
                      <span className="text-[12.5px] font-extrabold text-[var(--accent)] tabular-nums flex-shrink-0">{x.meet}회</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <p className="text-[11.5px] text-[var(--caption)] mt-3">
            오늘까지 진행된 약속 기준 (취소 제외 · 미래 약속 제외). 왼쪽 막대 = 회사별 만남 횟수 · 오른쪽 = 고객명 만남순.
          </p>
        </div>

        {/* 하단 2단 레이아웃 */}
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-4">
          {/* 고객 목록 */}
          <div className="bg-white rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
            <h2 className="text-base font-extrabold text-[var(--heading)] mb-3">
              👥 고객 <span className="font-normal text-[var(--sub)] text-xs">{active.length}명</span>
            </h2>
            <input
              type="text"
              value={clientSearch}
              onChange={(e) => { setClientSearch(e.target.value); setClientPage(0); }}
              placeholder="이름·회사 검색"
              className="w-full bg-[var(--gray-bg)] border-none rounded-xl px-3.5 py-2.5 text-[13.5px] mb-3 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:bg-white placeholder:text-[#b0b8c1] transition"
            />
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--line)]">
                  <th className="text-left text-[11.5px] text-[var(--caption)] font-bold px-2 py-1.5">고객</th>
                  <th className="text-left text-[11.5px] text-[var(--caption)] font-bold px-2 py-1.5">만남</th>
                  <th className="text-left text-[11.5px] text-[var(--caption)] font-bold px-2 py-1.5">마지막 식사</th>
                  <th className="text-left text-[11.5px] text-[var(--caption)] font-bold px-2 py-1.5">선호</th>
                  <th className="text-[11.5px] px-2 py-1.5" />
                </tr>
              </thead>
              <tbody>
                {pagedClients.map((c) => {
                  const cycle = clientCycle(c, settings?.default_cycle_days || 30);
                  const bs = badgeStatus(c.id, lmMap, cycle);
                  const bt = badgeText(c.id, lmMap, cycle);
                  const cnt = meetCountMap(meals)[c.id] || 0;
                  return (
                    <tr key={c.id} className="border-b border-[#f2f4f6] hover:bg-[var(--grey50)]">
                      <td className="px-2 py-2">
                        <button onClick={() => openClientModal(c)} className="text-left">
                          <span className="font-bold text-[var(--heading)]">{c.name}</span>
                          <small className="block text-[11.5px] text-[var(--caption)] font-medium">
                            {[c.company, c.title].filter(Boolean).join(' · ') || '—'}
                          </small>
                        </button>
                      </td>
                      <td className="px-2 py-2 text-[13px]">{cnt}회</td>
                      <td className="px-2 py-2">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          bs === 'red' ? 'bg-[var(--red-bg)] text-[var(--red)]' :
                          bs === 'amber' ? 'bg-[var(--amber-bg)] text-[var(--amber)]' :
                          bs === 'green' ? 'bg-[var(--green-bg)] text-[#0ca678]' :
                          'bg-[var(--gray-bg)] text-[var(--caption)]'
                        }`}>
                          {bt}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-[13px] text-[var(--sub)]">{c.food || '—'}</td>
                      <td className="px-2 py-2">
                        <button onClick={() => openClientModal(c)} className="text-xs text-[var(--accent)] font-bold hover:underline">편집</button>
                      </td>
                    </tr>
                  );
                })}
                {pagedClients.length === 0 && (
                  <tr><td colSpan={5} className="text-center text-[var(--caption)] py-6 text-sm">
                    {clientSearch ? '검색 결과가 없습니다' : '고객을 추가하세요'}
                  </td></tr>
                )}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="flex justify-center gap-1 mt-4 flex-wrap">
                {Array.from({ length: totalPages }, (_, i) => (
                  <button key={i} onClick={() => setClientPage(i)}
                    className={`min-w-[32px] h-8 rounded-lg text-xs font-bold transition ${clientPage === i ? 'bg-[var(--accent)] text-white' : 'bg-[var(--gray-bg)] text-[#4e5968] hover:bg-[var(--blue50)] hover:text-[var(--accent)]'}`}>
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 오른쪽 칼럼 */}
          <div className="space-y-4">
            {/* 다가오는 약속 */}
            <div className="bg-white rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
              <h2 className="text-base font-extrabold text-[var(--heading)] mb-3">⏰ 다가오는 약속</h2>
              {upcoming.length === 0 ? (
                <p className="text-[var(--caption)] text-sm text-center py-4">예정된 약속이 없습니다</p>
              ) : (
                upcoming.map((m) => (
                  <div key={m.id} className="flex items-center gap-2.5 py-2.5 border-b border-[#f2f4f6] last:border-0">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${m.slot === 'lunch' ? 'bg-[#f59e0b]' : m.slot === 'dinner' ? 'bg-[var(--dinner)]' : 'bg-[var(--golf)]'}`} />
                    <div className="flex-1 min-w-0">
                      <b className="text-[13px] text-[var(--heading)]">{mealLabel(m, clients)}</b>
                      <small className="block text-[11.5px] text-[var(--caption)]">
                        {formatKDate(m.date)} {slotLabel(m.slot)} {m.time}{m.place ? ` · ${m.place}` : ''}
                      </small>
                    </div>
                    <button onClick={() => openMealModal(m)} className="text-xs text-[var(--accent)] font-bold hover:underline flex-shrink-0">편집</button>
                  </div>
                ))
              )}
            </div>

            {/* 지난 약속 정리 */}
            <div className="bg-white rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
              <h2 className="text-base font-extrabold text-[var(--heading)] mb-1">📝 지난 약속 정리</h2>
              <p className="text-[var(--sub)] text-xs mb-3 font-normal">완료 처리하면 &lsquo;마지막 식사&rsquo;에 반영됩니다</p>
              {pending.length === 0 ? (
                <p className="text-[var(--caption)] text-sm text-center py-4">정리할 약속이 없습니다</p>
              ) : (
                pending.map((m) => (
                  <div key={m.id} className="flex items-center gap-2.5 py-2.5 border-b border-[#f2f4f6] last:border-0">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${m.slot === 'lunch' ? 'bg-[#f59e0b]' : m.slot === 'dinner' ? 'bg-[var(--dinner)]' : 'bg-[var(--golf)]'}`} />
                    <div className="flex-1 min-w-0">
                      <b className="text-[13px] text-[var(--heading)]">{mealLabel(m, clients)}</b>
                      <small className="block text-[11.5px] text-[var(--caption)]">
                        {formatKDate(m.date)} {slotLabel(m.slot)} {m.time}
                      </small>
                    </div>
                    <button onClick={() => markDone(m.id)}
                      className="bg-[var(--green-bg)] text-[#0ca678] rounded-lg px-3 py-1.5 text-xs font-bold hover:bg-[#dcf5e9] transition flex-shrink-0">
                      완료
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── 약속 모달 ── */}
      {mealModal && (
        <ModalBg onClose={() => setMealModal(false)}>
          <h3 className="text-[17px] font-extrabold text-[var(--heading)] mb-4">
            {editMealId ? '약속 수정' : '밥 약속 잡기'}
          </h3>
          <Field label="표시 제목">
            <input type="text" value={mealTitle} onChange={(e) => setMealTitle(e.target.value)}
              placeholder="구글 일정 제목 또는 별칭" className="modal-input" />
            <p className="text-[11.5px] text-[var(--caption)] mt-1">고객을 나중에 붙여도 됩니다. 제목만 있어도 저장·표시됩니다.</p>
          </Field>
          <Field label="누구와 (여러 명 선택 가능)">
            <input type="text" value={chipSearch} onChange={(e) => setChipSearch(e.target.value)}
              placeholder="이름·회사 검색 후 클릭해서 붙이기" className="modal-input mb-1.5" />
            <div className="flex flex-wrap gap-1.5 max-h-[120px] overflow-y-auto bg-[var(--grey50)] rounded-xl p-2">
              {chipCandidates.map((c) => {
                const sel = mealClientIds.includes(c.id);
                return (
                  <button key={c.id}
                    onClick={() => setMealClientIds((prev) => sel ? prev.filter((id) => id !== c.id) : [...prev, c.id])}
                    className={`rounded-full px-3 py-1 text-[12.5px] transition ${sel ? 'bg-[var(--accent)] text-white font-bold' : 'bg-white text-[var(--ink)] shadow-sm hover:bg-[var(--blue50)] hover:text-[var(--accent)]'}`}>
                    {c.name}{c.company ? ` · ${c.company}` : ''}
                  </button>
                );
              })}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="날짜"><input type="date" value={mealDate} onChange={(e) => setMealDate(e.target.value)} className="modal-input" /></Field>
            <Field label="점심 / 저녁 / 골프">
              <div className="flex gap-2">
                {(['lunch', 'dinner', 'golf'] as MealSlot[]).map((s) => (
                  <button key={s} onClick={() => { setMealSlot(s); if(s==='lunch') setMealTime('12:00'); if(s==='dinner') setMealTime('18:30'); if(s==='golf') setMealTime('07:00'); }}
                    className={`flex-1 rounded-xl py-2 text-[13px] font-bold transition ${mealSlot === s
                      ? (s === 'lunch' ? 'bg-[var(--lunch-bg)] text-[var(--lunch)] shadow-[inset_0_0_0_1.5px_#f8b26a]' :
                         s === 'dinner' ? 'bg-[var(--dinner-bg)] text-[#4f46e5] shadow-[inset_0_0_0_1.5px_#a5b4fc]' :
                         'bg-[var(--golf-bg)] text-[var(--golf)] shadow-[inset_0_0_0_1.5px_#86efac]')
                      : 'bg-[var(--gray-bg)] text-[var(--sub)]'}`}>
                    {slotEmoji(s)} {slotLabel(s)}
                  </button>
                ))}
              </div>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="시간"><input type="time" value={mealTime} onChange={(e) => setMealTime(e.target.value)} className="modal-input" /></Field>
            <Field label="장소 (식당)"><input type="text" value={mealPlace} onChange={(e) => setMealPlace(e.target.value)} placeholder="예: 여의도 진주집" className="modal-input" /></Field>
          </div>
          <Field label="메모"><textarea value={mealMemo} onChange={(e) => setMealMemo(e.target.value)} placeholder="논의할 주제, 특이사항" className="modal-input resize-y min-h-[60px]" /></Field>
          <div className="flex gap-2 mt-4 flex-wrap">
            {editMealId && <button onClick={cancelMeal} className="bg-[var(--red-bg)] text-[var(--red)] rounded-xl px-4 py-2 text-[13px] font-bold hover:bg-[#fbdade] transition">약속 취소</button>}
            <span className="flex-1" />
            <button onClick={() => setMealModal(false)} className="bg-[var(--gray-bg)] text-[#4e5968] rounded-xl px-4 py-2 text-[13px] font-bold hover:bg-[var(--blue50)] hover:text-[var(--accent)] transition">닫기</button>
            <button onClick={saveMeal} className="bg-[var(--accent)] text-white rounded-xl px-4 py-2 text-[13px] font-bold hover:bg-[var(--accent-hover)] transition">저장</button>
          </div>
        </ModalBg>
      )}

      {/* ── 고객 모달 ── */}
      {clientModal && (
        <ModalBg onClose={() => setClientModal(false)}>
          <h3 className="text-[17px] font-extrabold text-[var(--heading)] mb-4">
            {editClientId ? '고객 수정' : '고객 추가'}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="이름 *"><input type="text" value={cName} onChange={(e) => setCName(e.target.value)} className="modal-input" /></Field>
            <Field label="회사"><input type="text" value={cCompany} onChange={(e) => setCCompany(e.target.value)} className="modal-input" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="부서"><input type="text" value={cDept} onChange={(e) => setCDept(e.target.value)} className="modal-input" /></Field>
            <Field label="직책"><input type="text" value={cTitle} onChange={(e) => setCTitle(e.target.value)} className="modal-input" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="연락처"><input type="text" value={cPhone} onChange={(e) => setCPhone(e.target.value)} className="modal-input" /></Field>
            <Field label="이메일"><input type="text" value={cEmail} onChange={(e) => setCEmail(e.target.value)} className="modal-input" /></Field>
          </div>
          <Field label="선호 음식 / 단골 식당"><input type="text" value={cFood} onChange={(e) => setCFood(e.target.value)} placeholder="예: 한우, 스시 / 을지로 OO" className="modal-input" /></Field>
          <Field label="관리 주기 (일)">
            <input type="number" value={cCycle} onChange={(e) => setCCycle(e.target.value)} placeholder="비우면 기본값" className="modal-input" />
            <p className="text-[11.5px] text-[var(--caption)] mt-1">이 일수를 넘기면 &lsquo;관리 필요&rsquo;로 표시</p>
          </Field>
          <Field label="메모"><textarea value={cMemo} onChange={(e) => setCMemo(e.target.value)} placeholder="관계, 히스토리, 주의사항" className="modal-input resize-y min-h-[60px]" /></Field>
          <div className="flex gap-2 mt-4 flex-wrap">
            {editClientId && <button onClick={hideClient} className="bg-[var(--red-bg)] text-[var(--red)] rounded-xl px-4 py-2 text-[13px] font-bold hover:bg-[#fbdade] transition">목록에서 숨기기</button>}
            <span className="flex-1" />
            <button onClick={() => setClientModal(false)} className="bg-[var(--gray-bg)] text-[#4e5968] rounded-xl px-4 py-2 text-[13px] font-bold hover:bg-[var(--blue50)] hover:text-[var(--accent)] transition">닫기</button>
            <button onClick={saveClient} className="bg-[var(--accent)] text-white rounded-xl px-4 py-2 text-[13px] font-bold hover:bg-[var(--accent-hover)] transition">저장</button>
          </div>
        </ModalBg>
      )}

      {/* ── 설정 모달 ── */}
      {settingsModal && (
        <ModalBg onClose={() => setSettingsModal(false)}>
          <h3 className="text-[17px] font-extrabold text-[var(--heading)] mb-4">설정</h3>
          <Field label="구글 캘린더 비공개 iCal 주소 (읽기 연동)">
            <input type="text" value={sIcs} onChange={(e) => setSIcs(e.target.value)}
              placeholder="https://calendar.google.com/calendar/ical/.../basic.ics" className="modal-input" />
            <p className="text-[11.5px] text-[var(--caption)] mt-1 leading-relaxed">
              구글 캘린더(웹) &rarr; 톱니바퀴 &rarr; 내 캘린더 설정 &rarr; <b>통합</b> &rarr; <b>&lsquo;iCal 형식의 비공개 주소&rsquo;</b> 복사해서 붙여넣기.
              <br />이 주소만 있으면 로그인 없이 일정을 읽어옵니다.
            </p>
          </Field>
          <Field label="기본 관리 주기 (일)">
            <input type="number" value={sCycle} onChange={(e) => setSCycle(e.target.value)} className="modal-input" />
          </Field>
          <div className="flex gap-2 mt-4 flex-wrap">
            <button onClick={syncCalendar} className="bg-[var(--gray-bg)] text-[#4e5968] rounded-xl px-4 py-2 text-[13px] font-bold hover:bg-[var(--blue50)] hover:text-[var(--accent)] transition">🔌 연결 테스트</button>
            <span className="flex-1" />
            <button onClick={() => setSettingsModal(false)} className="bg-[var(--gray-bg)] text-[#4e5968] rounded-xl px-4 py-2 text-[13px] font-bold hover:bg-[var(--blue50)] hover:text-[var(--accent)] transition">닫기</button>
            <button onClick={saveSettings} className="bg-[var(--accent)] text-white rounded-xl px-4 py-2 text-[13px] font-bold hover:bg-[var(--accent-hover)] transition">저장</button>
          </div>
        </ModalBg>
      )}

      {/* ── 명함 가져오기 모달 ── */}
      {importModal && (
        <ModalBg onClose={() => setImportModal(false)}>
          <h3 className="text-[17px] font-extrabold text-[var(--heading)] mb-4">📥 리멤버 명함 가져오기</h3>
          <p className="text-sm text-[var(--sub)] mb-4 leading-relaxed">
            리멤버 앱에서 내보낸 <b>.xlsx</b> 또는 <b>.csv</b> 파일을 선택하세요.
            <br />기존 고객과 겹치면 비어 있는 칸만 채우고, 입력한 데이터는 절대 덮어쓰지 않습니다.
          </p>
          <input
            type="file"
            accept=".xlsx,.csv"
            onChange={handleImport}
            className="block w-full text-sm text-[var(--sub)] file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-[var(--blue50)] file:text-[var(--accent)] hover:file:bg-[#d8e9ff] cursor-pointer"
          />
          {importStatus && (
            <pre className="mt-4 text-[12.5px] bg-[var(--grey50)] rounded-xl p-3 whitespace-pre-wrap text-[var(--ink)]">{importStatus}</pre>
          )}
          <div className="flex gap-2 mt-4 justify-end">
            <button onClick={() => { setImportModal(false); setImportStatus(''); }} className="bg-[var(--gray-bg)] text-[#4e5968] rounded-xl px-4 py-2 text-[13px] font-bold hover:bg-[var(--blue50)] hover:text-[var(--accent)] transition">닫기</button>
          </div>
        </ModalBg>
      )}
    </div>
  );
}

// ── 공용 서브 컴포넌트 ──

function StatCard({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div className="bg-white rounded-2xl px-4 py-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)] flex flex-col-reverse">
      <span className="text-[11.5px] text-[var(--caption)] font-bold tracking-wide">{label}</span>
      <b className={`text-[25px] font-extrabold tracking-tight tabular-nums mt-1 ${warn ? 'text-[var(--red)]' : 'text-[var(--heading)]'}`}>{value}</b>
    </div>
  );
}

function ModalBg({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-[rgba(25,31,40,0.5)] flex items-start justify-center p-10 overflow-y-auto z-50"
         onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white rounded-[20px] p-6 w-full max-w-[480px] shadow-[0_20px_60px_rgba(20,30,50,0.3)]">
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <label className="block text-xs font-bold text-[var(--sub)] mb-1">{label}</label>
      {children}
    </div>
  );
}
