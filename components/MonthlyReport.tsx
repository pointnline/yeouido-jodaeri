'use client';

import { useState, useMemo } from 'react';
import type { Meal, Client } from '@/lib/types';

interface Props {
  meals: Meal[];
  clients: Client[];
}

// Remember palette for charts
const LUNCH_C = '#fc5d11';
const DINNER_C = '#222222';
const GOLF_C = '#808080';

const DONUT_R = 40;
const CIRC = 2 * Math.PI * DONUT_R;

export default function MonthlyReport({ meals, clients }: Props) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  function goPrev() {
    if (month === 1) { setYear(y => y - 1); setMonth(12); }
    else setMonth(m => m - 1);
  }
  function goNext() {
    if (month === 12) { setYear(y => y + 1); setMonth(1); }
    else setMonth(m => m + 1);
  }

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;

  const monthMeals = useMemo(() =>
    meals.filter(m => m.status !== 'cancelled' && m.date.startsWith(monthPrefix)),
    [meals, monthPrefix]
  );

  const total = monthMeals.length;
  const done = useMemo(() => monthMeals.filter(m => m.status === 'done').length, [monthMeals]);
  const lunchCnt = useMemo(() => monthMeals.filter(m => m.slot === 'lunch').length, [monthMeals]);
  const dinnerCnt = useMemo(() => monthMeals.filter(m => m.slot === 'dinner').length, [monthMeals]);
  const golfCnt = useMemo(() => monthMeals.filter(m => m.slot === 'golf').length, [monthMeals]);
  const clientCnt = useMemo(() => new Set(monthMeals.flatMap(m => m.client_ids || [])).size, [monthMeals]);

  // 12개월 추이
  const trend = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      let y = year, m = month - (11 - i);
      while (m <= 0) { m += 12; y -= 1; }
      const p = `${y}-${String(m).padStart(2, '0')}`;
      const ms = meals.filter(x => x.status !== 'cancelled' && x.date.startsWith(p));
      return {
        label: `${m}월`,
        lunch: ms.filter(x => x.slot === 'lunch').length,
        dinner: ms.filter(x => x.slot === 'dinner').length,
        golf: ms.filter(x => x.slot === 'golf').length,
        total: ms.length,
        isCurrent: i === 11,
      };
    });
  }, [meals, year, month]);

  const trendMax = Math.max(1, ...trend.map(t => t.total));

  // 요일 분포
  const weekdays = useMemo(() => {
    const cnt = [0, 0, 0, 0, 0, 0, 0];
    monthMeals.forEach(m => {
      const dow = (new Date(m.date + 'T00:00:00').getDay() + 6) % 7;
      cnt[dow]++;
    });
    return ['월', '화', '수', '목', '금', '토', '일'].map((lbl, i) => ({ lbl, cnt: cnt[i] }));
  }, [monthMeals]);
  const wdMax = Math.max(1, ...weekdays.map(d => d.cnt));

  // TOP 5 고객
  const top5 = useMemo(() => {
    const map: Record<string, number> = {};
    monthMeals.forEach(m => (m.client_ids || []).forEach(id => { map[id] = (map[id] || 0) + 1; }));
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, cnt]) => ({ name: clients.find(c => c.id === id)?.name ?? '알 수 없음', cnt }));
  }, [monthMeals, clients]);
  const t5Max = Math.max(1, ...top5.map(t => t.cnt));

  // 도넛 세그먼트
  const donutSegs = useMemo(() => {
    const dtotal = lunchCnt + dinnerCnt + golfCnt || 1;
    let cum = 0;
    return [
      { color: LUNCH_C, cnt: lunchCnt },
      { color: DINNER_C, cnt: dinnerCnt },
      { color: GOLF_C, cnt: golfCnt },
    ].map(s => {
      const len = (s.cnt / dtotal) * CIRC;
      const seg = { ...s, len, offset: cum };
      cum += len;
      return seg;
    });
  }, [lunchCnt, dinnerCnt, golfCnt]);

  const kpiRows: [string, number, string | undefined][] = [
    ['총 약속', total, undefined],
    ['완료', done, undefined],
    ['점심', lunchCnt, LUNCH_C],
    ['저녁', dinnerCnt, DINNER_C],
    ['골프', golfCnt, GOLF_C],
    ['만난 고객', clientCnt, undefined],
  ];

  return (
    <div className="bg-white rounded-lg p-5 mb-4 border border-[#d4d4d4]">
      {/* 헤더 */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <h2 className="text-base font-extrabold text-[#222]">📊 먼슬리 리포트</h2>
        <div className="flex items-center gap-1 ml-auto">
          <button onClick={goPrev}
            className="bg-[#f2f2f2] rounded min-h-[44px] min-w-[44px] px-3 text-xs font-bold text-[#222] hover:bg-[#e5e5e5] transition">◀</button>
          <span className="text-sm font-extrabold text-[#222] min-w-[88px] text-center tabular-nums px-1">
            {year}년 {month}월
          </span>
          <button onClick={goNext}
            className="bg-[#f2f2f2] rounded min-h-[44px] min-w-[44px] px-3 text-xs font-bold text-[#222] hover:bg-[#e5e5e5] transition">▶</button>
        </div>
      </div>

      {/* KPI 6칸 — 2-col on mobile, 3-col on sm, 6-col on md+ */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mb-5">
        {kpiRows.map(([label, val, color]) => (
          <div key={label} className="bg-[#f2f2f2] rounded px-3 py-3 text-center">
            <b className="text-[22px] font-extrabold tabular-nums leading-tight block"
               style={{ color: color ?? '#222222' }}>{val}</b>
            <span className="text-[10.5px] font-bold text-[#808080] leading-tight">{label}</span>
          </div>
        ))}
      </div>

      {total === 0 ? (
        <p className="text-center text-[#808080] text-sm py-8">이 달엔 기록된 밥약이 없어요</p>
      ) : (
        <div className="space-y-5">
          {/* 12개월 추이 */}
          <div>
            <h3 className="text-[11px] font-extrabold text-[#808080] mb-2 tracking-wide">12개월 추이</h3>
            <div className="overflow-x-auto -mx-5 px-5">
              <div className="flex items-end gap-[3px]" style={{ height: '84px', minWidth: '280px' }}>
                {trend.map((t, i) => {
                  const BAR_H = 72;
                  const lh = (t.lunch / trendMax) * BAR_H;
                  const dh = (t.dinner / trendMax) * BAR_H;
                  const gh = (t.golf / trendMax) * BAR_H;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-[3px]" style={{ minWidth: '18px' }}>
                      <div className="relative w-full" style={{ height: BAR_H }}>
                        {lh > 0 && <div className="absolute bottom-0 left-0 right-0 rounded-sm" style={{ height: lh, backgroundColor: LUNCH_C }} />}
                        {dh > 0 && <div className="absolute left-0 right-0 rounded-sm" style={{ bottom: lh, height: dh, backgroundColor: DINNER_C }} />}
                        {gh > 0 && <div className="absolute left-0 right-0 rounded-sm" style={{ bottom: lh + dh, height: gh, backgroundColor: GOLF_C }} />}
                        {t.total === 0 && <div className="absolute bottom-0 left-0 right-0 rounded-sm" style={{ height: 3, backgroundColor: '#d4d4d4' }} />}
                      </div>
                      <span className={`text-[9px] font-bold leading-tight ${t.isCurrent ? 'text-[#fc5d11]' : 'text-[#808080]'}`}>
                        {t.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex gap-3 mt-1.5">
              {([['점심', LUNCH_C], ['저녁', DINNER_C], ['골프', GOLF_C]] as [string, string][]).map(([lbl, col]) => (
                <span key={lbl} className="flex items-center gap-1 text-[10px] text-[#808080]">
                  <span className="inline-block w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: col }} />
                  {lbl}
                </span>
              ))}
            </div>
          </div>

          {/* 3-column: 도넛 / 요일 / TOP5 */}
          <div className="grid md:grid-cols-3 gap-5">
            {/* 슬롯 비율 도넛 */}
            <div>
              <h3 className="text-[11px] font-extrabold text-[#808080] mb-2 tracking-wide">슬롯 비율</h3>
              <div className="flex items-center gap-4">
                <svg width="96" height="96" viewBox="0 0 96 96" className="flex-shrink-0">
                  <circle cx="48" cy="48" r={DONUT_R} fill="none" stroke="#f2f2f2" strokeWidth="14" />
                  {donutSegs.map((seg, i) =>
                    seg.cnt > 0 ? (
                      <circle key={i} cx="48" cy="48" r={DONUT_R} fill="none"
                        stroke={seg.color} strokeWidth="14"
                        strokeDasharray={`${seg.len} ${CIRC - seg.len}`}
                        strokeDashoffset={-seg.offset}
                        style={{ transform: 'rotate(-90deg)', transformOrigin: '48px 48px' }}
                      />
                    ) : null
                  )}
                  <text x="48" y="53" textAnchor="middle" fontSize="16" fontWeight="800" fill="#222222">{total}</text>
                </svg>
                <div className="space-y-1.5 min-w-0">
                  {([['점심', LUNCH_C, lunchCnt], ['저녁', DINNER_C, dinnerCnt], ['골프', GOLF_C, golfCnt]] as [string, string, number][]).map(([lbl, col, cnt]) => (
                    <div key={lbl} className="flex items-center gap-1.5">
                      <span className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: col }} />
                      <span className="text-[11px] text-[#808080] w-7 flex-shrink-0">{lbl}</span>
                      <span className="text-[12px] font-extrabold text-[#222] tabular-nums">{cnt}회</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 요일별 분포 */}
            <div>
              <h3 className="text-[11px] font-extrabold text-[#808080] mb-2 tracking-wide">요일별 분포</h3>
              <div className="flex items-end gap-1">
                {weekdays.map(d => {
                  const BAR = 56;
                  const bh = d.cnt > 0 ? Math.max(4, (d.cnt / wdMax) * BAR) : 0;
                  const isWknd = d.lbl === '토' || d.lbl === '일';
                  return (
                    <div key={d.lbl} className="flex-1 flex flex-col items-center gap-0.5">
                      <div className="w-full flex flex-col justify-end" style={{ height: BAR }}>
                        {bh > 0
                          ? <div className="w-full rounded-sm" style={{ height: bh, backgroundColor: LUNCH_C, opacity: isWknd ? 0.4 : 1 }} />
                          : <div className="w-full rounded-sm" style={{ height: 2, backgroundColor: '#d4d4d4' }} />
                        }
                      </div>
                      <span className={`text-[9px] font-bold ${isWknd ? 'text-[#808080] opacity-60' : 'text-[#808080]'}`}>{d.lbl}</span>
                      {d.cnt > 0 && <span className="text-[9px] font-extrabold text-[#fc5d11] tabular-nums">{d.cnt}</span>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* TOP 5 고객 */}
            <div>
              <h3 className="text-[11px] font-extrabold text-[#808080] mb-2 tracking-wide">이달의 TOP 5 고객</h3>
              {top5.length === 0 ? (
                <p className="text-[#808080] text-xs py-6 text-center">고객 연결 없는 약속만 있어요</p>
              ) : (
                <div className="space-y-2">
                  {top5.map((t, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold text-[#808080] w-4 text-right tabular-nums flex-shrink-0">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-[11.5px] font-bold truncate text-[#222]">{t.name}</span>
                          <span className="text-[10.5px] font-extrabold text-[#fc5d11] tabular-nums ml-1.5 flex-shrink-0">{t.cnt}회</span>
                        </div>
                        <div className="h-1.5 bg-[#f2f2f2] rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${(t.cnt / t5Max) * 100}%`, backgroundColor: LUNCH_C }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
