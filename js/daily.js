// ===== Di.Play — «Задание на сегодня»: 3 коротких шага на 5–10 минут =====
// План составляется один раз в день и хранится в progress.daily. Шаг считается выполненным,
// если сегодня в журнале (progress.log) есть результат с его ключом.

const DAILY_GAMES = [
  { key: 'game:pictures', href: '#/game/pictures', e: '🖼️', ru: 'Найди картинку', uz: 'Rasmni top' },
  { key: 'game:build', href: '#/game/build', e: '🔠', ru: 'Собери слово', uz: "So'zni yig'" },
  { key: 'game:memory', href: '#/game/memory', e: '🃏', ru: 'Найди пару', uz: 'Juftini top' },
  { key: 'words:riddles', href: '#/riddles', e: '🕵️', ru: 'Угадай слово', uz: "So'zni top" },
  { key: 'game:vowels', href: '#/vowels', e: '🔴', ru: 'Гласная или согласная', uz: 'Unli yoki undosh' },
  { key: 'game:puzzle', href: '#/game/puzzle', e: '🧩', ru: 'Пазл', uz: 'Boshqotirma' },
  { key: 'game:fillword', href: '#/game/fillword', e: '🔎', ru: 'Филворд', uz: "So'z qidir" },
  { key: 'game:crossword', href: '#/game/crossword', e: '✏️', ru: 'Кроссворд', uz: 'Krossvord' },
  { key: 'game:sylls', href: '#/sylls', e: '🧱', ru: 'Слово из слогов', uz: "Bo'g'inlardan so'z" },
];
function dailyPlan() {
  const t = today();
  if (progress.daily && progress.daily.d === t && progress.daily.steps) return progress.daily;
  const steps = [{ key: 'review', href: '#/review/go', e: '🧠', ru: 'Повтори слова', uz: "So'zlarni takrorla" }];
  // Упражнение: по чётным дням — грамматика, по нечётным — чтение. Сначала то, что ещё не пройдено.
  const pickFirst = (list, pre) => list.find(x => !isDone(pre + x.id)) || list[t % list.length];
  if (t % 2 === 0) { const g = pickFirst(CONTENT.grammar, 'gram:'); steps.push({ key: 'gram:' + g.id, href: '#/gram/' + g.id, e: '✍️', ru: g.title, uz: g.uz || 'Grammatika' }); }
  else { const r = pickFirst(CONTENT.reading, 'read:'); steps.push({ key: 'read:' + r.id, href: '#/read/' + r.id, e: '📖', ru: 'Прочитай: ' + r.title, uz: r.uz || "O'qish" }); }
  steps.push(DAILY_GAMES[t % DAILY_GAMES.length]);
  progress.daily = { d: t, steps, bonus: false };
  saveProgress();
  return progress.daily;
}
const dailyDone = s => (progress.log || []).some(l => l.d === today() && l.k === s.key);
function dailyState() {
  const p = dailyPlan();
  const done = p.steps.map(dailyDone);
  const n = done.filter(Boolean).length;
  if (n === p.steps.length && !p.bonus) {
    p.bonus = true; addStars(3);
    setTimeout(() => badgeToast({ e: '🎯', name: 'Задание дня выполнено! +3 ⭐', uz: 'Kunlik vazifa bajarildi!' }), 400);
  }
  return { p, done, n, all: n === p.steps.length };
}
// Карточка на главной
function dailyCard() {
  const { done, n, all } = dailyState();
  return `<a class="daily-card ${all ? 'ok' : ''}" href="#/daily"><span class="dc-e">${all ? '✅' : '🎯'}</span>
    <div><b>${all ? 'Задание дня выполнено!' : 'Задание на сегодня'}</b><small>${all ? 'Молодец! Приходи завтра' : '3 шага · 5–10 минут'} <span class="uz">· ${all ? 'Barakalla! Ertaga kel' : 'Bugungi vazifa'}</span></small></div>
    <span class="dc-dots">${done.map(d => `<i class="${d ? 'on' : ''}"></i>`).join('')}</span><b class="dc-n">${n}/3</b></a>`;
}
function pageDaily() {
  const { p, done, all } = dailyState();
  const next = p.steps.findIndex((s, i) => !done[i]);
  app.innerHTML = header('Задание на сегодня', '#/', 'Bugungi vazifa') +
    hint('Сделай три коротких шага по порядку. За всё задание — ещё +3 ⭐.', "Uchta qisqa qadamni tartib bilan bajar. Butun vazifa uchun yana +3 ⭐.") +
    `<div class="daily-steps">${p.steps.map((s, i) => `<a class="ds ${done[i] ? 'ok' : i === next ? 'cur' : ''}" href="${s.href}" data-i="${i}">
        <b class="ds-n">${done[i] ? '✓' : i + 1}</b><span class="ds-e">${s.e}</span>
        <div><b>${s.ru}</b><small>${s.uz}</small></div></a>`).join('')}</div>
    ${all ? `<div class="finish"><div class="big-emoji">🎉</div><h2>Всё сделано на сегодня!</h2><p class="uz">Bugun hammasi bajarildi!</p>
        <div class="row"><a class="btn" href="#/">На главную</a></div></div>`
      : `<div class="row"><a class="btn" id="dgo" href="${p.steps[next].href}">▶ ${next === 0 ? 'Начать' : 'Продолжить'}</a></div>`}`;
  const back = () => { window.__hwReturn = '#/daily'; window.__hwLabel = '🎯 К заданию дня · Kunlik vazifa'; };
  app.querySelectorAll('.ds, #dgo').forEach(a => a.addEventListener('click', back));
}
Object.assign(EXTRA_ROUTES, { daily: pageDaily });
