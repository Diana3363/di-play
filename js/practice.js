// ===== Di.Play — письмо (модуль 8) и говорение (модуль 6) =====

// ---------- Письмо: меню ----------
function pageWriting() {
  app.innerHTML = header('Письмо', '#/', 'Yozish') +
    hint('Выбери задание.', 'Topshiriqni tanla.') + `
    <div class="tiles">
      <a class="tile t-blue" href="#/write/trace"><span class="ti">✍️</span><b>Пропиши букву</b><small>Harfni yoz</small></a>
      <a class="tile t-orange" href="#/write/letter"><span class="ti">🔡</span><b>Вставь букву</b><small>Harfni qo'y</small></a>
      <a class="tile t-green" href="#/write/dictation"><span class="ti">🎧</span><b>Диктант</b><small>Diktant</small></a>
      <a class="tile t-purple" href="#/write/sentence"><span class="ti">🧱</span><b>Составь предложение</b><small>Gap tuz</small></a>
      <a class="tile t-teal" href="#/copy"><span class="ti">📓</span><b>Списывание</b><small>Ko'chirib yozish</small></a>
      <a class="tile t-red" href="#/compose"><span class="ti">📝</span><b>Составь рассказ</b><small>Hikoya tuz</small></a>
    </div>`;
}

// ---------- Пропиши букву (обводка пальцем) ----------
function pageTrace(start) {
  let i = Math.max(0, Math.min(ALPHABET.length - 1, +start || 0));
  function draw() {
    const a = ALPHABET[i];
    const text = a.l + a.l.toLowerCase();
    app.innerHTML = header('Пропиши букву', '#/writing', 'Harfni yoz') +
      hint('Обведи букву пальцем или мышкой.', "Harfni barmog'ing yoki sichqoncha bilan ustidan chizib chiq.") + `
      <div class="trace-wrap"><canvas id="cv" width="600" height="380"></canvas></div>
      <p class="feedback" id="fb"></p>
      <div class="row">
        <button class="btn btn-light" id="clear">Стереть</button>
        <button class="btn btn-light" id="say">🔊 ${a.l}</button>
        <button class="btn" id="check">Готово ✓</button>
      </div>
      <div class="row nav">
        ${i > 0 ? `<button class="btn btn-light" id="prev">← ${ALPHABET[i - 1].l}</button>` : '<span></span>'}
        ${i < ALPHABET.length - 1 ? `<button class="btn btn-light" id="next">${ALPHABET[i + 1].l} →</button>` : '<span></span>'}
      </div>`;
    const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    // трафарет буквы
    const guide = document.createElement('canvas'); guide.width = W; guide.height = H;
    const g = guide.getContext('2d');
    // письменная буква (как в прописях): тонкий образец и широкая «дорожка» вокруг него
    const line = document.createElement('canvas'); line.width = W; line.height = H;
    const lg = line.getContext('2d');
    let mask;
    function paintGuide() {
      let size = 290;
      for (const c of [g, lg]) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineCap = 'round'; }
      do { g.font = `${size}px "Marck Script", cursive`; size -= 10; } while (g.measureText(text).width > W * 0.78 && size > 120);
      lg.font = g.font;
      g.clearRect(0, 0, W, H); g.fillStyle = g.strokeStyle = '#000'; g.lineWidth = 30;
      g.strokeText(text, W / 2, H / 2 + 6); g.fillText(text, W / 2, H / 2 + 6);
      mask = g.getImageData(0, 0, W, H).data;
      lg.clearRect(0, 0, W, H); lg.fillStyle = '#2b2d42'; lg.fillText(text, W / 2, H / 2 + 6);
    }
    paintGuide();
    const ink = document.createElement('canvas'); ink.width = W; ink.height = H;
    const k = ink.getContext('2d');
    k.lineCap = 'round'; k.lineJoin = 'round'; k.lineWidth = 26; k.strokeStyle = '#4dabf7';
    function render() {
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = 0.1; ctx.drawImage(guide, 0, 0);
      ctx.globalAlpha = 0.4; ctx.drawImage(line, 0, 0); ctx.globalAlpha = 1;
      ctx.drawImage(ink, 0, 0);
    }
    if (document.fonts) document.fonts.load('100px "Marck Script"', text).then(() => { paintGuide(); render(); }).catch(() => {});
    render();
    let drawing = false, last = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    cv.onpointerdown = e => { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); k.beginPath(); k.arc(last[0], last[1], 13, 0, 7); k.fillStyle = '#4dabf7'; k.fill(); render(); };
    cv.onpointermove = e => { if (!drawing) return; const p = pos(e); k.beginPath(); k.moveTo(...last); k.lineTo(...p); k.stroke(); last = p; render(); };
    cv.onpointerup = cv.onpointercancel = () => { drawing = false; };
    document.getElementById('clear').onclick = () => { k.clearRect(0, 0, W, H); render(); };
    document.getElementById('say').onclick = () => speak(a.say || a.l.toLowerCase());
    document.getElementById('check').onclick = () => {
      const d = k.getImageData(0, 0, W, H).data;
      let guideN = 0, hit = 0, drawn = 0;
      for (let p = 3; p < d.length; p += 16) {
        const inG = mask[p] > 128, inD = d[p] > 0;
        if (inG) guideN++; if (inD) drawn++; if (inG && inD) hit++;
      }
      const cover = hit / Math.max(1, guideN), precise = hit / Math.max(1, drawn);
      const fb = document.getElementById('fb');
      if (cover > 0.55 && precise > 0.4) {
        fb.textContent = praise() + ' ⭐'; fb.className = 'feedback good';
        if (!isDone('trace:' + a.l)) { markDone('trace:' + a.l); addStars(1); }
        speak(a.say || a.l.toLowerCase());
        if (i < ALPHABET.length - 1) later(() => { i++; draw(); }, 1400);
      } else if (cover <= 0.55) { fb.textContent = 'Обведи букву полностью.'; fb.className = 'feedback'; }
      else { fb.textContent = 'Старайся не выходить за линию.'; fb.className = 'feedback'; }
    };
    const pv = document.getElementById('prev'); if (pv) pv.onclick = () => { i--; draw(); };
    const nx = document.getElementById('next'); if (nx) nx.onclick = () => { i++; draw(); };
  }
  draw();
}

