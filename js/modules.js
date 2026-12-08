// ===== Di.Play — уроки, чтение, аудиокниги, аудирование =====
// Функции header, hint, speak, stopAudio, finishScreen и др. объявлены в app.js

// ---------- Воспроизведение с ожиданием конца ----------
let seqId = 0;
function playText(text, rate = 1) {
  return new Promise(res => {
    const key = text.toLowerCase();
    const file = (typeof AUDIO_FILES !== 'undefined') && AUDIO_FILES[key];
    stopAudio();
    if (file) {
      const a = new Audio(encodeURI(file));
      player = a;
      a.playbackRate = rate;
      a.onended = () => res(true);
      a.onerror = () => res(false);
      a.onpause = () => { if (!a.ended) res(false); };
      a.play().catch(() => res(false));
    } else if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(key);
      u.lang = 'ru-RU'; u.rate = 0.8 * rate; if (ruVoice) u.voice = ruVoice;
      u.onend = () => res(true); u.onerror = () => res(false);
      speechSynthesis.speak(u);
    } else res(false);
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
function markDone(key) { progress.done = progress.done || {}; progress.done[key] = true; saveProgress(); }
const isDone = key => !!(progress.done && progress.done[key]);
const findBy = (list, id) => list.find(x => x.id === id) || list[0];

// ---------- Ссылки из программы ----------
const GAME_NAMES = { pictures: 'Найди картинку', build: 'Собери слово', fillword: 'Филворд', memory: 'Найди пару' };
function linkInfo(l) {
  const [type, id] = l.split(':');
  if (type === 'theme') { const t = THEMES.find(x => x.id === id); return t && { href: '#/theme/' + id, label: t.e + ' ' + t.name }; }
  if (type === 'read') { const t = CONTENT.reading.find(x => x.id === id); return t && { href: '#/read/' + id, label: '📖 ' + t.title }; }
  if (type === 'book') { const t = CONTENT.books.find(x => x.id === id); return t && { href: '#/book/' + id, label: '🎧 ' + t.title }; }
  if (type === 'dialog') { const t = CONTENT.dialogs.find(x => x.id === id); return t && { href: '#/dialog/' + id, label: '💬 ' + t.title }; }
  if (type === 'listen') return { href: '#/listen/' + id, label: id === 'instr' ? '👂 Слушай и выполняй' : '👂 Слушай предложения' };
  if (type === 'gram') { const t = CONTENT.grammar.find(x => x.id === id); return t && { href: '#/gram/' + id, label: '✍️ ' + t.title }; }
  if (type === 'game') return { href: '#/game/' + id, label: '🎮 ' + GAME_NAMES[id] };
  return null;
}

// ---------- Уроки по программе ----------
function pageLessons() {
  app.innerHTML = header('Уроки', '#/', 'Darslar') +
    hint('Уроки идут по школьной программе 2 класса. Выбери тему.', "Darslar 2-sinf dasturi bo'yicha. Mavzuni tanla.") +
    CURRICULUM.quarters.map(q => `
      <h2 class="sub">${q.n}-я четверть <span class="uz">· ${q.n}-chorak · ${q.hours} soat</span></h2>
      <div class="lessons">${q.topics.map((t, ti) => {
        const links = t.links.map(linkInfo).filter(Boolean);
        return `<div class="lesson ${links.length ? '' : 'soon'}">
          <a class="lesson-head lesson-open" href="#/lesson/${q.n}-${ti}"><span class="le">${t.e}</span><div><small>Урок ${t.lessons}</small><b>${t.title}</b></div>${isDone('lesson:' + q.n + '-' + ti) ? '<i class="done-badge">✓</i>' : '<i class="ls-go">Открыть →</i>'}</a>
          ${links.length ? `<div class="chips">${links.map(l => `<a class="chip" href="${l.href}">${l.label}</a>`).join('')}</div>`
            : '<p class="soon-note">Скоро <span class="uz">· Tez orada</span></p>'}
        </div>`;
      }).join('')}</div>`).join('');
}

// ---------- Списки ----------
function listPage(title, uz, back, items, prefix, hintRu, hintUz) {
  app.innerHTML = header(title, back, uz) + hint(hintRu, hintUz) +
    `<div class="tiles">${items.map((x, i) =>
      `<a class="tile t-${['blue', 'orange', 'green', 'purple', 'red', 'teal'][i % 6]}" href="#/${prefix}/${x.id}">
        <span class="ti">${x.e}</span><b>${x.title}</b><small>${x.uz}</small>${isDone(prefix + ':' + x.id) ? '<i class="done-badge">✓</i>' : ''}</a>`).join('')}</div>`;
}
const pageReading = () => listPage('Чтение', "O'qish", '#/', CONTENT.reading, 'read', 'Выбери текст и прочитай его.', "Matnni tanla va o'qi.");
const pageBooks = () => listPage('Аудиокниги', 'Audiokitoblar', '#/', CONTENT.books, 'book', 'Выбери сказку и послушай.', 'Ertakni tanla va tingla.');

// ---------- Текст / аудиокнига ----------
function storyPage(item, kind) {
  const isBook = kind === 'book';
  let rate = 1, playing = false, cur = -1;
  const myGen = pageGen;
  app.innerHTML = header(item.title, isBook ? '#/books' : '#/reading', item.uz) +
    (isBook ? `<div class="cover">${item.e}</div>` : hint('Прочитай текст сам. Если трудно — нажми на предложение.', "Matnni o'zing o'qi. Qiyin bo'lsa — gapni bos."))
    + `<div class="player">
        <button class="pbtn" id="play">▶️</button>
        <button class="pbtn small" id="restart" title="С начала">⏮</button>
        <div class="speeds">${[0.75, 1, 1.25].map(r => `<button class="speed ${r === 1 ? 'on' : ''}" data-r="${r}">${r}×</button>`).join('')}</div>
      </div>
      <div class="story ${isBook ? 'book' : 'read'}">${item.lines.map((l, i) => `<button class="sent" data-i="${i}">${l}</button>`).join(' ')}</div>
      <div class="row"><button class="btn" id="quiz">Ответить на вопросы ❓</button>${isBook && CONTENT.extra && CONTENT.extra.retell[item.id] ? `<a class="btn btn-light" href="#/retell/${item.id}">🗣️ Перескажи</a>` : ''}</div>`;
  const sents = [...app.querySelectorAll('.sent')];
  const playBtn = document.getElementById('play');
  const mark = i => sents.forEach((s, k) => s.classList.toggle('active', k === i));
  async function playFrom(i) {
    const id = ++seqId; playing = true; playBtn.textContent = '⏸';
    for (let k = i; k < item.lines.length; k++) {
      if (id !== seqId || myGen !== pageGen) return;
      cur = k; mark(k);
      const ok = await playText(item.lines[k], rate);
      if (id !== seqId || myGen !== pageGen) return;
      if (!ok) break;
      await wait(350);
    }
    if (id === seqId) { playing = false; playBtn.textContent = '▶️'; mark(-1); cur = -1; }
  }
  function pause() { seqId++; stopAudio(); playing = false; playBtn.textContent = '▶️'; }
  playBtn.onclick = () => playing ? pause() : playFrom(cur >= 0 ? cur : 0);
  document.getElementById('restart').onclick = () => { pause(); playFrom(0); };
  app.querySelectorAll('.speed').forEach(b => b.onclick = () => {
    rate = +b.dataset.r; if (player) player.playbackRate = rate;
    app.querySelectorAll('.speed').forEach(x => x.classList.toggle('on', x === b));
  });
  sents.forEach(s => s.onclick = () => {
    const i = +s.dataset.i;
    if (isBook) { pause(); playFrom(i); }
    else { pause(); mark(i); cur = i; playText(item.lines[i], rate).then(() => { if (myGen === pageGen && !playing) mark(-1); }); }
  });
  document.getElementById('quiz').onclick = () => { pause(); runQuiz({
    title: item.title, uz: item.uz, back: isBook ? '#/book/' + item.id : '#/read/' + item.id,
    again: isBook ? '#/book/' + item.id : '#/read/' + item.id, key: kind + ':' + item.id,
    questions: item.questions, home: isBook ? ['#/books', 'К сказкам'] : ['#/reading', 'К текстам'],
  }); };
  if (isBook) later(() => playFrom(0), 400);
}

// ---------- Грамматика ----------
function pageGrammar() {
  app.innerHTML = header('Грамматика', '#/', 'Grammatika') +
    hint('Выбери тему и выполни задания.', 'Mavzuni tanla va topshiriqlarni bajar.') +
    `<div class="lessons">${CONTENT.grammar.map(g =>
      `<a class="lesson gram-card" href="#/gram/${g.id}"><div class="lesson-head"><span class="le">${g.e}</span><div><b>${g.title}</b><small>${g.uz}</small></div>${isDone('gram:' + g.id) ? '<i class="done-badge">✓</i>' : ''}</div></a>`).join('')}</div>`;
}
function pageGram(id) {
  const g = findBy(CONTENT.grammar, id);
  runQuiz({ title: g.title, uz: g.uz, back: '#/grammar', again: '#/gram/' + g.id, key: 'gram:' + g.id,
    questions: shuffle(g.items), home: ['#/grammar', 'К грамматике'], rule: [g.rule, g.ruleUz] });
}

// ---------- Аудирование ----------
function pageListen() {
  app.innerHTML = header('Слушаем', '#/', 'Tinglaymiz') +
    hint('Слушай внимательно и отвечай.', 'Diqqat bilan tingla va javob ber.') + `
    <div class="tiles">
      <a class="tile t-blue" href="#/listen/words"><span class="ti">🔊</span><b>Слова</b><small>So'zlar</small></a>
      <a class="tile t-orange" href="#/listen/instr"><span class="ti">👆</span><b>Слушай и выполняй</b><small>Tingla va bajar</small></a>
      <a class="tile t-green" href="#/listen/sent"><span class="ti">🗣️</span><b>Предложения</b><small>Gaplar</small></a>
    </div>
    <h2 class="sub">Диалоги <span class="uz">· Dialoglar</span></h2>
    <div class="tiles">${CONTENT.dialogs.map((d, i) =>
      `<a class="tile t-${['purple', 'teal', 'red'][i % 3]}" href="#/dialog/${d.id}"><span class="ti">${d.e}</span><b>${d.title}</b><small>${d.uz}</small>${isDone('dialog:' + d.id) ? '<i class="done-badge">✓</i>' : ''}</a>`).join('')}</div>`;
}
function listenTask(kind) {
  const home = ['#/listen', 'К аудированию'];
  if (kind === 'words') {
    const qs = pick(ALL_WORDS, 8).map(w => ({ t: 'pic', s: w.w, a: [w.e, ...pick(ALL_WORDS.filter(x => x.e !== w.e), 3).map(x => x.e)], c: 0 }));
    return runQuiz({ title: 'Слушай слова', uz: "So'zlarni tingla", back: '#/listen', again: '#/listen/words', key: 'listen:words', questions: qs, home });
  }
  if (kind === 'instr') return runQuiz({ title: 'Слушай и выполняй', uz: 'Tingla va bajar', back: '#/listen', again: '#/listen/instr', key: 'listen:instr', questions: shuffle(CONTENT.instructions), home });
  return runQuiz({ title: 'Слушай предложения', uz: 'Gaplarni tingla', back: '#/listen', again: '#/listen/sent', key: 'listen:sent', questions: shuffle(CONTENT.sentences), home });
}
function pageDialog(id) {
  const d = findBy(CONTENT.dialogs, id);
  const myGen = pageGen;
  let showText = false;
  app.innerHTML = header(d.title, '#/listen', d.uz) +
    hint('Послушай диалог. Потом ответь на вопросы.', "Dialogni tingla. Keyin savollarga javob ber.") + `
    <div class="player"><button class="pbtn" id="play">▶️</button><button class="btn btn-light" id="toggle">Показать текст</button></div>
    <div class="chat hidden-text">${d.lines.map((l, i) =>
      `<div class="bubble ${l.v}" data-i="${i}"><span class="ava">${l.v === 'm' ? '👦' : '👧'}</span><button class="btext">${l.t}</button></div>`).join('')}</div>
    <div class="row"><button class="btn" id="quiz">Ответить на вопросы ❓</button></div>`;
  const bubbles = [...app.querySelectorAll('.bubble')];
  const playBtn = document.getElementById('play');
  async function playAll() {
    const id = ++seqId; playBtn.textContent = '⏸';
    for (let k = 0; k < d.lines.length; k++) {
      if (id !== seqId || myGen !== pageGen) return;
      bubbles.forEach((b, j) => b.classList.toggle('active', j === k));
      const ok = await playText(d.lines[k].t);
      if (id !== seqId || !ok) break;
      await wait(400);
    }
    if (id === seqId) { playBtn.textContent = '▶️'; bubbles.forEach(b => b.classList.remove('active')); }
  }
  playBtn.onclick = () => { if (playBtn.textContent === '⏸') { seqId++; stopAudio(); playBtn.textContent = '▶️'; } else playAll(); };
  document.getElementById('toggle').onclick = e => {
    showText = !showText; app.querySelector('.chat').classList.toggle('hidden-text', !showText);
    e.target.textContent = showText ? 'Скрыть текст' : 'Показать текст';
  };
  app.querySelectorAll('.btext').forEach((b, i) => b.onclick = () => { seqId++; playText(d.lines[i].t); });
  document.getElementById('quiz').onclick = () => { seqId++; stopAudio(); runQuiz({
    title: d.title, uz: d.uz, back: '#/dialog/' + d.id, again: '#/dialog/' + d.id, key: 'dialog:' + d.id,
    questions: d.questions, home: ['#/listen', 'К аудированию'], replay: d.lines.map(l => l.t),
  }); };
  later(playAll, 400);
}

// ---------- Вопросы (общий движок) ----------
function runQuiz(o) {
  const qs = o.questions;
  let n = 0, correct = 0;
  const res = [];   // верно ли с первой попытки — по каждому вопросу
  const myGen = pageGen;
  const say = async (...texts) => { const id = ++seqId; for (const t of texts) { if (id !== seqId || myGen !== pageGen) return; if (!(await playText(t))) return; await wait(250); } };
  function next() {
    if (n >= qs.length) {
      if (o.onDone) { o.onDone(res); return; }
      if (!o.noSave) { markDone(o.key); recordResult(o.key, correct / qs.length, { ok: correct, total: qs.length }); }
      const r = correct / qs.length, stars = r >= 0.8 ? 3 : r >= 0.5 ? 2 : 1;
      app.innerHTML = header(o.title, o.back) + finishScreen(stars, o.again, `Правильно: ${correct} из ${qs.length}`, o.home[0], o.home[1]);
      return;
    }
    const q = qs[n];
    let missed = false;
    const done = () => { res.push(!missed); if (!missed) correct++; if (o.onAnswer) o.onAnswer(n, !missed); n++; later(next, o.pause || 1000); };
    const fb = (ok, msg) => { const f = document.getElementById('fb'); f.textContent = msg; f.className = 'feedback' + (ok ? ' good' : ''); };
    const top = header(o.title, o.back, o.uz) + `<div class="progress-bar"><i style="width:${n / qs.length * 100}%"></i></div>` + (o.banner ? o.banner(n) : '') +
      (o.rule ? `<details class="rule"${n === 0 ? ' open' : ''}><summary>💡 Правило · Qoida</summary><p>${o.rule[0]}<br><span class="uz">${o.rule[1]}</span></p></details>` : '');
    const pic = q.e ? `<div class="qpic">${q.e}</div>` : '';
    const listenBtn = q.s ? `<button class="listen-big" id="listen">🔊 <span>Послушай</span></button>` : '';
    const qText = q.q ? (q.mute ? `<p class="qtext">${q.q}</p>` : `<button class="qtext" id="qsay">${q.q} <span>🔊</span></button>`) : '';
    const replay = o.replay ? `<button class="btn btn-light small-btn" id="replay">🔁 Послушать диалог ещё раз</button>` : '';

    if (q.t === 'gap') {
      const opts = shuffle(q.a.map((a, i) => ({ a, ok: i === q.c })));
      const full = q.q.replace('___', q.a[q.c]);
      app.innerHTML = top + `<div class="qbox">${pic}<p class="gap-q ${q.nospace ? 'word' : ''}">${q.q.replace('___', '<span class="blank" id="blank">?</span>')}</p></div>
        <div class="chips-ans">${opts.map((x, i) => `<button class="ans" data-i="${i}">${x.a}</button>`).join('')}</div>
        <p class="feedback" id="fb"></p>`;
      app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        const x = opts[+b.dataset.i];
        if (x.ok) {
          const bl = document.getElementById('blank'); bl.textContent = x.a; bl.classList.add('filled');
          b.classList.add('ok'); app.querySelectorAll('[data-i]').forEach(y => y.disabled = true); fb(true, praise());
          playText(full); res.push(!missed); if (!missed) correct++; if (o.onAnswer) o.onAnswer(n, !missed); n++; later(next, o.pause || 1800);
        } else { missed = true; b.classList.add('bad'); b.disabled = true; fb(false, 'Попробуй ещё раз'); }
      });
      if (o.afterRender) o.afterRender(n);
      return;
    } else if (q.t === 'choice' || q.t === 'pic') {
      const opts = shuffle(q.a.map((a, i) => ({ a, ok: i === q.c })));
      app.innerHTML = top + `<div class="qbox">${pic}${listenBtn}${qText}</div>
        <div class="${q.t === 'pic' ? 'options' : 'answers'}">${opts.map((x, i) => `<button class="${q.t === 'pic' ? 'opt' : 'ans'}" data-i="${i}">${x.a}</button>`).join('')}</div>
        <p class="feedback" id="fb"></p>${replay}`;
      app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        const x = opts[+b.dataset.i];
        if (x.ok) { b.classList.add('ok'); app.querySelectorAll('[data-i]').forEach(y => y.disabled = true); fb(true, praise()); done(); }
        else { missed = true; b.classList.add('bad'); b.disabled = true; fb(false, 'Попробуй ещё раз'); }
      });
    } else if (q.t === 'tf') {
      app.innerHTML = top + `<div class="qbox">${listenBtn}<p class="tf-label">Верно или нет?</p>${qText}</div>
        <div class="answers tf"><button class="ans" data-v="1">✅ Верно</button><button class="ans" data-v="0">❌ Неверно</button></div>
        <p class="feedback" id="fb"></p>${replay}`;
      app.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
        if ((b.dataset.v === '1') === q.c) { b.classList.add('ok'); app.querySelectorAll('[data-v]').forEach(y => y.disabled = true); fb(true, praise()); done(); }
        else { missed = true; b.classList.add('bad'); b.disabled = true; fb(false, 'Подумай ещё'); }
      });
    } else if (q.t === 'order') {
      let items = shuffle(q.items.map((t, i) => ({ t, i })));
      if (items.every((x, k) => x.i === k)) items = items.reverse();
      let chosen = [];
      const draw = () => {
        app.innerHTML = top + `<div class="qbox">${qText}</div>
          <div class="answers">${items.map((x, k) => {
            const pos = chosen.indexOf(k);
            return `<button class="ans order ${pos >= 0 ? 'picked' : ''}" data-k="${k}"><b>${pos >= 0 ? pos + 1 : ''}</b>${x.t}</button>`;
          }).join('')}</div><p class="feedback" id="fb"></p>${replay}`;
        app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
          const k = +b.dataset.k;
          if (chosen.includes(k)) return;
          chosen.push(k); playText(items[k].t); draw(); bindCommon();
          if (chosen.length === items.length) {
            if (chosen.every((k2, pos) => items[k2].i === pos)) { app.querySelectorAll('[data-k]').forEach(y => { y.classList.add('ok'); y.disabled = true; }); fb(true, praise()); done(); }
            else { missed = true; fb(false, 'Не тот порядок. Попробуй ещё!'); app.querySelectorAll('[data-k]').forEach(y => y.classList.add('bad')); later(() => { chosen = []; draw(); bindCommon(); }, 1200); }
          }
        });
      };
      draw();
    }
    function bindCommon() {
      const l = document.getElementById('listen'); if (l) l.onclick = () => say(q.s);
      const s = document.getElementById('qsay'); if (s) s.onclick = () => say(q.q);
      const r = document.getElementById('replay'); if (r) r.onclick = () => say(...o.replay);
      if (o.afterRender) o.afterRender(n);
    }
    bindCommon();
    if (q.mute) { if (q.s) say(q.s); } else if (q.s && q.q) say(q.s, q.q); else if (q.s) say(q.s); else if (q.q) say(q.q);
  }
  next();
}

// ---------- Маршруты этого модуля ----------
const EXTRA_ROUTES = {
  grammar: pageGrammar,
  gram: pageGram,
  lessons: pageLessons,
  reading: pageReading,
  read: id => storyPage(findBy(CONTENT.reading, id), 'read'),
  books: pageBooks,
  book: id => storyPage(findBy(CONTENT.books, id), 'book'),
  listen: id => id ? listenTask(id) : pageListen(),
  dialog: pageDialog,
};
