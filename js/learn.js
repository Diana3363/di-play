// ===== Di.Play — учебные дополнения =====
// Модуль 1: закрытые слоги, «гласная или согласная».  Модуль 2: пересказ аудиокниг.
// Модуль 3: примеры к словам, загадки, антонимы и синонимы, мои слова по темам, карта слов.
// Модуль 4: раскраски с подписями, режим интерактивной доски.  Модуль 8: списывание, составь рассказ.
// Тексты — в CONTENT.extra (content/extra.py).

const EX = (typeof CONTENT !== 'undefined' && CONTENT.extra) || {};
const exampleOf = w => (EX.examples || {})[w] || '';
const sayAll = async (...texts) => { const id = ++seqId, g = pageGen; for (const t of texts) { if (id !== seqId || g !== pageGen) return; if (!(await playText(t))) return; await wait(300); } };

// ---------- Модуль 1: закрытые слоги (добавляется на страницу «Слоги») ----------
function syllExtra() {
  const V = EX.closedVowels || [], C = EX.closedCons || [];
  return `<h2 class="sub">Закрытые слоги <span class="uz">Yopiq bo'g'inlar</span></h2>
    ${hint('Сначала гласная, потом согласная: АМ, ОК, УТ.', "Avval unli, keyin undosh: AM, OK, UT.")}
    <div class="syll-table">${C.map(c => `<div class="syll-row">${V.map(v =>
      `<button class="syll" data-s="${(v + c).toLowerCase()}"><span class="v">${v}</span><span class="c">${c}</span></button>`).join('')}</div>`).join('')}</div>
    <h2 class="sub">Слово из одного слога <span class="uz">Bir bo'g'inli so'zlar</span></h2>
    <div class="cw-list">${(EX.closedWords || []).map(([w, e]) => `<button class="cw" data-s="${w}"><span>${e}</span><b>${w.split('').map(ch => `<i class="${'аоуыиэеёюя'.includes(ch) ? 'v' : 'c'}">${ch}</i>`).join('')}</b></button>`).join('')}</div>
    <a class="lessons-banner" href="#/vowels"><span>🔴🔵</span><div><b>Гласная или согласная?</b><small>Unli yoki undosh? · Mashq</small></div><i>→</i></a>`;
}

// ---------- «Гласная или согласная?» ----------
function gameVowels() {
  const ROUNDS = 12;
  const pool = ALPHABET.filter(a => a.t !== 's');
  const items = pick(pool.filter(a => a.t === 'v'), 5).concat(pick(pool.filter(a => a.t === 'c'), ROUNDS - 5));
  const qs = shuffle(items);
  let n = 0, correct = 0;
  function next() {
    if (n >= ROUNDS) {
      gamePlayed('vowels', correct / ROUNDS);
      app.innerHTML = header('Гласная или согласная?', '#/syllables') + finishScreen(correct >= 11 ? 3 : correct >= 8 ? 2 : 1, '#/vowels', `Правильно: ${correct} из ${ROUNDS}`, '#/syllables', 'К слогам');
      return;
    }
    const a = qs[n]; let missed = false;
    app.innerHTML = header('Гласная или согласная?', '#/syllables', 'Unli yoki undosh?') +
      `<div class="progress-bar"><i style="width:${n / ROUNDS * 100}%"></i></div>
      ${n === 0 ? hint('Гласные поются: а-а-а. Согласные — нет.', "Unlilarni cho'zib aytsa bo'ladi: a-a-a. Undoshlarni — yo'q.") : ''}
      <div class="qbox"><button class="vc-letter" id="say">${a.l}${a.l.toLowerCase()}</button></div>
      <div class="vc-btns"><button class="vc v" data-t="v">Гласная</button><button class="vc c" data-t="c">Согласная</button></div>
      <p class="feedback" id="fb"></p>`;
    const fb = document.getElementById('fb');
    document.getElementById('say').onclick = () => speak(a.say || a.l.toLowerCase(), 0.7);
    app.querySelectorAll('.vc').forEach(b => b.onclick = () => {
      if (b.dataset.t === a.t) {
        if (!missed) correct++;
        b.classList.add('ok'); app.querySelectorAll('.vc').forEach(x => x.disabled = true);
        fb.textContent = praise(); fb.className = 'feedback good';
        n++; later(next, 900);
      } else {
        missed = true; b.classList.add('bad'); b.disabled = true;
        fb.textContent = a.t === 'v' ? 'Её можно петь — это гласная.' : 'Её нельзя петь — это согласная.'; fb.className = 'feedback';
      }
    });
    later(() => speak(a.say || a.l.toLowerCase(), 0.7), 250);
  }
  next();
}

