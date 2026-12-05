// ===== Di.Play — повторение слов (интервальное повторение, коробки Лейтнера) =====
// Каждое слово лежит в «коробке» 0–5. Ответил верно с первого раза — слово переходит
// в следующую коробку и вернётся позже; ошибся — слово возвращается в коробку 1 (завтра).
// Всё хранится только в localStorage этого устройства (progress.words).

const REVIEW_DAYS = [0, 1, 2, 4, 7, 14];   // через сколько дней повторить слово из коробки N
const REVIEW_MAX = 10;                     // слов в одном занятии
const REVIEW_NEW = 4;                      // новых слов за занятие, если повторять нечего

function today() { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); }
function wordBook() { if (!progress.words) progress.words = {}; return progress.words; }
function wordInfo(w) { return ALL_WORDS.find(x => x.w === w); }

// Слово встретилось ребёнку (открыл карточку) — кладём в коробку 0, если его ещё нет
function reviewSeen(w) {
  const book = wordBook();
  if (!book[w] && wordInfo(w)) { book[w] = { b: 0, due: today() }; saveProgress(); }
}
// Результат по слову из игры или повторения
function reviewMark(w, ok) {
  if (!wordInfo(w)) return;
  const book = wordBook();
  const it = book[w] || { b: 0, due: today() };
  if (ok) { it.b = Math.min(it.b + 1, 5); it.due = today() + REVIEW_DAYS[it.b]; }
  else { it.b = 1; it.due = today() + 1; }
  book[w] = it; saveProgress();
}
function reviewDue() {
  const book = wordBook(), t = today();
  return Object.keys(book).filter(w => book[w].due <= t && wordInfo(w))
    .sort((a, b) => book[a].b - book[b].b || book[a].due - book[b].due);
}
function reviewStats() {
  const book = wordBook(), ks = Object.keys(book);
  return { total: ks.length, learned: ks.filter(w => book[w].b >= 4).length, due: reviewDue().length };
}

