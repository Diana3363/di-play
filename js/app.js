// ===== Di.Play — основная логика =====
const app = document.getElementById('app');

// ---------- Помощники ----------
let pageGen = 0;
// Таймер, который не сработает, если ребёнок уже ушёл на другую страницу
function later(fn, ms) { const g = pageGen; return setTimeout(() => { if (g === pageGen) fn(); }, ms); }
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

// ---------- Прогресс (хранится только на этом устройстве) ----------
const STORE = 'diplay-progress-v1';
function loadProgress() {
  try { return Object.assign({ name: '', stars: 0, letters: [], games: {}, done: {} }, JSON.parse(localStorage.getItem(STORE) || '{}')); }
  catch (e) { return { name: '', stars: 0, letters: [], games: {} }; }
}
let progress = loadProgress();
function saveProgress() { if (typeof snapshotDay === 'function') snapshotDay(); if (typeof checkBadges === 'function') checkBadges(); try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch (e) {} updateStars(); }
function addStars(n) { progress.stars += n; if (typeof markActive === 'function') markActive(n); saveProgress(); }
function updateStars() { const s = document.getElementById('star-count'); if (s) s.textContent = progress.stars; }

// ---------- Озвучка ----------
// Сначала играем готовый mp3 (живой голос или Silero), если его нет — голос браузера
let player = null;
function stopAudio() {
  if (player) { player.pause(); player = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
function speak(text, rate = 0.8) {
  const key = text.toLowerCase();
  const file = (typeof AUDIO_FILES !== 'undefined') && AUDIO_FILES[key];
  stopAudio();
  if (file) {
    player = new Audio(encodeURI(file));
    player.play().catch(() => speakTTS(key, rate));
    return;
  }
  speakTTS(key, rate);
}
let ruVoice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith('ru'));
  ruVoice = vs.find(v => /google|natural|online/i.test(v.name)) || vs[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speakTTS(text, rate = 0.8) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ru-RU'; u.rate = rate;
  if (ruVoice) u.voice = ruVoice;
  speechSynthesis.speak(u);
}

// ---------- Общие элементы ----------
function header(title, back = '#/', uz = '') {
  return `<div class="page-head">
    <a class="back" href="${back}" aria-label="Назад">←</a>
    <div><h1>${title}</h1>${uz ? `<p class="uz">${uz}</p>` : ''}</div>
  </div>`;
}
function hint(ru, uz) { return `<p class="hint">${ru}<br><span class="uz">${uz}</span></p>`; }
function praise() { return pick(['Молодец!', 'Отлично!', 'Супер!', 'Умница!', 'Правильно!'], 1)[0]; }
function finishScreen(stars, again, text, back = '#/games', backLabel = 'К играм') {
  addStars(stars);
  return `<div class="finish">
    <div class="big-emoji">${stars ? '🏆' : '🎙️'}</div>
    <h2>${text || 'Ты справился!'}</h2>
    <p class="uz">Barakalla!</p>
    ${stars ? `<div class="stars-earned">${'⭐'.repeat(stars)}<span>+${stars}</span></div>` : ''}
    ${window.__hwReturn ? `<a class="btn btn-hw" href="${window.__hwReturn}">${window.__hwLabel || '📌 К домашнему заданию'}</a>` : ''}
    <div class="row">
      <a class="btn" href="${again}" onclick="setTimeout(route,0)">Ещё раз</a>
      <a class="btn btn-light" href="${back}">${backLabel}</a>
    </div>
  </div>`;
}

// ---------- Страницы ----------
function pageHome() {
  if (typeof needStart === 'function' && needStart()) return pageStart();
  const name = progress.name ? `, ${progress.name}` : '';
  window.__hwReturn = null;
  const T = (c, href, e, ru, uz, extra = '') => `<a class="tile t-${c}" href="${href}"><span class="ti">${e}</span><b>${ru}</b><small>${uz}</small>${extra}</a>`;
  const due = reviewDue().length;
  const sec = (ru, uz, tiles) => `<section class="home-sec"><h2>${ru} <span class="uz">${uz}</span></h2><div class="tiles">${tiles.join('')}</div></section>`;
  const nx = nextLesson();
  app.innerHTML = `
    <section class="hero compact">
      <h1>Привет${name}! 👋</h1>
      <p>Учим русский язык играя<span class="uz"> · O'ynab rus tilini o'rganamiz</span></p>
      <button class="btn btn-light install-btn" onclick="installApp()" ${installPrompt ? '' : 'hidden'}>📲 Установить на телефон</button>
    </section>
    ${motivationStrip()}
    ${typeof roleBanner === 'function' ? roleBanner() : ''}${hwBanner()}${testBanner()}
    ${typeof dailyCard === 'function' ? dailyCard() : ''}
    ${nx ? `<a class="continue" href="${nx.href}"><span class="play">▶</span><div><small>${nx.first ? 'Начни первый урок' : 'Продолжи урок'} <span class="uz">· ${nx.first ? 'Birinchi darsni boshla' : 'Darsni davom ettir'}</span></small><b>${nx.title}</b><small>Урок ${nx.lessons} · ${nx.q}-я четверть</small></div><span class="le">${nx.e}</span></a>`
      : `<a class="continue" href="#/review"><span class="play">▶</span><div><small>Все уроки пройдены! <span class="uz">· Barcha darslar o'tildi!</span></small><b>Повтори слова</b></div><span class="le">🧠</span></a>`}
    <a class="lessons-banner slim" href="#/lessons"><span>📅</span><div><b>Все уроки</b><small>2 класс · 68 уроков · Darslar</small></div><i>→</i></a>
    ${sec('Читаем', "O'qiymiz", [
      T('red', '#/alphabet', '🔤', 'Алфавит', 'Alifbo'), T('orange', '#/syllables', '🧩', 'Слоги', "Bo'g'inlar"),
      T('green', '#/words', '📚', 'Слова', "So'zlar"), T('teal', '#/reading', '📖', 'Чтение', "O'qish")])}
    ${sec('Слушаем, говорим, пишем', 'Tinglaymiz, gapiramiz, yozamiz', [
      T('purple', '#/books', '🎧', 'Аудиокниги', 'Audiokitoblar'), T('orange', '#/listen', '👂', 'Слушаем', 'Tinglaymiz'),
      T('red', '#/speaking', '🎙️', 'Говорим', 'Gapiramiz'), T('blue', '#/writing', '✏️', 'Письмо', 'Yozish')])}
    ${sec('Закрепляем', 'Mustahkamlaymiz', [
      T('green', '#/grammar', '✍️', 'Грамматика', 'Grammatika'), T('teal rv-tile', '#/review', '🧠', 'Повторение', 'Takrorlash', due ? `<i class="rv-badge">${due}</i>` : ''),
      T('blue', '#/games', '🎮', 'Игры', "O'yinlar"), T('purple', '#/progress', '🏅', 'Мои успехи', 'Natijalarim')])}`;
}

// Следующий непройденный урок программы (для кнопки «Продолжить»)
function nextLesson() {
  let any = false;
  for (const q of CURRICULUM.quarters) for (let ti = 0; ti < q.topics.length; ti++) {
    const t = q.topics[ti];
    if (!t.links.map(linkInfo).filter(Boolean).length) continue;
    if (isDone('lesson:' + q.n + '-' + ti)) { any = true; continue; }
    return { href: '#/lesson/' + q.n + '-' + ti, title: t.title, e: t.e, lessons: t.lessons, q: q.n, first: !any };
  }
  return null;
}

function pageAlphabet() {
  app.innerHTML = header('Алфавит', '#/', 'Alifbo') +
    hint('Нажми на букву.', 'Harfni bos.') +
    `<div class="legend"><span class="dot v"></span>гласные <span class="dot c"></span>согласные <span class="dot s"></span>знаки <span class="uz">· unlilar · undoshlar · belgilar</span></div>
     <div class="abc">${ALPHABET.map((a, i) =>
      `<a class="abc-cell ${a.t} ${progress.letters.includes(a.l) ? 'seen' : ''}" href="#/letter/${i}">${a.l}${a.l.toLowerCase()}</a>`).join('')}</div>`;
}

function pageLetter(i) {
  i = Math.max(0, Math.min(ALPHABET.length - 1, +i || 0));
  const a = ALPHABET[i];
  if (!progress.letters.includes(a.l)) { progress.letters.push(a.l); addStars(1); }
  const low = a.l.toLowerCase();
  const word = a.w.split('').map(ch => ch === low ? `<mark>${ch}</mark>` : ch).join('');
  const type = { v: 'Гласная буква', c: 'Согласная буква', s: 'Не обозначает звука' }[a.t];
  const typeUz = { v: 'Unli harf', c: 'Undosh harf', s: 'Tovushni bildirmaydi' }[a.t];
  app.innerHTML = header('Буква ' + a.l, '#/alphabet', 'Harf') + `
    <div class="letter-card ${a.t}">
      <button class="letter-big" id="say-letter">${a.l}<small>${low}</small></button>
      <p class="type">${type} <span class="uz">· ${typeUz}</span></p>
      <button class="word-card" id="say-word"><span class="emoji">${a.e}</span><span class="w">${word}</span><span class="spk">🔊</span></button>
    </div>
    <div class="row nav">
      ${i > 0 ? `<a class="btn btn-light" href="#/letter/${i - 1}">← ${ALPHABET[i - 1].l}</a>` : '<span></span>'}
      ${i < ALPHABET.length - 1 ? `<a class="btn" href="#/letter/${i + 1}">${ALPHABET[i + 1].l} →</a>` : '<a class="btn" href="#/alphabet">Готово ✓</a>'}
    </div>`;
  document.getElementById('say-letter').onclick = () => speak(a.say || low, 0.7);
  document.getElementById('say-word').onclick = () => speak(a.w);
}

function pageSyllables() {
  const canPair = (c, v) => !(v === 'Ы' && 'КГХЖШЧЩ'.includes(c));
  app.innerHTML = header('Слоги', '#/', "Bo'g'inlar") +
    hint('Нажми на слог и послушай.', "Bo'g'inni bos va tingla.") +
    `<div class="syll-table">${SYLL_CONS.map(c => `<div class="syll-row">${SYLL_VOWELS.filter(v => canPair(c, v)).map(v =>
      `<button class="syll" data-s="${(c + v).toLowerCase()}"><span class="c">${c}</span><span class="v">${v}</span></button>`).join('')}</div>`).join('')}</div>
    <h2 class="sub">Читаем слова по слогам <span class="uz">Bo'g'inlab o'qiymiz</span></h2>
    ${hint('Нажми на каждый слог, потом на картинку.', "Har bir bo'g'inni, keyin rasmni bos.")}
    <div class="syll-words">${SYLL_WORDS.map(w => `
      <div class="sw">${w.s.map(s => `<button class="syll small" data-s="${s}">${s.toUpperCase()}</button>`).join('<span class="dash">-</span>')}
      <button class="sw-pic" data-s="${w.s.join('')}">${w.e}</button></div>`).join('')}</div>
    <div class="row"><a class="btn" href="#/sylls">🧱 Игра «Слово из слогов»</a></div>
    ${typeof syllExtra === 'function' ? syllExtra() : ''}`;
  app.querySelectorAll('[data-s]').forEach(b => b.onclick = () => speak(b.dataset.s, 0.7));
}

function pageWords() {
  app.innerHTML = header('Слова', '#/', "So'zlar") +
    hint('Выбери тему.', 'Mavzuni tanla.') +
    `<div class="w-tools">
      <a class="wt" href="#/riddles"><span>🕵️</span><b>Угадай слово</b><small>So'zni top</small></a>
      <a class="wt" href="#/pairs/ant"><span>↔️</span><b>Слова-наоборот</b><small>Antonimlar</small></a>
      <a class="wt" href="#/pairs/syn"><span>🤝</span><b>Похожие слова</b><small>Sinonimlar</small></a>
      <a class="wt" href="#/wordmap"><span>🗺️</span><b>Карта слов</b><small>So'zlar xaritasi</small></a>
      <a class="wt" href="#/mywords"><span>✅</span><b>Мои слова</b><small>Mening so'zlarim</small></a>
    </div>
    <div class="tiles">${THEMES.map((t, i) =>
      `<a class="tile t-${['red', 'orange', 'green', 'blue', 'purple', 'teal'][i % 6]}" href="#/theme/${t.id}"><span class="ti">${t.e}</span><b>${t.name}</b><small>${t.uz}</small></a>`).join('')}</div>`;
}

function pageTheme(id) {
  const t = THEMES.find(x => x.id === id) || THEMES[0];
  app.innerHTML = header(t.name, '#/words', t.uz) +
    hint('Нажми на картинку, послушай слово и пример.', "Rasmni bos, so'z va misolni tingla.") +
    `<div class="ex-bar" id="ex" hidden></div>
    <div class="cards">${t.words.map(w =>
      `<button class="card" data-w="${w.w}"><span class="emoji">${w.e}</span><b>${w.w}</b><small>${w.uz}</small></button>`).join('')}</div>
    <div class="row"><a class="btn btn-light" href="#/wordmap/${t.id}">🗺️ Карта слов</a><a class="btn btn-light" href="#/mywords">✅ Мои слова</a></div>`;
  const ex = document.getElementById('ex');
  app.querySelectorAll('.card').forEach(b => b.onclick = () => { const it = t.words.find(x => x.w === b.dataset.w); if (typeof showExample === 'function') showExample(ex, it); else speak(b.dataset.w); reviewSeen(b.dataset.w); b.classList.add('pop'); later(() => b.classList.remove('pop'), 300); });
}

function pageGames() {
  app.innerHTML = header('Игры', '#/', "O'yinlar") + `
    <div class="tiles">
      <a class="tile t-blue" href="#/game/pictures"><span class="ti">🖼️</span><b>Найди картинку</b><small>Rasmni top</small></a>
      <a class="tile t-orange" href="#/game/build"><span class="ti">🔠</span><b>Собери слово</b><small>So'zni yig'</small></a>
      <a class="tile t-green" href="#/game/fillword"><span class="ti">🔎</span><b>Филворд</b><small>So'z qidir</small></a>
      <a class="tile t-purple" href="#/game/memory"><span class="ti">🃏</span><b>Найди пару</b><small>Juftini top</small></a>
      <a class="tile t-red" href="#/game/crossword"><span class="ti">✏️</span><b>Кроссворд</b><small>Krossvord</small></a>
      <a class="tile t-teal" href="#/game/puzzle"><span class="ti">🧩</span><b>Пазл</b><small>Boshqotirma</small></a>
      <a class="tile t-orange" href="#/color"><span class="ti">🎨</span><b>Раскраски</b><small>Bo'yash</small></a>
      <a class="tile t-green" href="#/riddles"><span class="ti">🕵️</span><b>Угадай слово</b><small>So'zni top</small></a>
      <a class="tile t-blue" href="#/vowels"><span class="ti">🔴</span><b>Гласная или согласная</b><small>Unli yoki undosh</small></a>
      <a class="tile t-purple" href="#/sylls"><span class="ti">🧱</span><b>Слово из слогов</b><small>Bo'g'inlardan so'z</small></a>
    </div>`;
}

function pageProgress() {
  const games = progress.games;
  const gname = { pictures: 'Найди картинку', build: 'Собери слово', fillword: 'Филворд', memory: 'Найди пару', crossword: 'Кроссворд', puzzle: 'Пазл', vowels: 'Гласная или согласная', sylls: 'Слово из слогов' };
  app.innerHTML = header('Мои успехи', '#/', 'Natijalarim') + `
    <div class="panel">
      <label for="name">Как тебя зовут? <span class="uz">Isming nima?</span></label>
      <input id="name" maxlength="20" placeholder="Имя">
      ${classFields()}
    </div>
    <div class="stats">
      <div class="stat"><span>⭐</span><b>${progress.stars}</b><small>звёзд</small></div>
      <div class="stat"><span>🔤</span><b>${progress.letters.length} / ${ALPHABET.length}</b><small>букв изучено</small></div>
      <div class="stat"><span>📚</span><b>${reviewStats().total}</b><small>слов начато</small></div>
      <div class="stat"><span>🏅</span><b>${reviewStats().learned}</b><small>слов выучено</small></div>
    </div>
    ${motivationPanel()}
    ${historyPanel()}
    <h2 class="sub">Игры</h2>
    <div class="panel list">${Object.keys(gname).map(k =>
      `<div class="li"><span>${gname[k]}</span><b>${games[k] || 0} раз</b></div>`).join('')}</div>
    <a class="lessons-banner diag-banner" href="#/diag"><span>🧭</span><div><b>Входной тест</b><small>${progress.diag ? 'Результат: ' + Math.round(progress.diag.total * 100) + '%' : 'С чего начать?'} · Kirish testi</small></div><i>→</i></a>
    <a class="lessons-banner rep-banner" href="#/report"><span>📝</span><div><b>Отчёт для учителя</b><small>O'qituvchi uchun hisobot</small></div><i>→</i></a>
    ${offlinePanel()}
    <p class="note">Результаты хранятся только на этом устройстве.<br><span class="uz">Natijalar faqat shu qurilmada saqlanadi.</span></p>
    <button class="btn btn-light" id="reset">Начать заново</button>`;
  offlineBind();
  bindCharts(app);
  motivationBind();
  const inp = document.getElementById('name');
  inp.value = progress.name;
  inp.oninput = () => { progress.name = inp.value.trim(); saveProgress(); };
  bindClassFields();
  document.getElementById('reset').onclick = () => {
    if (confirm('Удалить все звёзды и результаты?')) { progress = { name: '', stars: 0, letters: [], games: {}, done: {}, words: {} }; saveProgress(); pageProgress(); }
  };
}
function gamePlayed(k, pct = 1, info) { progress.games[k] = (progress.games[k] || 0) + 1; saveProgress(); if (typeof recordResult === 'function') recordResult('game:' + k, pct, info); }

// ---------- Авторы озвучки ----------
function pageCredits() {
  const list = (typeof AUDIO_CREDITS !== 'undefined') ? AUDIO_CREDITS : [];
  app.innerHTML = header('Авторы озвучки', '#/') + `
    <div class="panel">
      <p>Часть слов озвучена живыми голосами из <a class="link" href="https://commons.wikimedia.org" target="_blank" rel="noopener">Wikimedia Commons</a>.
      Спасибо авторам записей! Буквы, слоги и остальные слова озвучены синтезатором речи Silero.</p>
      <p>Письменные буквы в «Пропиши букву» — шрифт Marck Script (Denis Masharov, Marck Fogel), лицензия SIL Open Font License.</p>
    </div>
    <div class="panel list">${list.map(c =>
      `<div class="li"><span>${c.w}</span><a class="link" href="${c.page}" target="_blank" rel="noopener">${c.author || 'автор'} · ${c.license}</a></div>`).join('')}</div>`;
}

// ---------- Игра 1: Найди картинку ----------
function gamePictures() {
  const ROUNDS = 8;
  const targets = pick(ALL_WORDS, ROUNDS);
  let r = 0, correct = 0, missed = false;
  function round() {
    if (r >= ROUNDS) { gamePlayed('pictures', correct / ROUNDS); app.innerHTML = header('Найди картинку', '#/games') + finishScreen(correct >= 7 ? 3 : correct >= 5 ? 2 : 1, '#/game/pictures', `Правильно: ${correct} из ${ROUNDS}`); return; }
    const t = targets[r]; missed = false;
    const opts = shuffle([t, ...pick(ALL_WORDS.filter(w => w.e !== t.e), 3)]);
    app.innerHTML = header('Найди картинку', '#/games', 'Rasmni top') + `
      <div class="progress-bar"><i style="width:${r / ROUNDS * 100}%"></i></div>
      <div class="question"><button class="spk-big" id="again">🔊</button><span class="qword">${t.w}</span></div>
      <div class="options">${opts.map(o => `<button class="opt" data-e="${o.e}">${o.e}</button>`).join('')}</div>
      <p class="feedback" id="fb"></p>`;
    speak(t.w);
    document.getElementById('again').onclick = () => speak(t.w);
    app.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const fb = document.getElementById('fb');
      if (b.dataset.e === t.e) {
        b.classList.add('ok'); if (!missed) correct++; reviewMark(t.w, !missed);
        fb.textContent = praise(); fb.className = 'feedback good';
        app.querySelectorAll('.opt').forEach(x => x.disabled = true);
        r++; later(round, 900);
      } else {
        missed = true; b.classList.add('bad'); b.disabled = true;
        fb.textContent = 'Попробуй ещё раз'; fb.className = 'feedback';
      }
    });
  }
  round();
}

// ---------- Игра 2: Собери слово ----------
function gameBuild() {
  const ROUNDS = 6;
  const targets = pick(ALL_WORDS.filter(w => w.w.length >= 3 && w.w.length <= 6 && !w.w.includes(' ')), ROUNDS);
  let r = 0, correct = 0;
  function round() {
    if (r >= ROUNDS) { gamePlayed('build', correct / ROUNDS); app.innerHTML = header('Собери слово', '#/games') + finishScreen(correct >= 5 ? 3 : correct >= 3 ? 2 : 1, '#/game/build', `Собрано слов: ${correct} из ${ROUNDS}`); return; }
    const t = targets[r];
    const letters = t.w.split('');
    let tiles = shuffle(letters.map((ch, i) => ({ ch, id: i })));
    if (letters.length > 1 && tiles.map(x => x.ch).join('') === t.w) tiles = tiles.reverse();
    const slots = Array(letters.length).fill(null);
    let mistakes = 0;
    function draw() {
      app.innerHTML = header('Собери слово', '#/games', "So'zni yig'") + `
        <div class="progress-bar"><i style="width:${r / ROUNDS * 100}%"></i></div>
        <div class="build-pic"><span>${t.e}</span><button class="spk-big" id="again">🔊</button></div>
        <div class="slots">${slots.map((s, i) => `<button class="slot ${s ? 'filled' : ''}" data-i="${i}">${s ? s.ch : ''}</button>`).join('')}</div>
        <div class="letters">${tiles.map(x => `<button class="ltile" data-id="${x.id}" ${slots.some(s => s && s.id === x.id) ? 'disabled' : ''}>${x.ch}</button>`).join('')}</div>
        <p class="feedback" id="fb"></p>
        ${mistakes >= 2 ? `<button class="btn btn-light" id="show">Подсказка: ${t.w}</button>` : ''}`;
      document.getElementById('again').onclick = () => speak(t.w);
      app.querySelectorAll('.ltile').forEach(b => b.onclick = () => {
        const tile = tiles.find(x => x.id === +b.dataset.id);
        const free = slots.indexOf(null); if (free < 0) return;
        slots[free] = tile; draw(); check();
      });
      app.querySelectorAll('.slot').forEach(b => b.onclick = () => { slots[+b.dataset.i] = null; draw(); });
    }
    function check() {
      if (slots.includes(null)) return;
      const fb = document.getElementById('fb');
      if (slots.map(s => s.ch).join('') === t.w) {
        if (mistakes === 0) correct++; reviewMark(t.w, mistakes === 0);
        app.querySelectorAll('.slot').forEach(s => s.classList.add('ok'));
        fb.textContent = praise(); fb.className = 'feedback good';
        speak(t.w); r++; later(round, 1300);
      } else {
        mistakes++;
        app.querySelectorAll('.slot').forEach(s => s.classList.add('bad'));
        fb.textContent = 'Не так. Попробуй ещё!'; fb.className = 'feedback';
        later(() => { slots.fill(null); draw(); }, 900);
      }
    }
    draw(); speak(t.w);
  }
  round();
}

// ---------- Игра 3: Филворд ----------
function gameFillword() {
  const SIZE = 7;
  const ABC = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЫЭЮЯ';
  let grid, placed;
  for (let tries = 0; tries < 50; tries++) {
    grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(''));
    placed = [];
    const words = pick(ALL_WORDS.filter(w => w.w.length >= 3 && w.w.length <= SIZE && !/[ ёъ]/.test(w.w)), 12);
    for (const w of words) {
      if (placed.length >= 5) break;
      const W = w.w.toUpperCase();
      for (let a = 0; a < 60; a++) {
        const horiz = Math.random() < 0.5;
        const r0 = Math.floor(Math.random() * (horiz ? SIZE : SIZE - W.length + 1));
        const c0 = Math.floor(Math.random() * (horiz ? SIZE - W.length + 1 : SIZE));
        const cells = [...W].map((ch, k) => [horiz ? r0 : r0 + k, horiz ? c0 + k : c0, ch]);
        if (cells.every(([r, c, ch]) => grid[r][c] === '' || grid[r][c] === ch)) {
          cells.forEach(([r, c, ch]) => grid[r][c] = ch);
          placed.push({ ...w, W, cells: cells.map(([r, c]) => r * SIZE + c), found: false });
          break;
        }
      }
    }
    if (placed.length >= 5) break;
  }
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (!grid[r][c]) grid[r][c] = ABC[Math.floor(Math.random() * ABC.length)];
  const colors = ['#ff8a80', '#ffd180', '#b9f6ca', '#80d8ff', '#ea80fc'];
  let start = null;

  app.innerHTML = header('Филворд', '#/games', "So'z qidir") +
    hint('Найди слова. Нажми на первую и последнюю букву слова.', "So'zlarni top. So'zning birinchi va oxirgi harfini bos.") + `
    <div class="fw-list">${placed.map((p, i) => `<span class="fw-word" id="fw${i}">${p.e} ${p.w}</span>`).join('')}</div>
    <div class="fw-grid" style="grid-template-columns:repeat(${SIZE},1fr)">${grid.flat().map((ch, i) => `<button class="fw-cell" data-i="${i}">${ch}</button>`).join('')}</div>
    <p class="feedback" id="fb"></p>`;
  const cellsEls = [...app.querySelectorAll('.fw-cell')];
  cellsEls.forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    if (start === null) { start = i; b.classList.add('sel'); return; }
    const a = start; start = null;
    cellsEls[a].classList.remove('sel');
    const [r1, c1, r2, c2] = [Math.floor(a / SIZE), a % SIZE, Math.floor(i / SIZE), i % SIZE];
    let line = [];
    if (r1 === r2) { const s = Math.min(c1, c2), e = Math.max(c1, c2); for (let c = s; c <= e; c++) line.push(r1 * SIZE + c); }
    else if (c1 === c2) { const s = Math.min(r1, r2), e = Math.max(r1, r2); for (let r = s; r <= e; r++) line.push(r * SIZE + c1); }
    const fb = document.getElementById('fb');
    const hit = placed.find(p => !p.found && p.cells.length === line.length && p.cells.every(x => line.includes(x)));
    if (hit) {
      hit.found = true;
      const idx = placed.indexOf(hit);
      hit.cells.forEach(x => { cellsEls[x].style.background = colors[idx % colors.length]; cellsEls[x].classList.add('found'); });
      document.getElementById('fw' + idx).classList.add('done');
      speak(hit.w); fb.textContent = praise(); fb.className = 'feedback good';
      if (placed.every(p => p.found)) { gamePlayed('fillword'); later(() => { app.innerHTML = header('Филворд', '#/games') + finishScreen(3, '#/game/fillword', 'Все слова найдены!'); }, 1200); }
    } else {
      fb.textContent = 'Такого слова нет. Ищи ещё!'; fb.className = 'feedback';
    }
  });
}

// ---------- Игра 4: Найди пару ----------
function gameMemory() {
  const PAIRS = 6;
  const words = pick(ALL_WORDS, PAIRS);
  const cards = shuffle(words.flatMap((w, i) => [{ k: i, face: w.e, type: 'pic', w: w.w }, { k: i, face: w.w, type: 'word', w: w.w }]));
  let open = [], matched = 0, moves = 0, lock = false;
  app.innerHTML = header('Найди пару', '#/games', 'Juftini top') +
    hint('Найди картинку и её слово.', "Rasm va uning so'zini top.") + `
    <div class="mem">${cards.map((c, i) => `<button class="mcard" data-i="${i}"><span class="back">?</span><span class="front ${c.type}">${c.face}</span></button>`).join('')}</div>
    <p class="feedback" id="fb"></p>`;
  const els = [...app.querySelectorAll('.mcard')];
  els.forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    if (lock || b.classList.contains('open') || b.classList.contains('done')) return;
    b.classList.add('open'); speak(cards[i].w); open.push(i);
    if (open.length < 2) return;
    moves++;
    const [x, y] = open; open = [];
    if (cards[x].k === cards[y].k && x !== y) {
      els[x].classList.add('done'); els[y].classList.add('done'); matched++;
      document.getElementById('fb').textContent = praise(); document.getElementById('fb').className = 'feedback good';
      if (matched === PAIRS) { gamePlayed('memory', Math.min(1, PAIRS / Math.max(PAIRS, moves - 3))); later(() => { app.innerHTML = header('Найди пару', '#/games') + finishScreen(moves <= 9 ? 3 : moves <= 13 ? 2 : 1, '#/game/memory', `Ходов: ${moves}`); }, 1000); }
    } else {
      lock = true;
      later(() => { els[x].classList.remove('open'); els[y].classList.remove('open'); lock = false; }, 1000);
    }
  });
}

// ---------- Маршрутизация ----------
// История переходов внутри сайта: кнопка «←» возвращает туда, откуда пришёл, и на то же место страницы.
// Шаги одного урока (#/lesson/3-3~2) считаются одной страницей.
let navStack = [], curHash = null, backNav = false;
const scrollMem = {};
const navKey = h => h.split('~')[0];
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a.back');
  if (!a || navStack.length < 2) return;
  e.preventDefault();
  backNav = true;
  location.hash = navStack[navStack.length - 2];
});
function trackNav() {
  const h = location.hash || '#/', k = navKey(h);
  if (curHash) scrollMem[navKey(curHash)] = window.scrollY;
  let isBack = backNav; backNav = false;
  if (!isBack && navStack.length >= 2 && navKey(navStack[navStack.length - 2]) === k) isBack = true;   // кнопка «назад» телефона
  if (k === '#/' || k === '#') { navStack = [h]; }
  else if (isBack) {
    while (navStack.length && navKey(navStack[navStack.length - 1]) !== k) navStack.pop();
    if (navStack.length) navStack[navStack.length - 1] = h; else navStack.push(h);
  } else if (navStack.length && navKey(navStack[navStack.length - 1]) === k) navStack[navStack.length - 1] = h;
  else { navStack.push(h); if (navStack.length > 60) navStack.shift(); }
  curHash = h;
  return isBack ? (scrollMem[k] || 0) : 0;
}
function route() {
  pageGen++;
  stopAudio();
  const scrollTo = trackNav();
  const parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
  const [p, arg] = parts;
  const routes = {
    '': pageHome, alphabet: pageAlphabet, letter: () => pageLetter(arg), syllables: pageSyllables,
    words: pageWords, credits: pageCredits, theme: () => pageTheme(arg), games: pageGames, progress: pageProgress,
    game: () => ({ pictures: gamePictures, build: gameBuild, fillword: gameFillword, memory: gameMemory, crossword: gameCrossword, puzzle: gamePuzzle }[arg] || pageGames)(),
  };
  if (!routes[p] && typeof EXTRA_ROUTES !== 'undefined' && EXTRA_ROUTES[p]) EXTRA_ROUTES[p](arg);
  else (routes[p] || pageHome)();
  window.scrollTo(0, scrollTo);
  updateStars();
}
window.addEventListener('hashchange', route);
route();

if (!('speechSynthesis' in window)) {
  document.getElementById('no-voice').hidden = false;
}