// ---------- Модуль 3: загадки «Угадай слово по описанию» ----------
function gameRiddles() {
  const list = pick(EX.riddles || [], 8);
  const others = ALL_WORDS;
  const questions = list.map(([w, d]) => {
    const it = others.find(x => x.w === w);
    const wrong = pick(others.filter(x => x.w !== w && x.e !== it.e), 3);
    return { t: 'pic', q: d, a: [it.e, ...wrong.map(x => x.e)], c: 0, w };
  });
  // слова из загадок попадают в повторение
  questions.forEach(q => reviewSeen(q.w));
  runQuiz({ title: 'Угадай слово', uz: "So'zni top", back: '#/words', again: '#/riddles', key: 'words:riddles',
    questions, home: ['#/words', 'К словам'] });
}

// ---------- Модуль 3: слова-наоборот и похожие слова ----------
function gamePairs(kind) {
  const ant = kind !== 'syn';
  const list = (ant ? EX.antonyms : EX.synonyms) || [];
  const all = [...new Set(list.flat())];
  const questions = pick(list, 8).map(p => {
    const [q, a] = Math.random() < 0.5 ? p : [p[1], p[0]];
    const wrong = pick(all.filter(x => !p.includes(x)), 3);
    return { t: 'choice', q, a: [a, ...wrong], c: 0 };
  });
  runQuiz({ title: ant ? 'Слова-наоборот' : 'Похожие слова', uz: ant ? "Qarama-qarshi so'zlar" : "Ma'nodosh so'zlar",
    back: '#/words', again: '#/pairs/' + (ant ? 'ant' : 'syn'), key: ant ? 'words:ant' : 'words:syn', questions,
    home: ['#/words', 'К словам'],
    rule: ant ? ['Найди слово с противоположным значением: большой — маленький.', "Qarama-qarshi ma'noli so'zni top: katta — kichkina."]
      : ['Найди слово, близкое по смыслу: врач — доктор.', "Ma'nosi yaqin so'zni top: vrach — doktor."] });
}

// ---------- Модуль 3: мои слова по темам ----------
function wordState(w) { const b = (progress.words || {})[w]; return !b ? 'new' : b.b >= 4 ? 'ok' : 'go'; }
function pageMyWords() {
  const rows = THEMES.map(t => {
    const st = t.words.map(w => wordState(w.w));
    const ok = st.filter(s => s === 'ok').length, go = st.filter(s => s === 'go').length;
    return { t, ok, go, n: t.words.length };
  });
  const tot = rows.reduce((a, r) => [a[0] + r.ok, a[1] + r.go, a[2] + r.n], [0, 0, 0]);
  app.innerHTML = header('Мои слова', '#/words', "Mening so'zlarim") +
    hint('Зелёные слова ты выучил. Жёлтые — ещё учишь. Серые — новые.', "Yashil so'zlarni o'rganding. Sariqlarini hali o'rganyapsan. Kulranglari — yangi.") +
    `<div class="mw-legend"><span class="mw-dot ok"></span>выучено ${tot[0]} <span class="mw-dot go"></span>учу ${tot[1]} <span class="mw-dot new"></span>новые ${tot[2] - tot[0] - tot[1]}</div>
    <div class="mw-list">${rows.map(r => `<details class="mw panel">
      <summary><span class="mw-e">${r.t.e}</span><div class="mw-name"><b>${r.t.name}</b><small>${r.t.uz}</small>
        <div class="mw-bar"><i class="ok" style="width:${r.ok / r.n * 100}%"></i><i class="go" style="width:${r.go / r.n * 100}%"></i></div></div>
        <b class="mw-cnt">${r.ok}/${r.n}</b></summary>
      <div class="mw-words">${r.t.words.map(w => `<button class="mw-w ${wordState(w.w)}" data-w="${w.w}">${w.e} ${w.w}</button>`).join('')}</div>
      <div class="row"><a class="btn btn-light" href="#/theme/${r.t.id}">Учить слова</a><a class="btn btn-light" href="#/wordmap/${r.t.id}">🗺️ Карта слов</a></div>
    </details>`).join('')}</div>
    <div class="row"><a class="btn" href="#/review">🧠 Повторить слова</a></div>`;
  app.querySelectorAll('.mw-w').forEach(b => b.onclick = () => speak(b.dataset.w));
}

