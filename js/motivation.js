// ===== Di.Play — мотивация: уровни, серии дней, значки, цель на день =====
// Показываем личный прогресс ребёнка, а не сравнение с другими (по ТЗ, п. 7).

const LEVELS = [
  [0, 'Новичок', 'Yangi boshlovchi'], [15, 'Знаток букв', 'Harflar bilimdoni'], [40, 'Первые слова', "Birinchi so'zlar"],
  [80, 'Читатель', 'Kitobxon'], [140, 'Знаток слов', "So'zlar bilimdoni"], [220, 'Умник', 'Aqlli'],
  [320, 'Мастер чтения', "O'qish ustasi"], [450, 'Знаток русского', 'Rus tili bilimdoni'], [600, 'Чемпион', 'Chempion'], [800, 'Профессор', 'Professor'],
];
function levelInfo(stars = progress.stars) {
  let i = LEVELS.length - 1;
  while (i > 0 && stars < LEVELS[i][0]) i--;
  const next = LEVELS[i + 1];
  return { n: i + 1, name: LEVELS[i][1], uz: LEVELS[i][2], from: LEVELS[i][0], to: next ? next[0] : null,
    pct: next ? (stars - LEVELS[i][0]) / (next[0] - LEVELS[i][0]) : 1 };
}

// Активность по дням: сколько звёзд заработано в каждый день
function markActive(stars = 0) {
  const a = progress.act || (progress.act = {});
  const d = today();
  a[d] = (a[d] || 0) + stars;
  const days = Object.keys(a).map(Number).sort((x, y) => x - y);
  if (days.length > 90) days.slice(0, days.length - 90).forEach(k => delete a[k]);
}
function streakDays() {
  const a = progress.act || {};
  let d = today();
  if (a[d] === undefined) d--;               // сегодня ещё не занимался — серия не прервана
  let n = 0;
  while (a[d] !== undefined) { n++; d--; }
  return n;
}
const starsToday = () => (progress.act || {})[today()] || 0;
const dailyGoal = () => progress.goal || 5;

const BADGES = [
  { id: 'star1', e: '⭐', name: 'Первая звезда', uz: 'Birinchi yulduz', ok: s => s.stars >= 1 },
  { id: 'abc', e: '🔤', name: 'Весь алфавит', uz: 'Butun alifbo', ok: s => s.letters >= 33 },
  { id: 'words20', e: '📖', name: '20 новых слов', uz: "20 ta yangi so'z", ok: s => s.started >= 20 },
  { id: 'learn10', e: '🧠', name: '10 слов выучено', uz: "10 ta so'z yodlandi", ok: s => s.learned >= 10 },
  { id: 'gram5', e: '✍️', name: '5 правил', uz: '5 ta qoida', ok: s => s.gram >= 5 },
  { id: 'gramAll', e: '🎓', name: 'Все правила', uz: 'Barcha qoidalar', ok: s => s.gram >= CONTENT.grammar.length },
  { id: 'books', e: '🎧', name: 'Все аудиокниги', uz: 'Barcha audiokitoblar', ok: s => s.books >= CONTENT.books.length },
  { id: 'reader', e: '📚', name: 'Все тексты', uz: 'Barcha matnlar', ok: s => s.reading >= CONTENT.reading.length },
  { id: 'speed30', e: '⚡', name: '30 слов в минуту', uz: "Daqiqada 30 so'z", ok: s => s.wpm >= 30 },
  { id: 'streak3', e: '🔥', name: '3 дня подряд', uz: '3 kun ketma-ket', ok: s => s.streak >= 3 },
  { id: 'streak7', e: '🏅', name: 'Неделя подряд', uz: 'Bir hafta ketma-ket', ok: s => s.streak >= 7 },
  { id: 'games10', e: '🎮', name: '10 игр', uz: "10 ta o'yin", ok: s => s.games >= 10 },
  { id: 'lesson5', e: '📅', name: '5 уроков', uz: '5 ta dars', ok: s => s.lessons >= 5 },
  { id: 'hw', e: '📌', name: 'Задание сдано', uz: 'Vazifa topshirildi', ok: s => s.sent },
  { id: 'stars100', e: '🌟', name: '100 звёзд', uz: '100 ta yulduz', ok: s => s.stars >= 100 },
  { id: 'goal', e: '🎯', name: 'Цель дня выполнена', uz: 'Kunlik maqsad bajarildi', ok: s => s.goalDone },
];
function badgeStats() {
  const done = Object.keys(progress.done || {}), words = Object.values(progress.words || {});
  const cnt = p => done.filter(k => k.startsWith(p)).length;
  return {
    stars: progress.stars, letters: (progress.letters || []).length, started: words.length, learned: words.filter(w => w.b >= 4).length,
    gram: cnt('gram:'), books: cnt('book:'), reading: cnt('read:'), lessons: cnt('lesson:'),
    wpm: Math.max(0, ...(progress.reads || []).map(r => r.wpm || 0)), streak: streakDays(),
    games: Object.values(progress.games || {}).reduce((a, b) => a + b, 0), sent: !!progress.sent, goalDone: starsToday() >= dailyGoal(),
  };
}
// Вызывается из saveProgress: выдаёт новые значки и показывает поздравление
function checkBadges() {
  const got = progress.badges || (progress.badges = {});
  const s = badgeStats();
  const fresh = BADGES.filter(b => !got[b.id] && b.ok(s));
  fresh.forEach(b => got[b.id] = today());
  if (fresh.length) setTimeout(() => fresh.forEach((b, i) => setTimeout(() => badgeToast(b), i * 2600)), 600);
}
function badgeToast(b) {
  const t = document.createElement('div');
  t.className = 'badge-toast';
  t.innerHTML = `<span>${b.e}</span><div><small>Новый значок!</small><b>${b.name}</b><small class="uz">${b.uz}</small></div>`;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 2400);
}

