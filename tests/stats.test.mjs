import { test } from "node:test";
import assert from "node:assert/strict";
import { computeProfile, heatLevel, localDayKey, PROFILE_WEEKS } from "../src/stats.js";

// 2026-12-09, çərşənbə, 15:00 (yerli vaxt)
const NOW = new Date(2026, 11, 9, 15, 0).getTime();
const at = (daysAgo, hour = 12) => new Date(2026, 11, 9 - daysAgo, hour, 0).getTime();
const item = (o) => ({ modeId: "socratic", category: "inquiry", createdAt: at(0), updatedAt: at(0), summary: null, ...o });

test("boş siyahı: sıfırlar, 10 həftəlik boş təqvim, bu həftənin gələcək günləri", () => {
  const p = computeProfile([], { now: NOW });
  assert.equal(p.total, 0);
  assert.equal(p.week, 0);
  assert.equal(p.streak, 0);
  assert.equal(p.scored, 0);
  assert.equal(p.strongest, null);
  assert.equal(p.weakest, null);
  assert.equal(p.tip, null);
  assert.deepEqual(p.groups, []);
  assert.equal(p.weeks.length, PROFILE_WEEKS);
  assert.ok(p.weeks.every((w) => w.length === 7));
  // son sütun: B.e. 7 dek ... Bazar 13 dek; bu gün çərşənbədir → C.a., Cümə, Şənbə, Bazar gələcəkdir
  const last = p.weeks.at(-1);
  assert.equal(new Date(last[0].t).getDay(), 1);
  assert.deepEqual(last.map((d) => d.future), [false, false, false, true, true, true, true]);
  assert.equal(localDayKey(last[2].t), localDayKey(NOW));
  assert.equal(p.activeDays, 0);
});

test("ardıcıl günlər: bu gün yoxdursa dünəndən sayılır, boşluqda dayanır", () => {
  const a = computeProfile([item({ createdAt: at(0) }), item({ createdAt: at(1), updatedAt: at(1) }), item({ createdAt: at(2), updatedAt: at(2) })], { now: NOW });
  assert.equal(a.streak, 3);
  const b = computeProfile([item({ createdAt: at(1), updatedAt: at(1) }), item({ createdAt: at(2), updatedAt: at(2) }), item({ createdAt: at(4), updatedAt: at(4) })], { now: NOW });
  assert.equal(b.streak, 2);
  // yenilənmə günü də sayılır (köhnə söhbət bu gün davam etdirilib)
  const c = computeProfile([item({ createdAt: at(20), updatedAt: at(0) })], { now: NOW });
  assert.equal(c.streak, 1);
  assert.equal(c.week, 0);
});

test("təqvim: gün üzrə söhbət sayı, bir söhbət bir gündə bir dəfə", () => {
  const p = computeProfile(
    [item({ createdAt: at(0, 9), updatedAt: at(0, 18) }), item({ createdAt: at(0), updatedAt: at(0) }), item({ createdAt: at(1), updatedAt: at(0) }), item({ createdAt: at(200), updatedAt: at(200) })],
    { now: NOW },
  );
  const days = p.weeks.flat();
  const today = days.find((d) => localDayKey(d.t) === localDayKey(NOW));
  const yday = days.find((d) => localDayKey(d.t) === localDayKey(at(1)));
  assert.equal(today.n, 3);
  assert.equal(yday.n, 1);
  assert.equal(p.activeDays, 2);
  assert.equal(p.rangeCount, 4);
  assert.deepEqual([0, 1, 2, 3, 7].map(heatLevel), [0, 1, 2, 3, 3]);
});

test("ballar: son 10 xülasə köhnədən yeniyə, son 5-in ortası və əvvəlki 5 ilə fərq", () => {
  const vals = [1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 5]; // 12 xülasə, ilk ikisi atılır
  const items = vals.map((v, i) => item({ updatedAt: at(12 - i), summary: "x", scores: { clarity: v, evidence: 3, logic: i % 2 ? 2 : null } }));
  const p = computeProfile(items, { now: NOW });
  const cl = p.scores.find((s) => s.k === "clarity");
  assert.deepEqual(cl.points.map((x) => x.v), [2, 2, 2, 2, 3, 3, 3, 4, 4, 5]);
  assert.ok(cl.points[0].t < cl.points.at(-1).t);
  assert.equal(cl.now, (3 + 3 + 4 + 4 + 5) / 5);
  assert.equal(cl.before, (2 + 2 + 2 + 2 + 3) / 5);
  const lg = p.scores.find((s) => s.k === "logic");
  assert.equal(lg.points.length, 5); // null ballar nöqtə deyil
  assert.equal(lg.before, null); // 5-dən az əvvəlki dəyər yoxdur
  assert.equal(p.scored, 10);
  assert.deepEqual(p.strongest, { k: "clarity", v: 3.8 });
  assert.deepEqual(p.weakest, { k: "logic", v: 2 });
});

test("ballar: hamısı bərabərdirsə zəif bal yoxdur; səhv ballar atılır", () => {
  const p = computeProfile([item({ summary: "x", scores: { clarity: 4, evidence: 4, logic: 4 } }), item({ summary: "x", scores: { clarity: 9, evidence: "x", logic: 0 } })], { now: NOW });
  assert.equal(p.scored, 1);
  assert.deepEqual(p.strongest, { k: "clarity", v: 4 });
  assert.equal(p.weakest, null);
});

test("qruplar: çoxdan aza, zəncirlər sayılmır, categoryOf köçmüş rejimi düzəldir", () => {
  const items = [
    item({ modeId: "socratic", category: "inquiry" }),
    item({ modeId: "feynman", category: "inquiry" }),
    item({ modeId: "ruthless-competition", category: "decision" }),
    item({ modeId: "devils-advocate", category: "challenge" }),
    item({ kind: "chain", modeId: null, category: null }),
  ];
  const moved = { "ruthless-competition": "strategy" };
  const p = computeProfile(items, { now: NOW, categoryOf: (i) => moved[i.modeId] ?? i.category });
  assert.deepEqual(p.groups, [
    { id: "inquiry", n: 2 },
    { id: "strategy", n: 1 },
    { id: "challenge", n: 1 },
  ]);
  assert.equal(p.total, 5);
});

test("məşqçinin son məsləhəti: ən yeni xülasədən, məsləhətsiz xülasə keçilir", () => {
  const coach = (tip) => `Xülasə.\n<coach clarity="4" evidence="3" logic="4">\n+ yaxşı\n− zəif\n> ${tip}\n</coach>`;
  const items = [
    item({ modeId: "steelman", updatedAt: at(3), summary: coach("köhnə məsləhət") }),
    item({ modeId: "socratic", updatedAt: at(1), summary: coach("iddianı bir faktla bağla") }),
    item({ modeId: "panel", updatedAt: at(0), summary: "Xülasə, rəysiz." }),
  ];
  const p = computeProfile(items, { now: NOW });
  assert.deepEqual(p.tip, { text: "iddianı bir faktla bağla", modeId: "socratic", t: at(1) });
});