// ---------- Вставь пропущенную букву ----------
const CONFUSE = { 'а': 'оя', 'о': 'аё', 'и': 'ые', 'ы': 'иу', 'е': 'иэ', 'я': 'ае', 'у': 'юо', 'ю': 'уё', 'э': 'еа', 'ё': 'ое',
  'ш': 'щж', 'щ': 'шч', 'ж': 'шз', 'з': 'жс', 'с': 'зш', 'б': 'пв', 'п': 'бт', 'д': 'тб', 'т': 'дп', 'г': 'кх', 'к': 'гх', 'в': 'фб', 'ф': 'вп', 'ч': 'щц', 'ц': 'сч', 'л': 'рн', 'р': 'лн', 'м': 'нл', 'н': 'мл' };
function letterTask() {
  const words = pick(ALL_WORDS.filter(w => w.w.length >= 3 && w.w.length <= 8 && !w.w.includes(' ')), 8);
  const qs = words.map(w => {
    const idx = [...w.w].map((ch, k) => k).filter(k => CONFUSE[w.w[k]]);
    const vow = idx.filter(k => 'аоиыеяуюэё'.includes(w.w[k]));
    const k = (vow.length && Math.random() < 0.7 ? pick(vow, 1) : pick(idx, 1))[0];
    const ch = w.w[k];
    return { t: 'gap', q: w.w.slice(0, k) + '___' + w.w.slice(k + 1), a: [ch, ...CONFUSE[ch]], c: 0, e: w.e, word: w.w, nospace: true };
  });
  runQuiz({ title: 'Вставь букву', uz: "Harfni qo'y", back: '#/writing', again: '#/write/letter', key: 'write:letter',
    questions: qs, home: ['#/writing', 'К письму'], rule: ['Посмотри на картинку, вспомни слово и вставь нужную букву.', "Rasmga qara, so'zni esla va kerakli harfni qo'y."] });
}