// ---------- Модуль 4: карта слов (кластер по теме) ----------
function pageWordMap(id) {
  const t = THEMES.find(x => x.id === id);
  if (!t) {
    app.innerHTML = header('Карта слов', '#/words', "So'zlar xaritasi") + hint('Выбери тему.', 'Mavzuni tanla.') +
      `<div class="tiles">${THEMES.map((x, i) => `<a class="tile t-${['red', 'orange', 'green', 'blue', 'purple', 'teal'][i % 6]}" href="#/wordmap/${x.id}"><span class="ti">${x.e}</span><b>${x.name}</b><small>${x.uz}</small></a>`).join('')}</div>`;
    return;
  }
  const W = 440, H = 440, cx = W / 2, cy = H / 2, n = t.words.length;
  const R = n > 8 ? 160 : 150;
  const nodes = t.words.map((w, i) => {
    const ang = -Math.PI / 2 + i * 2 * Math.PI / n;
    return { w, x: cx + R * Math.cos(ang), y: cy + R * Math.sin(ang) };
  });
  const svg = `<svg class="wmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="Карта слов: ${t.name}">
    ${nodes.map(p => `<line x1="${cx}" y1="${cy}" x2="${p.x}" y2="${p.y}" class="wm-line"/>`).join('')}
    <g class="wm-center" data-w="${t.name}"><circle cx="${cx}" cy="${cy}" r="62"/><text x="${cx}" y="${cy - 6}" class="wm-ce">${t.e}</text>
      ${(nm => nm.length === 1 ? `<text x="${cx}" y="${cy + 28}" class="wm-ct" style="font-size:${nm[0].length > 8 ? 14 : 17}px">${nm[0]}</text>`
        : `<text x="${cx}" y="${cy + 22}" class="wm-ct" style="font-size:13px">${nm[0]}</text><text x="${cx}" y="${cy + 38}" class="wm-ct" style="font-size:13px">${nm.slice(1).join(' ')}</text>`)(t.name.split(' '))}</g>
    ${nodes.map(p => `<g class="wm-node ${wordState(p.w.w)}" data-w="${p.w.w}"><circle cx="${p.x}" cy="${p.y}" r="38"/>
      <text x="${p.x}" y="${p.y + 4}" class="wm-e">${p.w.e}</text><text x="${p.x}" y="${p.y + 27}" class="wm-t">${p.w.w}</text></g>`).join('')}
  </svg>`;
  app.innerHTML = header('Карта слов', '#/theme/' + t.id, "So'zlar xaritasi") +
    hint('В центре — тема. Вокруг — слова этой темы. Нажми на слово.', "Markazda — mavzu. Atrofida — shu mavzudagi so'zlar. So'zni bos.") +
    `<div class="ex-bar" id="ex" hidden></div><div class="wm-wrap panel">${svg}</div>
    <div class="row"><a class="btn btn-light" href="#/wordmap">Другие темы</a><a class="btn" href="#/theme/${t.id}">Карточки слов</a></div>`;
  const ex = document.getElementById('ex');
  app.querySelectorAll('.wm-node').forEach(g => g.addEventListener('click', () => {
    const w = g.dataset.w, it = t.words.find(x => x.w === w);
    reviewSeen(w);
    app.querySelectorAll('.wm-node').forEach(x => x.classList.toggle('on', x === g));
    showExample(ex, it);
  }));
  app.querySelector('.wm-center').addEventListener('click', () => speak(t.name));
}
// Полоса с примером употребления слова (тема и карта слов)
function showExample(ex, it) {
  const s = exampleOf(it.w);
  ex.hidden = false;
  ex.innerHTML = `<span class="ex-e">${it.e}</span><div><b>${it.w}</b> <small class="uz">${it.uz || ''}</small>${s ? `<p>${s}</p>` : ''}</div><button class="ex-say" aria-label="Послушать">🔊</button>`;
  ex.querySelector('.ex-say').onclick = () => sayAll(it.w, ...(s ? [s] : []));
  sayAll(it.w, ...(s ? [s] : []));
}