function pageReview() {
  const s = reviewStats();
  const boxes = [0, 1, 2, 3, 4, 5].map(b => Object.values(wordBook()).filter(x => x.b === b).length);
  app.innerHTML = header('Повторение слов', '#/', "So'zlarni takrorlash") + `
    <div class="rv-hero">
      <div class="big-emoji">${s.due ? '🧠' : '🌙'}</div>
      <h2>${s.due ? `Сегодня повторить: ${s.due}` : s.total ? 'На сегодня всё повторено!' : 'Начнём учить слова!'}</h2>
      <p class="uz">${s.due ? `Bugun takrorlash kerak: ${s.due} ta so'z` : s.total ? "Bugungi takrorlash tugadi!" : "So'zlarni o'rganishni boshlaymiz!"}</p>
      <a class="btn" href="#/review/go">${s.due ? 'Повторять' : 'Новые слова'} →</a>
    </div>
    <h2 class="sub">Мои слова <span class="uz">Mening so'zlarim</span></h2>
    <div class="rv-boxes">${boxes.map((n, b) =>
      `<div class="rv-box rv-b${b}"><b>${n}</b><small>${['новые', '1 день', '2 дня', '4 дня', '7 дней', '14 дней'][b]}</small></div>`).join('')}</div>
    <div class="stats">
      <div class="stat"><span>📚</span><b>${s.total} / ${ALL_WORDS.length}</b><small>слов начато</small></div>
      <div class="stat"><span>🏅</span><b>${s.learned}</b><small>слов выучено</small></div>
    </div>
    ${hint('Слова возвращаются для повторения через 1, 2, 4, 7 и 14 дней. Заходи каждый день!',
      "So'zlar 1, 2, 4, 7 va 14 kundan keyin takrorlanadi. Har kuni kirib tur!")}`;
}

function reviewSession() {
  let queue = reviewDue().slice(0, REVIEW_MAX);
  const fresh = [];
  if (queue.length < REVIEW_NEW) {
    const book = wordBook();
    const unseen = shuffle(ALL_WORDS.filter(x => !book[x.w])).slice(0, REVIEW_NEW - queue.length + 2);
    unseen.forEach(x => { fresh.push(x.w); queue.push(x.w); });
  }
  if (!queue.length) { location.hash = '#/review'; return; }
  queue = shuffle(queue).map(w => ({ w, intro: fresh.includes(w), retry: false }));
  const total = queue.length;
  let done = 0, correct = 0;

  function next() {
    if (!queue.length) {
      const st = correct >= 8 ? 3 : correct >= 4 ? 2 : correct ? 1 : 0;
      recordResult('review', total ? correct / total : 1);
      app.innerHTML = header('Повторение слов', '#/review') +
        finishScreen(st, '#/review/go', `Правильно с первого раза: ${correct} из ${total}`, '#/review', 'К словам');
      return;
    }
    const q = queue.shift();
    const t = wordInfo(q.w);
    if (q.intro) return intro(q, t);
    (Math.random() < 0.5 ? askPicture : askWord)(q, t);
  }
  function bar() { return `<div class="progress-bar"><i style="width:${done / (done + queue.length + 1) * 100}%"></i></div>`; }

  // Новое слово: сначала показать и озвучить
  function intro(q, t) {
    app.innerHTML = header('Новое слово', '#/review', "Yangi so'z") + bar() + `
      <div class="rv-card"><span class="emoji">${t.e}</span><b>${t.w}</b><small class="uz">${t.uz}</small>
      <button class="spk-big" id="again">🔊</button></div>
      ${hint('Послушай и повтори.', 'Tingla va takrorla.')}
      <button class="btn" id="go">Понятно →</button>`;
    speak(t.w);
    document.getElementById('again').onclick = () => speak(t.w);
    document.getElementById('go').onclick = () => { reviewSeen(t.w); q.intro = false; queue.splice(Math.min(2, queue.length), 0, q); next(); };
  }
  function answer(q, t, ok, first) {
    if (ok) {
      if (!q.retry) { reviewMark(t.w, first); if (first) correct++; }
      done++;
      later(next, 900);
    } else if (!q.retry) {
      reviewMark(t.w, false);
      q.retry = true;
    }
  }
  // Слушай слово — выбери картинку
  function askPicture(q, t) {
    const opts = shuffle([t, ...pick(ALL_WORDS.filter(x => x.e !== t.e), 3)]);
    app.innerHTML = header('Что это?', '#/review', 'Bu nima?') + bar() + `
      <div class="question"><button class="spk-big" id="again">🔊</button><span class="qword">${t.w}</span></div>
      <div class="options">${opts.map(o => `<button class="opt" data-w="${o.w}">${o.e}</button>`).join('')}</div>
      <p class="feedback" id="fb"></p>`;
    bind(q, t);
  }
  // Смотри на картинку — выбери слово
  function askWord(q, t) {
    const opts = shuffle([t, ...pick(ALL_WORDS.filter(x => x.w !== t.w && x.e !== t.e), 3)]);
    app.innerHTML = header('Как это называется?', '#/review', 'Bu nima deyiladi?') + bar() + `
      <div class="rv-card"><span class="emoji">${t.e}</span></div>
      <div class="rv-words">${opts.map(o => `<button class="opt rv-w" data-w="${o.w}">${o.w}</button>`).join('')}</div>
      <p class="feedback" id="fb"></p>`;
    bind(q, t, true);
  }
  function bind(q, t, sayAfter) {
    const again = document.getElementById('again');
    if (again) { speak(t.w); again.onclick = () => speak(t.w); }
    let first = true;
    app.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const fb = document.getElementById('fb');
      if (b.dataset.w === t.w) {
        b.classList.add('ok'); app.querySelectorAll('.opt').forEach(x => x.disabled = true);
        fb.textContent = praise(); fb.className = 'feedback good';
        if (sayAfter) speak(t.w);
        answer(q, t, true, first);
      } else {
        b.classList.add('bad'); b.disabled = true;
        fb.textContent = 'Попробуй ещё раз'; fb.className = 'feedback';
        if (first) { first = false; answer(q, t, false); queue.push({ w: t.w, intro: false, retry: true }); }
      }
    });
  }
  next();
}

Object.assign(EXTRA_ROUTES, { review: arg => (arg === 'go' ? reviewSession : pageReview)() });