// ---------- Диктант ----------
const KEYS = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбюё'];
function pageDictation() {
  const ROUNDS = 8;
  const words = pick(ALL_WORDS.filter(w => w.w.length >= 2 && w.w.length <= 7 && !w.w.includes(' ')), ROUNDS);
  let r = 0, correct = 0;
  const norm = s => s.replace(/ё/g, 'е');
  function round() {
    if (r >= ROUNDS) {
      markDone('write:dictation'); recordResult('write:dictation', correct / ROUNDS, { ok: correct, total: ROUNDS });
      app.innerHTML = header('Диктант', '#/writing') + finishScreen(correct >= 7 ? 3 : correct >= 5 ? 2 : 1, '#/write/dictation', `Без ошибок: ${correct} из ${ROUNDS}`, '#/writing', 'К письму');
      return;
    }
    const w = words[r];
    let typed = '', tries = 0, showPic = false;
    function draw() {
      app.innerHTML = header('Диктант', '#/writing', 'Diktant') + `
        <div class="progress-bar"><i style="width:${r / ROUNDS * 100}%"></i></div>
        <div class="qbox">
          <button class="listen-big" id="listen">🔊 <span>Послушай слово</span></button>
          ${showPic ? `<div class="qpic">${w.e}</div>` : '<button class="btn btn-light small-btn" id="pic">Подсказка: картинка</button>'}
        </div>
        <div class="typed" id="typed">${typed || '<span class="ph">напиши слово</span>'}</div>
        <p class="feedback" id="fb"></p>
        <div class="kbd">${KEYS.map(row => `<div class="krow">${[...row].map(ch => `<button class="key" data-k="${ch}">${ch}</button>`).join('')}</div>`).join('')}
          <div class="krow"><button class="key wide" data-k="⌫">⌫ стереть</button><button class="key wide ok" data-k="✓">Проверить ✓</button></div></div>`;
      document.getElementById('listen').onclick = () => speak(w.w);
      const pb = document.getElementById('pic'); if (pb) pb.onclick = () => { showPic = true; draw(); };
      app.querySelectorAll('.key').forEach(b => b.onclick = () => press(b.dataset.k));
    }
    function press(k) {
      const fb = document.getElementById('fb');
      if (k === '⌫') typed = typed.slice(0, -1);
      else if (k === '✓') {
        if (!typed) return;
        if (norm(typed) === norm(w.w)) {
          if (tries === 0) correct++;
          document.getElementById('typed').classList.add('ok');
          fb.textContent = praise(); fb.className = 'feedback good';
          app.querySelectorAll('.key').forEach(b => b.disabled = true);
          speak(w.w); r++; later(round, 1300); return;
        }
        tries++;
        if (tries >= 2) {
          fb.innerHTML = `Правильно: <b>${w.w}</b> ${w.e}`; fb.className = 'feedback';
          app.querySelectorAll('.key').forEach(b => b.disabled = true);
          speak(w.w); r++; later(round, 2600); return;
        }
        fb.textContent = 'Есть ошибка. Послушай ещё раз и исправь.'; fb.className = 'feedback';
        return;
      } else if (typed.length < 12) typed += k;
      document.getElementById('typed').innerHTML = typed || '<span class="ph">напиши слово</span>';
    }
    draw(); later(() => speak(w.w), 300);
    const myGen = pageGen;
    const onKey = e => {
      if (myGen !== pageGen || !document.querySelector('.kbd')) { document.removeEventListener('keydown', onKey); return; }
      const k = e.key.toLowerCase();
      if (k === 'backspace') { e.preventDefault(); press('⌫'); }
      else if (k === 'enter') { e.preventDefault(); press('✓'); }
      else if (/^[а-яё]$/.test(k)) press(k);
    };
    document.removeEventListener('keydown', window.__dictKey || (() => {}));
    window.__dictKey = onKey; document.addEventListener('keydown', onKey);
  }
  round();
}