// ---------- Модуль 2: пересказ аудиокниги ----------
function pageRetell(id) {
  const plans = EX.retell || {};
  const book = CONTENT.books.find(b => b.id === id && plans[b.id]);
  if (!book) {
    app.innerHTML = header('Перескажи сказку', '#/books', 'Ertakni qayta hikoya qil') + hint('Выбери сказку. Сначала послушай её.', "Ertakni tanla. Avval uni tingla.") +
      `<div class="tiles">${CONTENT.books.filter(b => plans[b.id]).map((b, i) => `<a class="tile t-${['purple', 'orange', 'green', 'blue', 'red', 'teal'][i % 6]}" href="#/retell/${b.id}"><span class="ti">${b.e}</span><b>${b.title}</b><small>${b.uz}</small>${isDone('retell:' + b.id) ? '<i class="done-badge">✓</i>' : ''}</a>`).join('')}</div>`;
    return;
  }
  const plan = plans[book.id].map(([e, t, k], i) => ({ e, t, k, i }));
  // Шаг 1: расставь картинки по порядку
  let items = shuffle(plan);
  if (items.every((x, k) => x.i === k)) items = items.reverse();
  let chosen = [], mistakes = 0;
  function drawOrder() {
    app.innerHTML = header('Перескажи: ' + book.title, '#/book/' + book.id, 'Qayta hikoya qil') +
      `<div class="steps-mini"><b class="on">1. План</b><b>2. Рассказ</b></div>` +
      hint('Что было сначала, а что потом? Нажимай на картинки по порядку.', "Avval nima bo'ldi, keyin-chi? Rasmlarni tartib bilan bos.") +
      `<div class="rt-order">${items.map((x, k) => { const pos = chosen.indexOf(k);
        return `<button class="rt-card ${pos >= 0 ? 'picked' : ''}" data-k="${k}"><b class="rt-n">${pos >= 0 ? pos + 1 : ''}</b><span class="rt-e">${x.e}</span><small>${x.t}</small></button>`; }).join('')}</div>
      <p class="feedback" id="fb"></p>`;
    app.querySelectorAll('.rt-card').forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      if (chosen.includes(k)) return;
      chosen.push(k); playText(items[k].t); drawOrder();
      if (chosen.length === items.length) {
        const fb = document.getElementById('fb');
        if (chosen.every((k2, pos) => items[k2].i === pos)) {
          fb.textContent = praise() + ' Это план сказки.'; fb.className = 'feedback good';
          app.querySelectorAll('.rt-card').forEach(y => { y.classList.add('ok'); y.disabled = true; });
          later(drawTell, 1500);
        } else {
          mistakes++; fb.textContent = 'Не тот порядок. Вспомни сказку и попробуй ещё!'; fb.className = 'feedback';
          app.querySelectorAll('.rt-card').forEach(y => y.classList.add('bad'));
          later(() => { chosen = []; drawOrder(); }, 1300);
        }
      }
    });
  }
  // Шаг 2: рассказ по плану (картинки + опорные слова), запись голоса по желанию
  let recorder = null, myUrl = null, stopTimer = null;
  const told = new Set();
  const canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  function drawTell() {
    app.innerHTML = header('Перескажи: ' + book.title, '#/book/' + book.id, 'Qayta hikoya qil') +
      `<div class="steps-mini"><b>1. План</b><b class="on">2. Рассказ</b></div>` +
      hint('Расскажи сказку по картинкам. Опорные слова помогут. Рассказал часть — нажми ✓.', "Ertakni rasmlar bo'yicha aytib ber. Tayanch so'zlar yordam beradi. Bir qismini aytding — ✓ ni bos.") +
      `<div class="rt-plan">${plan.map(p => `<div class="rt-row ${told.has(p.i) ? 'done' : ''}">
          <span class="rt-e">${p.e}</span><div class="rt-k"><b>${p.i + 1}.</b> ${p.k}<button class="rt-hint" data-i="${p.i}">💡 подсказка</button><p class="rt-full" hidden>${p.t}</p></div>
          <button class="rt-tick" data-i="${p.i}" aria-label="Рассказал">${told.has(p.i) ? '✓' : '○'}</button></div>`).join('')}</div>
      <div class="speak-steps rt-rec">
        <button class="sbtn s2" id="rec" ${canRec ? '' : 'disabled'}><span>🎙️</span>Запиши рассказ</button>
        <button class="sbtn s3" id="mine" ${myUrl ? '' : 'disabled'}><span>▶️</span>Послушай себя</button>
      </div>
      <p class="feedback" id="fb">${canRec ? '' : 'Запись голоса в этом браузере не работает — расскажи вслух маме или учителю.'}</p>
      <div class="row"><button class="btn" id="fin" ${told.size === plan.length ? '' : 'disabled'}>Я пересказал(а) ✓</button></div>`;
    app.querySelectorAll('.rt-hint').forEach(b => b.onclick = () => {
      const p = plan[+b.dataset.i]; b.nextElementSibling.hidden = false; playText(p.t);
    });
    app.querySelectorAll('.rt-tick').forEach(b => b.onclick = () => {
      const i = +b.dataset.i; told.has(i) ? told.delete(i) : told.add(i); drawTell();
    });
    const recBtn = document.getElementById('rec');
    recBtn.onclick = async () => {
      if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
      stopAudio();
      try { recStream = recStream || await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { document.getElementById('fb').textContent = 'Нет доступа к микрофону. Разреши его в браузере.'; return; }
      const chunks = [], g = pageGen;
      recorder = new MediaRecorder(recStream);
      const rec = recorder;
      rec.ondataavailable = e => chunks.push(e.data);
      rec.onstop = () => {
        clearTimeout(stopTimer);
        if (g !== pageGen) return;
        if (myUrl) URL.revokeObjectURL(myUrl);
        myUrl = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
        drawTell();
      };
      rec.start();
      recBtn.classList.add('on'); recBtn.innerHTML = '<span>⏹️</span>Стоп';
      stopTimer = setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, 120000);
    };
    document.getElementById('mine').onclick = () => { if (myUrl) new Audio(myUrl).play(); };
    document.getElementById('fin').onclick = () => {
      if (recorder && recorder.state === 'recording') recorder.stop();
      stopRec();
      markDone('retell:' + book.id); recordResult('retell:' + book.id, Math.max(0.5, 1 - mistakes * 0.2));
      app.innerHTML = header('Перескажи: ' + book.title, '#/books') +
        finishScreen(mistakes ? 2 : 3, '#/retell/' + book.id, 'Ты пересказал сказку!', '#/books', 'К сказкам');
    };
  }
  drawOrder();
}

