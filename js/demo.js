// ===== Di.Play — демо-режим для показа (защита, презентация) =====
// Заполняет сайт примерными данными: ученик с историей занятий и класс из 8 учеников у учителя.
// Настоящие данные сохраняются в копию и полностью возвращаются кнопкой «Выйти из демо».

const DEMO_KEY = 'diplay-demo-backup';
const demoActive = () => { try { return !!localStorage.getItem(DEMO_KEY); } catch (e) { return false; } };
const DEMO_CLASS = [
  ['Азиз Каримов', 0.62, 0.75], ['Малика Юсупова', 0.85, 0.9], ['Тимур Рашидов', 0.45, 0.5], ['Нодира Алиева', 0.7, 0.65],
  ['Жасур Ахмедов', 0.25, 0.2], ['Севара Назарова', 0.55, 0.8], ['Бехзод Исмоилов', 0.35, 0.35], ['Дилноза Турсунова', 0.75, 0.7],
];
function demoRand(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Примерный прогресс ученика: lvl — сколько пройдено (0..1), rate — как часто занимается
function demoProgress(name, lvl, rate, seed, activeToday) {
  const rnd = demoRand(seed), t = today();
  const p = { name, cls: '2 «А»', grp: seed % 2 ? '1' : '2', stars: 0, letters: [], games: {}, done: {}, words: {}, scores: {}, log: [], hist: {}, reads: [], act: {}, goal: 5, badges: {} };
  p.letters = ALPHABET.slice(0, Math.min(ALPHABET.length, Math.round(12 + lvl * 30))).map(a => a.l);
  p.letters.forEach(l => { p.done['trace:' + l] = true; });
  // Слова в коробках повторения
  const words = ALL_WORDS.slice().sort(() => rnd() - 0.5).slice(0, Math.round(ALL_WORDS.length * lvl * 0.8));
  words.forEach(w => { const b = Math.min(5, Math.floor(rnd() * 6 * lvl + lvl * 2)); p.words[w.w] = { b, due: t + (b ? REVIEW_DAYS[b] : 0) - Math.floor(rnd() * 4) }; });
  // Уроки по программе: первые N пройдены вместе с их заданиями
  const topics = [];
  CURRICULUM.quarters.forEach(q => q.topics.forEach((tp, ti) => { if (tp.links.map(linkInfo).filter(Boolean).length) topics.push([q.n, ti, tp]); }));
  topics.slice(0, Math.round(topics.length * lvl)).forEach(([qn, ti, tp]) => {
    p.done['lesson:' + qn + '-' + ti] = true;
    tp.links.forEach(l => { const [type, id] = l.split(':'); if (['gram', 'read', 'book', 'dialog', 'listen'].includes(type)) p.done[type + ':' + id] = true; });
  });
  for (let k = 0; k < Math.round(lvl * 6); k++) p.done['speak:demo:' + k] = true;
  if (lvl > 0.4) ['write:letter', 'write:dictation', 'retell:repka', 'color:house', 'diag'].forEach(k => p.done[k] = true);
  // Дни занятий за 4 недели и звёзды по дням
  // главный демо-ученик занимается 5 дней подряд — видна серия 🔥
  for (let k = 0; k < 28; k++) if ((activeToday && k < 5) || (k > 0 && rnd() < rate)) p.act[t - k] = 3 + Math.floor(rnd() * 9);
  const base = Math.round(40 + lvl * 80);
  let cum = base;
  for (let k = 27; k >= 0; k--) { cum += p.act[t - k] || 0; p.hist[t - k] = [cum, Math.round(words.length * 0.4 * (1 - k / 40)), Object.keys(p.done).length]; }
  p.stars = cum;
  // Результаты заданий и журнал
  const keys = Object.keys(p.done).filter(k => /^(gram|read|book|dialog|listen|write):/.test(k));
  const actDays = Object.keys(p.act).map(Number).sort((a, b) => a - b);
  keys.forEach((k, i) => {
    const best = Math.min(1, 0.55 + lvl * 0.35 + rnd() * 0.2), d = actDays[Math.floor(i / keys.length * actDays.length)] || t;
    const q = 8, e = Math.round((1 - best) * q);
    p.scores[k] = { best, last: best, n: 1 + Math.floor(rnd() * 3), d, e, q };
    p.log.push({ d, k, p: Math.round(best * 100), e });
  });
  ['pictures', 'build', 'fillword', 'memory', 'crossword', 'puzzle', 'vowels'].forEach(g => { p.games[g] = Math.floor(rnd() * 8 * lvl + 1); });
  // Чтение вслух: скорость растёт
  const reads = CONTENT.reading.slice(0, 6);
  reads.forEach((r, i) => p.reads.push({ d: t - 25 + i * 5, title: r.title, wpm: Math.round(14 + lvl * 20 * (i + 1) / reads.length + rnd() * 4) }));
  p.diag = { d: t - 27, s: { letters: [2, 3], words: [2, 3], listen: [1, 2], read: [1, 2], gram: [1, 2] }, total: 0.58 };
  return p;
}
function demoBadges(p) {
  const keep = progress; progress = p;
  try { BADGES.filter(b => b.ok(badgeStats())).forEach((b, i) => { p.badges[b.id] = today() - i; }); } finally { progress = keep; }
}
// Список классов учителя, профиль и несколько уроков у доски за последние дни
function demoClasses() {
  const rnd = demoRand(7), t = today();
  const pup = (n, grp, i) => { const [first, last] = n.split(' '); return { id: 'demo' + i, last, first, grp }; };
  const a = DEMO_CLASS.map(([n], i) => pup(n, (101 + i) % 2 ? 1 : 2, i));
  const b = ['Камола Саидова', 'Шерзод Ергашев', 'Гулноза Хасанова', 'Улугбек Маматов', 'Мадина Обидова', 'Сардор Каримов'].map((n, i) => pup(n, i < 3 ? 1 : 2, 20 + i));
  const board = [];
  [['gram:kto-chto', 'Кто? Что?', 6], ['dialog:znakomstvo', 'Знакомство', 3], ['read:shkola', 'В школе', 1]].forEach(([key, task, ago]) =>
    a.forEach(p => { for (let k = 0; k < 2; k++) board.push({ d: t - ago, pid: p.id, key, task, ok: rnd() < 0.55 + (p.grp === 1 ? 0.15 : 0) }); }));
  return { profile: { last: 'Каримова', first: 'Малика', middle: 'Рустамовна', region: 'Хорезмская область', city: 'Ургенч', school: 'Школа № 12' },
    classes: [{ id: 'demoA', name: '2 «А»', pupils: a }, { id: 'demoB', name: '2 «Б»', pupils: b }], board };
}
function demoOn() {
  if (demoActive()) return;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  localStorage.setItem(DEMO_KEY, JSON.stringify({ progress: get(STORE), teacher: get(TEACHER_STORE), role: get('diplay-role'), checks: get('diplay-teacher-checks'), classes: get('diplay-classes-v1') }));
  // Класс учителя: коды отчётов 8 учеников
  const keep = progress, codes = [];
  try {
    DEMO_CLASS.forEach(([n, lvl, rate], i) => { progress = demoProgress(n, lvl, rate, 101 + i, i === 0); codes.push(makeReportCode()); });
  } finally { progress = keep; }
  const me = demoProgress(DEMO_CLASS[0][0], DEMO_CLASS[0][1], DEMO_CLASS[0][2], 101, true);
  demoBadges(me);
  localStorage.setItem(STORE, JSON.stringify(me));
  localStorage.setItem(TEACHER_STORE, JSON.stringify(codes));
  localStorage.setItem('diplay-role', 'pupil');
  localStorage.removeItem('diplay-teacher-checks');
  localStorage.setItem('diplay-classes-v1', JSON.stringify(demoClasses()));
  progress = me;            // чтобы случайное сохранение до перезагрузки не затёрло демо-данные
  demoReload();
}
function demoOff() {
  let b = null; try { b = JSON.parse(localStorage.getItem(DEMO_KEY) || 'null'); } catch (e) {}
  const put = (k, v) => { if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, v); };
  if (b) { put(STORE, b.progress); put(TEACHER_STORE, b.teacher); put('diplay-role', b.role); put('diplay-teacher-checks', b.checks); put('diplay-classes-v1', b.classes); }
  localStorage.removeItem(DEMO_KEY);
  progress = loadProgress();
  demoReload();
}
// Полная перезагрузка на главную (смена query, без события hashchange)
const demoReload = () => { location.href = location.pathname + '?t=' + Date.now() + '#/'; };
function pageDemo() {
  const on = demoActive();
  app.innerHTML = header('Демо-режим', '#/', 'Namoyish rejimi') + `
    <div class="panel priv"><h3>🎬 Для показа на защите или уроке</h3>
      <p>Демо-режим заполняет сайт примерными данными: ученик «Азиз Каримов» с историей занятий за 4 недели, графиками, значками и пройденными уроками, а в кабинете учителя — класс из 8 учеников с днями занятий, список классов 2 «А» и 2 «Б» и результаты уроков у доски.</p>
      <p>Ваши настоящие данные не пропадут: они сохраняются в копию и возвращаются кнопкой «Выйти из демо».</p>
      <p class="uz">Namoyish rejimi saytni namunaviy ma'lumotlar bilan to'ldiradi. Haqiqiy ma'lumotlaringiz saqlanib qoladi va «Demodan chiqish» tugmasi bilan qaytadi.</p></div>
    <div class="row">${on ? '<button class="btn" id="demo-off">↩️ Выйти из демо</button>' : '<button class="btn" id="demo-on">🎬 Включить демо</button>'}</div>
    ${on ? `<div class="row"><a class="btn btn-light" href="#/progress">Мои успехи (ученик)</a><a class="btn btn-light" href="#/teacher">Кабинет учителя</a></div>` : ''}`;
  const a = document.getElementById('demo-on'); if (a) a.onclick = demoOn;
  const b = document.getElementById('demo-off'); if (b) b.onclick = demoOff;
}
// Полоса «Демо-режим» вверху каждой страницы
(function demoBar() {
  if (!demoActive()) return;
  const bar = document.createElement('div');
  bar.className = 'demo-bar';
  bar.innerHTML = '🎬 Демо-режим: примерные данные <button id="demo-exit">Выйти</button>';
  document.body.prepend(bar);
  bar.querySelector('#demo-exit').onclick = demoOff;
})();
Object.assign(EXTRA_ROUTES, { demo: pageDemo });