// ---------- Составь предложение ----------
function sentencePool() {
  const out = new Set();
  const ok = s => { const n = s.split(' ').length; return n >= 3 && n <= 6 && !/[«»—:;()]/.test(s) && /[.!?]$/.test(s); };
  for (const g of CONTENT.grammar) for (const it of g.items) if (it.t === 'gap') { const s = it.q.replace('___', it.a[it.c]); if (ok(s) && !s.includes('?') && !s.startsWith('—')) out.add(s); }
  for (const x of CONTENT.reading) for (const l of x.lines) if (ok(l)) out.add(l);
  return [...out];
}
function pageSentence() {
  const ROUNDS = 6;
  const list = pick(sentencePool(), ROUNDS);
  let r = 0, correct = 0;
  function round() {
    if (r >= ROUNDS) {
      markDone('write:sentence'); recordResult('write:sentence', correct / ROUNDS, { ok: correct, total: ROUNDS });
      app.innerHTML = header('Составь предложение', '#/writing') + finishScreen(correct >= 5 ? 3 : correct >= 3 ? 2 : 1, '#/write/sentence', `Сразу правильно: ${correct} из ${ROUNDS}`, '#/writing', 'К письму');
      return;
    }
    const s = list[r];
    const end = s.slice(-1);
    const words = s.slice(0, -1).split(' ');
    let tiles = shuffle(words.map((w, k) => ({ w, k })));
    if (tiles.every((t, k) => t.k === k)) tiles = tiles.reverse();
    let chosen = [], mistakes = 0;
    function draw() {
      app.innerHTML = header('Составь предложение', '#/writing', 'Gap tuz') +
        `<div class="progress-bar"><i style="width:${r / ROUNDS * 100}%"></i></div>
        ${hint('Нажимай на слова по порядку.', "So'zlarni tartib bilan bos.")}
        <div class="sentence-line">${chosen.map(k => `<button class="wtile in" data-c="${k}">${tiles[k].w}</button>`).join('')}<span class="end">${chosen.length === tiles.length ? end : ''}</span></div>
        <div class="wtiles">${tiles.map((t, k) => `<button class="wtile" data-k="${k}" ${chosen.includes(k) ? 'disabled' : ''}>${t.w}</button>`).join('')}</div>
        <p class="feedback" id="fb"></p>
        <div class="row"><button class="btn btn-light" id="listen">🔊 Подсказка</button></div>`;
      app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { chosen.push(+b.dataset.k); draw(); check(); });
      app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { chosen = chosen.filter(x => x !== +b.dataset.c); draw(); });
      document.getElementById('listen').onclick = () => { mistakes++; speak(s); };
    }
    function check() {
      if (chosen.length < tiles.length) return;
      const fb = document.getElementById('fb');
      const built = chosen.map(k => tiles[k].w).join(' ') + end;
      if (built === s) {
        if (mistakes === 0) correct++;
        app.querySelectorAll('.wtile.in').forEach(b => b.classList.add('ok'));
        fb.textContent = praise(); fb.className = 'feedback good';
        playText(s); r++; later(round, 2000);
      } else {
        mistakes++;
        app.querySelectorAll('.wtile.in').forEach(b => b.classList.add('bad'));
        fb.textContent = 'Не тот порядок. Попробуй ещё!'; fb.className = 'feedback';
        later(() => { chosen = []; draw(); }, 1200);
      }
    }
    draw();
  }
  round();
}