// ---------- Модуль 8: списывание ----------
const COPY_KEYS = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбюё'];
function pageCopy() {
  const ROUNDS = 5;
  const list = pick(EX.copy || [], ROUNDS);
  let r = 0, good = 0;
  const norm = s => s.replace(/ё/g, 'е').replace(/Ё/g, 'Е').replace(/\s+/g, ' ').trim();
  function round() {
    if (r >= ROUNDS) {
      markDone('write:copy'); recordResult('write:copy', good / ROUNDS, { ok: good, total: ROUNDS });
      app.innerHTML = header('Списывание', '#/writing') + finishScreen(good >= 5 ? 3 : good >= 3 ? 2 : 1, '#/copy', `Без ошибок: ${good} из ${ROUNDS}`, '#/writing', 'К письму');
      return;
    }
    const s = list[r];
    let typed = '', shift = true, tries = 0, mode = null;
    function top() {
      return header('Списывание', '#/writing', "Ko'chirib yozish") + `<div class="progress-bar"><i style="width:${r / ROUNDS * 100}%"></i></div>
        <div class="copy-src"><p>${s}</p><button class="ex-say" id="say" aria-label="Послушать">🔊</button></div>`;
    }
    function choose() {
      app.innerHTML = top() + hint('Прочитай предложение. Спиши его в тетрадь или напечатай.', "Gapni o'qi. Uni daftaringga ko'chir yoki yoz.") +
        `<div class="row"><button class="btn" id="m-book">📓 В тетради</button><button class="btn btn-light" id="m-type">⌨️ Напечатать</button></div>`;
      document.getElementById('say').onclick = () => playText(s);
      document.getElementById('m-book').onclick = () => { mode = 'book'; drawBook(); };
      document.getElementById('m-type').onclick = () => { mode = 'type'; drawType(); };
    }
    function drawBook() {
      const checks = [['Aa', 'Начал(а) с большой буквы', 'Katta harf bilan boshladim'], ['абв', 'Все буквы на месте', 'Hamma harflar joyida'],
        ['␣', 'Между словами есть пробелы', "So'zlar orasida bo'sh joy bor"], ['.', 'В конце стоит знак', 'Oxirida belgi bor']];
      app.innerHTML = top() + hint('Спиши в тетрадь. Потом проверь себя по каждому пункту.', "Daftaringga ko'chir. Keyin har bir bandni tekshir.") +
        `<div class="copy-checks">${checks.map((c, i) => `<label class="cc"><input type="checkbox" data-i="${i}"><b>${c[0]}</b><span>${c[1]}<small class="uz">${c[2]}</small></span></label>`).join('')}</div>
        <div class="row"><button class="btn" id="next" disabled>Проверил(а) ✓</button></div>`;
      document.getElementById('say').onclick = () => playText(s);
      const boxes = [...app.querySelectorAll('.cc input')], nx = document.getElementById('next');
      boxes.forEach(b => b.onchange = () => { nx.disabled = !boxes.every(x => x.checked); });
      nx.onclick = () => { good++; r++; round(); };
    }
    function drawType() {
      const tgt = norm(s), cur = typed;
      const shown = [...cur].map((ch, i) => `<i class="${tries && norm(ch) !== tgt[i] ? 'bad' : ''}">${ch === ' ' ? '&nbsp;' : ch}</i>`).join('');
      app.innerHTML = top() + `<div class="typed copy-typed" id="typed">${shown || '<span class="ph">печатай здесь</span>'}</div>
        <p class="feedback" id="fb"></p>
        <div class="kbd">${COPY_KEYS.map(row => `<div class="krow">${[...row].map(ch => `<button class="key" data-k="${ch}">${shift ? ch.toUpperCase() : ch}</button>`).join('')}</div>`).join('')}
          <div class="krow"><button class="key ${shift ? 'on' : ''}" data-k="⇧" aria-label="Заглавная буква">⇧</button><button class="key space" data-k=" ">пробел</button>
            <button class="key" data-k=".">.</button><button class="key" data-k=",">,</button><button class="key" data-k="!">!</button><button class="key" data-k="?">?</button><button class="key" data-k="—">—</button></div>
          <div class="krow"><button class="key wide" data-k="⌫">⌫ стереть</button><button class="key wide ok" data-k="✓">Проверить ✓</button></div></div>`;
      document.getElementById('say').onclick = () => playText(s);
      app.querySelectorAll('.key').forEach(b => b.onclick = () => press(b.dataset.k));
    }
    function press(k) {
      if (mode !== 'type') return;
      if (k === '⇧') { shift = !shift; drawType(); return; }
      if (k === '⌫') { typed = typed.slice(0, -1); drawType(); return; }
      if (k === '✓') {
        if (!typed) return;
        const fb = () => document.getElementById('fb');
        if (norm(typed) === norm(s)) {
          if (tries === 0) good++;
          drawType(); document.getElementById('typed').classList.add('ok');
          fb().textContent = praise(); fb().className = 'feedback good';
          app.querySelectorAll('.key').forEach(b => b.disabled = true);
          playText(s); r++; later(round, 1500); return;
        }
        tries++; drawType();
        const tgt = norm(s), t = norm(typed);
        let i = 0; while (i < t.length && t[i] === tgt[i]) i++;
        const msg = i === 0 && t[0] && t[0].toLowerCase() === tgt[0].toLowerCase() ? 'Начни с большой буквы.'
          : i >= t.length ? 'Ты написал(а) не всё. Продолжай.' : `Ошибка после «${t.slice(Math.max(0, i - 6), i)}». Исправь красные буквы.`;
        fb().textContent = msg; fb().className = 'feedback';
        if (tries >= 3) { fb().innerHTML = `Сравни: <b>${s}</b>`; app.querySelectorAll('.key').forEach(b => b.disabled = true); r++; later(round, 3000); }
        return;
      }
      if (typed.length >= 60) return;
      typed += shift ? k.toUpperCase() : k;
      if (shift && /[а-яё]/i.test(k)) shift = false;
      drawType();
    }
    choose(); later(() => playText(s), 300);
    const g = pageGen;
    const onKey = e => {
      if (g !== pageGen) { document.removeEventListener('keydown', onKey); return; }
      if (mode !== 'type') return;
      if (e.key === 'Backspace') { e.preventDefault(); press('⌫'); }
      else if (e.key === 'Enter') { e.preventDefault(); press('✓'); }
      else if (/^[а-яёА-ЯЁ .,!?—-]$/.test(e.key)) { e.preventDefault(); shift = false; typed += e.key === '-' ? '—' : e.key; drawType(); }
    };
    document.removeEventListener('keydown', window.__copyKey || (() => {}));
    window.__copyKey = onKey; document.addEventListener('keydown', onKey);
  }
  round();
}