// Полоска на главной: уровень, серия, цель дня
function motivationStrip() {
  const lv = levelInfo(), st = streakDays(), td = starsToday(), g = dailyGoal();
  return `<a class="mot" href="#/progress">
    <div class="mot-lv"><b>${lv.n}</b><div><small>Уровень · Daraja</small><span>${lv.name}</span>
      <div class="mot-bar"><i style="width:${Math.round(lv.pct * 100)}%"></i></div></div></div>
    <div class="mot-x"><span>🔥</span>${st ? `<b>${st}</b><small>${st % 10 === 1 && st % 100 !== 11 ? 'день' : [2, 3, 4].includes(st % 10) && ![12, 13, 14].includes(st % 100) ? 'дня' : 'дней'} подряд</small>` : '<b class="start">Начни</b><small>серию сегодня!</small>'}</div>
    <div class="mot-x ${td >= g ? 'ok' : ''}"><span>🎯</span><b>${Math.min(td, g)}/${g}</b><small>${td >= g ? 'цель ✓' : 'цель дня'}</small></div>
  </a>`;
}
// Блок на «Мои успехи»: значки и выбор цели
function motivationPanel() {
  const got = progress.badges || {}, lv = levelInfo();
  return `<h2 class="sub">Уровень и значки <span class="uz">Daraja va nishonlar</span></h2>
    <div class="panel mot-level"><b>Уровень ${lv.n} — ${lv.name}</b> <span class="uz">· ${lv.uz}</span>
      <div class="mot-bar big"><i style="width:${Math.round(lv.pct * 100)}%"></i></div>
      <small>${lv.to ? `До следующего уровня: ${lv.to - progress.stars} ⭐` : 'Самый высокий уровень!'}</small></div>
    <div class="badges">${BADGES.map(b => `<div class="badge ${got[b.id] ? 'got' : ''}" title="${b.name}"><span>${got[b.id] ? b.e : '🔒'}</span><small>${b.name}</small></div>`).join('')}</div>
    <div class="panel goal-pick"><b>🎯 Моя цель на день:</b> <span class="uz">Kunlik maqsadim</span>
      <div class="row">${[3, 5, 10, 15].map(n => `<button class="btn ${dailyGoal() === n ? '' : 'btn-light'} goal-btn" data-g="${n}">${n} ⭐</button>`).join('')}</div></div>`;
}
function motivationBind() {
  app.querySelectorAll('.goal-btn').forEach(b => b.onclick = () => { progress.goal = +b.dataset.g; saveProgress(); pageProgress(); });
}