// ---------- Говорение: запись голоса ----------
function pageSpeaking() {
  app.innerHTML = header('Говорим', '#/', 'Gapiramiz') +
    hint('Послушай образец, запиши свой голос и сравни.', "Namunani tingla, ovozingni yozib ol va solishtir.") + `
    <h2 class="sub">Слоги и слова</h2>
    <div class="tiles">
      <a class="tile t-orange" href="#/speak/syll"><span class="ti">🧩</span><b>Слоги</b><small>Bo'g'inlar</small></a>
      ${THEMES.map((t, i) => `<a class="tile t-${['blue', 'green', 'purple', 'red', 'teal', 'orange'][i % 6]}" href="#/speak/theme-${t.id}"><span class="ti">${t.e}</span><b>${t.name}</b><small>${t.uz}</small></a>`).join('')}
    </div>
    <a class="lessons-banner" href="#/readcheck"><span>⏱️</span><div><b>Проверка чтения</b><small>Сколько слов в минуту · O'qish tezligi</small></div><i>→</i></a>
    <h2 class="sub">Читаем вслух</h2>
    <div class="tiles">${CONTENT.reading.map((x, i) => `<a class="tile t-${['teal', 'blue', 'orange', 'green', 'purple'][i % 5]}" href="#/speak/read-${x.id}"><span class="ti">${x.e}</span><b>${x.title}</b><small>${x.uz}</small></a>`).join('')}</div>
    <p class="note">🔒 Запись голоса не сохраняется и никуда не отправляется. Она исчезает, когда ты уходишь со страницы.<br>
    <span class="uz">Ovoz yozuvi saqlanmaydi va hech qayerga yuborilmaydi.</span></p>`;
}
function speakItems(id) {
  if (id === 'syll') return { title: 'Слоги', items: shuffle(SYLL_CONS.slice(0, 8)).flatMap(c => ['А', 'О', 'У'].map(v => ({ t: (c + v).toLowerCase(), show: c + v }))).slice(0, 12) };
  if (id.startsWith('theme-')) { const t = THEMES.find(x => x.id === id.slice(6)) || THEMES[0]; return { title: t.name, items: t.words.map(w => ({ t: w.w, show: w.w, e: w.e })) }; }
  const x = CONTENT.reading.find(y => y.id === id.slice(5)) || CONTENT.reading[0];
  return { title: x.title, items: x.lines.map(l => ({ t: l, show: l })) };
}
let recStream = null;
function stopRec() { if (recStream) { recStream.getTracks().forEach(t => t.stop()); recStream = null; } }
function pageSpeak(id) {
  const set = speakItems(id || 'syll');
  let i = 0, recorder = null, myUrl = null, stopTimer = null, confirmed = 0;
  const canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  function draw() {
    const it = set.items[i];
    if (recorder && recorder.state === 'recording') recorder.stop();
    if (myUrl) { URL.revokeObjectURL(myUrl); myUrl = null; }
    app.innerHTML = header(set.title, '#/speaking', 'Gapiramiz') + `
      <div class="progress-bar"><i style="width:${i / set.items.length * 100}%"></i></div>
      <div class="speak-card">
        ${it.e ? `<div class="qpic">${it.e}</div>` : ''}
        <p class="speak-text ${it.show.length > 20 ? 'long' : ''}">${it.show}</p>
        <div class="speak-steps">
          <button class="sbtn s1" id="model"><span>🔊</span>1. Послушай</button>
          <button class="sbtn s2" id="rec" ${canRec ? '' : 'disabled'}><span>🎙️</span>2. Скажи</button>
          <button class="sbtn s3" id="mine" disabled><span>▶️</span>3. Послушай себя</button>
        </div>
        <p class="feedback" id="fb">${canRec ? '' : 'Этот браузер не умеет записывать голос. Откройте сайт в Chrome.'}</p>
        <div class="row" id="self" hidden>
          <p class="self-q">Похоже на образец? <span class="uz">O'xshashmi?</span></p>
          <button class="btn" id="good">👍 Да</button><button class="btn btn-light" id="again">🔁 Ещё раз</button>
        </div>
      </div>
      <div class="row nav">
        ${i > 0 ? '<button class="btn btn-light" id="prev">←</button>' : '<span></span>'}
        <button class="btn btn-light" id="skip">${i < set.items.length - 1 ? 'Дальше →' : 'Готово ✓'}</button>
      </div>`;
    document.getElementById('model').onclick = () => speak(it.t);
    const recBtn = document.getElementById('rec');
    recBtn.onclick = async () => {
      if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
      stopAudio();
      try { recStream = recStream || await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { const fb = document.getElementById('fb'); fb.textContent = 'Нет доступа к микрофону. Разреши его в браузере.'; return; }
      const chunks = [];
      const myGen = pageGen, myItem = i;
      const mine = document.getElementById('mine'), self = document.getElementById('self');
      recorder = new MediaRecorder(recStream);
      recorder.ondataavailable = e => chunks.push(e.data);
      const rec = recorder;
      rec.onstop = () => {
        clearTimeout(stopTimer);
        recBtn.classList.remove('on'); recBtn.innerHTML = '<span>🎙️</span>2. Скажи';
        if (myGen !== pageGen || myItem !== i || !mine.isConnected) return;
        myUrl = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
        mine.disabled = false;
        new Audio(myUrl).play();
        self.hidden = false;
      };
      recorder.start();
      recBtn.classList.add('on'); recBtn.innerHTML = '<span>⏹️</span>Стоп';
      clearTimeout(stopTimer);
      stopTimer = setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, it.t.length > 20 ? 12000 : 5000);
    };
    document.getElementById('mine').onclick = () => { if (myUrl) new Audio(myUrl).play(); };
    document.getElementById('good').onclick = () => {
      const key = 'speak:' + id + ':' + i;
      confirmed++;
      if (!isDone(key)) { markDone(key); addStars(1); }
      const fb = document.getElementById('fb'); fb.textContent = praise() + ' ⭐'; fb.className = 'feedback good';
      later(next, 900);
    };
    document.getElementById('again').onclick = () => { document.getElementById('self').hidden = true; speak(it.t); };
    const pv = document.getElementById('prev'); if (pv) pv.onclick = () => { i--; draw(); };
    document.getElementById('skip').onclick = next;
    later(() => speak(it.t), 300);
  }
  function next() {
    if (i < set.items.length - 1) { i++; draw(); }
    else { stopRec(); app.innerHTML = header(set.title, '#/speaking') + finishScreen(confirmed ? Math.min(3, 1 + Math.floor(confirmed / 4)) : 0, '#/speak/' + id, confirmed ? 'Ты хорошо говоришь!' : 'Попробуй сказать слова вслух!', '#/speaking', 'К говорению'); }
  }
  draw();
}

Object.assign(EXTRA_ROUTES, {
  writing: pageWriting,
  write: id => ({ trace: pageTrace, letter: letterTask, dictation: pageDictation, sentence: pageSentence }[id] || pageWriting)(),
  speaking: pageSpeaking,
  speak: id => pageSpeak(id),
});
window.addEventListener('hashchange', stopRec);
