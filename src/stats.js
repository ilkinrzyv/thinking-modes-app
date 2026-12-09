// src/stats.js
// Profil ekranının statistikası (I1). UI-dan asılı deyil: yalnız saxlanmış indeks sətirlərindən hesablayır,
// Claude çağırmır. Build bunu app.js-dən əvvəl eyni IIFE-yə qoyur: üst səviyyə adları app.js ilə toqquşmamalıdır.
//
// İndeks sətri (app.js persistSession / zəncir): { modeId, category, kind?, summary, scores?, createdAt, updatedAt }

import { parseWrapUp } from "./engine.js";

export const SCORE_KEYS = ["clarity", "evidence", "logic"];
export const PROFILE_WEEKS = 10;
export const PROFILE_SCORE_N = 10;

const STATS_DAY = 864e5;

// Yerli tarix açarı (UTC yox: gün istifadəçinin günüdür)
export function localDayKey(ms) {
  const d = new Date(Number(ms));
  return Number.isNaN(d.getTime()) ? null : `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

const validScore = (x) => {
  const n = Number(x);
  return Number.isFinite(n) && n >= 1 && n <= 5 ? n : null;
};
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

/**
 * items: indeks sətirləri (söhbətlər + xülasələr + zəncirlər).
 * opts.now: indiki vaxt (ms), opts.categoryOf(item): qrup id-si (rejim başqa qrupa köçübsə bundle-dakı), null = sayılmır.
 *
 * Qaytarır:
 *   total, week, streak
 *   scores: [{ k, points: [{ v, t, modeId }], now, before }]  (köhnədən yeniyə, son 10 xülasə; now = son 5-in ortası)
 *   scored: ballı xülasə sayı (son 10 içində)
 *   strongest / weakest: { k, v } | null  (son 5-in ortasına görə; hamısı bərabərdirsə weakest null)
 *   tip: { text, modeId, t } | null  (məşqçinin ən son "→" məsləhəti)
 *   groups: [{ id, n }]  (çoxdan aza; zəncirlər sayılmır)
 *   weeks: [[{ t, n, future }] × 7] × 10  (bazar ertəsindən başlayan həftələr, sonuncu = bu həftə)
 *   activeDays, rangeCount: son 10 həftədə aktiv gün sayı və o günlərdəki söhbət sayı (gün üzrə cəm)
 */
export function computeProfile(items, { now = Date.now(), categoryOf = (i) => i.category ?? null } = {}) {
  const list = Array.isArray(items) ? items.filter((i) => i && typeof i === "object") : [];

  // Gün → o gün toxunulan söhbətlərin sayı (yaradılma və ya son yenilənmə günü; bir söhbət bir gündə bir dəfə)
  const perDay = new Map();
  for (const i of list) {
    const keys = new Set([localDayKey(i.createdAt), localDayKey(i.updatedAt)].filter(Boolean));
    for (const k of keys) perDay.set(k, (perDay.get(k) ?? 0) + 1);
  }

  // Ardıcıl günlər: bu gün hələ yoxdursa, seriya dünəndən sayılır
  const d = new Date(now);
  if (!perDay.has(localDayKey(d.getTime()))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (perDay.has(localDayKey(d.getTime()))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }

  // Ballar: son 10 ballı xülasə, köhnədən yeniyə
  const scoredItems = list
    .filter((i) => i.scores && typeof i.scores === "object" && SCORE_KEYS.some((k) => validScore(i.scores[k]) != null))
    .sort((a, b) => Number(a.updatedAt) - Number(b.updatedAt))
    .slice(-PROFILE_SCORE_N);
  const scores = SCORE_KEYS.map((k) => {
    const points = scoredItems.map((i) => ({ v: validScore(i.scores[k]), t: Number(i.updatedAt), modeId: i.modeId ?? null })).filter((p) => p.v != null);
    const vals = points.map((p) => p.v);
    return { k, points, now: mean(vals.slice(-5)), before: vals.length > 5 ? mean(vals.slice(-10, -5)) : null };
  });
  const ranked = scores.filter((s) => s.now != null).sort((a, b) => b.now - a.now);
  const strongest = ranked.length ? { k: ranked[0].k, v: ranked[0].now } : null;
  const low = ranked.at(-1);
  const weakest = ranked.length > 1 && low.now < ranked[0].now - 1e-9 ? { k: low.k, v: low.now } : null;

  // Məşqçinin son məsləhəti
  let tip = null;
  for (const i of [...list].filter((x) => x.summary).sort((a, b) => Number(b.updatedAt) - Number(a.updatedAt))) {
    const t = parseWrapUp(String(i.summary)).coach?.tip;
    if (t && t.trim()) {
      tip = { text: t.trim(), modeId: i.modeId ?? null, t: Number(i.updatedAt) };
      break;
    }
  }

  // Qruplar
  const counts = new Map();
  for (const i of list) {
    if (i.kind === "chain") continue;
    const c = categoryOf(i);
    if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  const groups = [...counts].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n);

  // Aktivlik: son 10 həftə, sütun = həftə (B.e. → Bazar), sonuncu sütun bu həftədir
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const monday = new Date(today);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const start = new Date(monday);
  start.setDate(start.getDate() - 7 * (PROFILE_WEEKS - 1));
  const weeks = [];
  let activeDays = 0;
  let rangeCount = 0;
  for (let w = 0; w < PROFILE_WEEKS; w++) {
    const col = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(start);
      day.setDate(start.getDate() + w * 7 + i);
      const future = day.getTime() > today.getTime();
      const n = future ? 0 : (perDay.get(localDayKey(day.getTime())) ?? 0);
      if (n) {
        activeDays++;
        rangeCount += n;
      }
      col.push({ t: day.getTime(), n, future });
    }
    weeks.push(col);
  }

  return {
    total: list.length,
    week: list.filter((i) => now - Number(i.createdAt) < 7 * STATS_DAY).length,
    streak,
    scores,
    scored: scoredItems.length,
    strongest,
    weakest,
    tip,
    groups,
    weeks,
    activeDays,
    rangeCount,
  };
}

/** Günün söhbət sayı → rəng pilləsi 0–3 (3 = üç və daha çox). */
export const heatLevel = (n) => (n <= 0 ? 0 : Math.min(3, n));