// ---------- Модуль 8: составь рассказ ----------
function pageCompose(id) {
  const st = (EX.compose || []).find(x => x.id === id);
  if (!st) {
    app.innerHTML = header('Составь рассказ', '#/writing', 'Hikoya tuz') + hint('Выбери тему рассказа.', 'Hikoya mavzusini tanla.') +
      `<div class="tiles">${(EX.compose || []).map((x, i) => `<a class="tile t-${['red', 'green', 'orange', 'blue'][i % 4]}" href="#/compose/${x.id}"><span class="ti">${x.e}</span><b>${x.title}</b><small>${x.uz}</small>${isDone('compose:' + x.id) ? '<i class="done-badge">✓</i>' : ''}</a>`).join('')}</div>`;
    return;
  }
  const choice = st.frames.map(f => f[1].length ? null : '');
  const sentence = i => st.frames[i][0].replace('___', choice[i] || '___');
  function draw() {
    const ready = choice.every(c => c !== null);
    app.innerHTML = header(st.title, '#/compose', st.uz) +
      hint('Выбери слово для каждого предложения. Получится твой рассказ.', "Har bir gap uchun so'z tanla. Sening hikoyang chiqadi.") +
      `<div class="cmp">${st.frames.map((f, i) => `<div class="cmp-row">
          <p class="cmp-s">${f[0].replace('___', `<span class="blank ${choice[i] ? 'filled' : ''}">${choice[i] || '?'}</span>`)}</p>
          ${f[1].length ? `<div class="chips-ans">${f[1].map(o => `<button class="ans ${choice[i] === o ? 'on' : ''}" data-i="${i}" data-o="${o}">${o}</button>`).join('')}</div>` : ''}
        </div>`).join('')}</div>
      ${ready ? `<div class="panel cmp-text"><h3>Мой рассказ «${st.title}»</h3><p>${st.frames.map((f, i) => sentence(i)).join(' ')}</p>
        <div class="row"><button class="btn btn-light" id="listen">🔊 Послушать</button></div>
        <p class="hint">Перепиши свой рассказ в тетрадь.<br><span class="uz">Hikoyangni daftaringga ko'chirib yoz.</span></p>
        <div class="row"><button class="btn" id="fin">Готово ✓</button></div></div>` : ''}`;
    app.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
      const i = +b.dataset.i; choice[i] = b.dataset.o; playText(sentence(i)); draw();
    });
    const l = document.getElementById('listen'); if (l) l.onclick = () => sayAll(...st.frames.map((f, i) => sentence(i)));
    const fin = document.getElementById('fin');
    if (fin) fin.onclick = () => {
      markDone('compose:' + st.id); recordResult('compose:' + st.id, 1);
      app.innerHTML = header(st.title, '#/compose') + finishScreen(2, '#/compose/' + st.id, 'Ты составил(а) рассказ!', '#/writing', 'К письму');
    };
  }
  draw();
}

// ---------- Модуль 4: раскраски с подписями ----------
const COLOR_SVG = {
  house: { lab: { roof: [150, 118], wall: [150, 160], door: [150, 236], window: [198, 220], grass: [40, 285] }, svg: `
    <rect data-p="grass" x="0" y="240" width="300" height="60"/>
    <rect data-p="wall" x="70" y="140" width="160" height="110"/>
    <polygon data-p="roof" points="50,145 150,58 250,145"/>
    <rect data-p="door" x="130" y="182" width="40" height="68" rx="4"/>
    <rect data-p="window" x="84" y="164" width="36" height="36"/><rect data-p="window" x="180" y="164" width="36" height="36"/>` },
  flower: { lab: { petals: [150, 24], center: [150, 105], stem: [195, 190], pot: [150, 266] }, svg: `
    <path data-p="stem" d="M146 130 h8 v104 h-8z M146 200 q-40 -30 -52 -6 q30 18 52 6z M154 180 q40 -30 52 -6 q-30 18 -52 6z"/>
    ${[0, 60, 120, 180, 240, 300].map(a => `<circle data-p="petals" cx="${150 + 36 * Math.cos(a * Math.PI / 180)}" cy="${100 + 36 * Math.sin(a * Math.PI / 180)}" r="26"/>`).join('')}
    <circle data-p="center" cx="150" cy="100" r="22"/>
    <polygon data-p="pot" points="105,232 195,232 182,294 118,294"/>` },
  fish: { lab: { water: [40, 30], body: [150, 155], tail: [258, 92], eye: [105, 112], weed: [250, 282] }, svg: `
    <rect data-p="water" x="4" y="4" width="292" height="292" rx="20"/>
    <path data-p="weed" d="M30 296 q-14 -40 4 -70 q14 30 6 70z M60 296 q14 -50 -2 -90 q-18 40 -8 90z M240 296 q-10 -40 8 -64 q12 30 2 64z"/>
    <polygon data-p="tail" points="205,140 265,95 265,185"/>
    <ellipse data-p="body" cx="140" cy="140" rx="78" ry="48"/>
    <circle data-p="eye" cx="102" cy="128" r="9"/>` },
  car: { lab: { body: [150, 186], window: [150, 96], wheels: [150, 262], light: [262, 140] }, svg: `
    <path data-p="body" d="M40 210 V162 Q40 150 52 150 H90 L120 105 H200 L230 150 H248 Q260 150 260 162 V210 Z"/>
    <polygon data-p="window" points="100,146 126,113 155,113 155,146"/><polygon data-p="window" points="165,146 165,113 194,113 220,146"/>
    <ellipse data-p="light" cx="250" cy="172" rx="7" ry="10"/>
    <circle data-p="wheels" cx="90" cy="210" r="26"/><circle data-p="wheels" cx="210" cy="210" r="26"/>
    <circle cx="90" cy="210" r="9" class="clr-deco"/><circle cx="210" cy="210" r="9" class="clr-deco"/>
    <line x1="10" y1="236" x2="290" y2="236" class="clr-deco"/>` },
  tree: { lab: { leaves: [150, 62], trunk: [150, 250], apples: [215, 182], sun: [250, 100] }, svg: `
    <circle data-p="sun" cx="250" cy="50" r="28"/>
    <rect data-p="trunk" x="135" y="165" width="30" height="115" rx="4"/>
    <circle data-p="leaves" cx="105" cy="135" r="42"/><circle data-p="leaves" cx="195" cy="135" r="42"/>
    <circle data-p="leaves" cx="150" cy="72" r="40"/><circle data-p="leaves" cx="150" cy="115" r="58"/>
    ${[[125, 112], [172, 92], [188, 146], [118, 158], [152, 138]].map(([x, y]) => `<circle data-p="apples" cx="${x}" cy="${y}" r="11"/>`).join('')}` },
  butterfly: { lab: { wings: [60, 52], spots: [222, 150], body: [150, 248], head: [150, 26] }, svg: `
    <path d="M145 62 Q132 40 115 36 M155 62 Q168 40 185 36" class="clr-deco line"/>
    <ellipse data-p="wings" cx="98" cy="112" rx="56" ry="44" transform="rotate(-20 98 112)"/>
    <ellipse data-p="wings" cx="202" cy="112" rx="56" ry="44" transform="rotate(20 202 112)"/>
    <ellipse data-p="wings" cx="110" cy="192" rx="40" ry="34"/><ellipse data-p="wings" cx="190" cy="192" rx="40" ry="34"/>
    ${[[92, 108, 14], [208, 108, 14], [108, 196, 10], [192, 196, 10]].map(([x, y, r]) => `<circle data-p="spots" cx="${x}" cy="${y}" r="${r}"/>`).join('')}
    <ellipse data-p="body" cx="150" cy="150" rx="12" ry="70"/>
    <circle data-p="head" cx="150" cy="72" r="15"/>` },
  rocket: { lab: { body: [150, 168], window: [150, 84], wings: [74, 244], fire: [150, 270], stars: [250, 126] }, svg: `
    ${[[50, 60, 16], [250, 92, 18], [60, 175, 12], [245, 200, 13]].map(([x, y, r]) => `<polygon data-p="stars" points="${[...Array(10)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; return (x + rr * Math.cos(a)).toFixed(1) + ',' + (y + rr * Math.sin(a)).toFixed(1); }).join(' ')}"/>`).join('')}
    <path data-p="fire" d="M120 200 Q150 285 180 200 Z"/>
    <polygon data-p="wings" points="112,150 70,222 112,206"/><polygon data-p="wings" points="188,150 230,222 188,206"/>
    <path data-p="body" d="M150 28 Q196 80 190 204 H110 Q104 80 150 28 Z"/>
    <circle data-p="window" cx="150" cy="112" r="20"/>` },
};
function pageColoring(id) {
  const list = EX.coloring || [];
  const pic = list.find(x => x.id === id);
  if (!pic) {
    app.innerHTML = header('Раскраски', '#/games', "Bo'yash") + hint('Выбери картинку. Слушай задание и раскрашивай.', "Rasmni tanla. Topshiriqni tingla va bo'ya.") +
      `<div class="tiles">${list.map((x, i) => `<a class="tile t-${['orange', 'green', 'blue', 'red', 'purple', 'teal'][i % 6]}" href="#/color/${x.id}"><span class="ti">${x.e}</span><b>${x.title}</b><small>Bo'yash</small>${isDone('color:' + x.id) ? '<i class="done-badge">✓</i>' : ''}</a>`).join('')}</div>`;
    return;
  }
  const C = EX.colors, art = COLOR_SVG[pic.id];
  const partName = Object.fromEntries(pic.parts.map(p => [p[0], p[1]]));
  let step = 0, sel = null, missed = 0;
  app.innerHTML = header('Раскраска: ' + pic.title, '#/color', "Bo'yash") +
    `<div class="clr-task" id="task"></div>
    <div class="clr-wrap"><svg class="clr" viewBox="0 0 300 300" role="img" aria-label="${pic.title}">${art.svg}<g id="labels"></g></svg></div>
    <div class="palette">${Object.keys(C).map(n => `<button class="pal" data-c="${n}" style="--c:${C[n]}"><i></i><small>${n}</small></button>`).join('')}</div>
    <p class="feedback" id="fb"></p><div id="fin"></div>`;
  const fb = document.getElementById('fb'), taskEl = document.getElementById('task'), labels = document.getElementById('labels');
  function showTask() {
    if (step >= pic.parts.length) {
      taskEl.innerHTML = `<b>Готово! Все части подписаны.</b><span class="uz">Tayyor! Hamma qismlar belgilandi.</span>`;
      markDone('color:' + pic.id); recordResult('color:' + pic.id, Math.max(0.4, 1 - missed * 0.1));
      document.getElementById('fin').innerHTML = finishScreen(missed ? 2 : 3, '#/color/' + pic.id, 'Красивая картинка!', '#/color', 'К раскраскам');
      return;
    }
    const p = pic.parts[step];
    taskEl.innerHTML = `<button class="clr-say" id="tsay">🔊</button><b>${p[2]}</b>`;
    document.getElementById('tsay').onclick = () => playText(p[2]);
    later(() => playText(p[2]), 300);
  }
  app.querySelectorAll('.pal').forEach(b => b.onclick = () => {
    sel = b.dataset.c; app.querySelectorAll('.pal').forEach(x => x.classList.toggle('on', x === b)); playText(sel);
  });
  app.querySelectorAll('[data-p]').forEach(el => el.addEventListener('click', () => {
    if (step >= pic.parts.length) { if (sel) app.querySelectorAll(`[data-p="${el.dataset.p}"]`).forEach(x => x.style.fill = C[sel]); return; }
    const p = pic.parts[step], part = el.dataset.p;
    if (!sel) { fb.textContent = 'Сначала выбери цвет внизу.'; fb.className = 'feedback'; return; }
    if (part !== p[0]) { missed++; fb.textContent = `Это ${partName[part] || 'другая часть'}. Найди: ${p[1]}.`; fb.className = 'feedback'; playText(partName[part] || ''); return; }
    if (sel !== p[3]) { missed++; fb.textContent = `Это ${sel} цвет. Нужен ${p[3]}.`; fb.className = 'feedback'; playText(p[3]); return; }
    app.querySelectorAll(`[data-p="${part}"]`).forEach(x => x.style.fill = C[sel]);
    const [lx, ly] = art.lab[part];
    labels.insertAdjacentHTML('beforeend', `<text x="${lx}" y="${ly}" class="clr-lab">${p[1]}</text>`);
    fb.textContent = praise(); fb.className = 'feedback good';
    playText(p[1]);
    step++; later(showTask, 1100);
  }));
  showTask();
}

// ---------- Модуль 4: режим интерактивной доски ----------
function setBoard(on) {
  document.body.classList.toggle('board', on);
  try { localStorage.setItem('diplay-board', on ? '1' : ''); } catch (e) {}
  if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
  if (!on && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
}
(function initBoard() {
  try { if (localStorage.getItem('diplay-board')) document.body.classList.add('board'); } catch (e) {}
  const b = document.getElementById('board-btn');
  if (b) b.onclick = () => setBoard(!document.body.classList.contains('board'));
})();

Object.assign(EXTRA_ROUTES, {
  vowels: gameVowels, riddles: gameRiddles, pairs: gamePairs, mywords: pageMyWords, wordmap: pageWordMap,
  retell: pageRetell, copy: pageCopy, compose: pageCompose, color: pageColoring,
});
