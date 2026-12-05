// ===== Di.Play — проверка чтения вслух =====
// Два режима:
//  1) Секундомер — работает везде и без интернета: считает слова в минуту.
//  2) Распознавание речи браузера (Chrome / Safari) — сравнивает услышанные слова с текстом:
//     верно, пропуски, замены, лишние слова/повторы. Голос обрабатывает Google или Apple,
//     поэтому режим включается только с разрешения взрослого. Записи на сайте не сохраняются.
const ASR_KEY = 'diplay-asr';
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const asrAllowed = () => { try { return localStorage.getItem(ASR_KEY) === '1'; } catch (e) { return false; } };
let activeRec = null;
function stopReadCheck() { if (activeRec) { const r = activeRec; activeRec = null; try { r.abort(); } catch (e) {} } }
window.addEventListener('hashchange', stopReadCheck);

const rcNorm = w => w.toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z0-9-]/g, '').replace(/^-+|-+$/g, '');
const rcWords = text => text.split(/\s+/).map(rcNorm).filter(Boolean);
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// Похожие слова: детская речь и распознавание неточны, поэтому прощаем одну букву в длинных словах
const rcSame = (a, b) => a === b || (a.length >= 5 && lev(a, b) <= 1) || (a.length >= 8 && lev(a, b) <= 2);

// Цена замены: похожее слово (кот → кит) — замена; совсем другое — пропуск + лишнее слово
const subCost = (a, b) => rcSame(a, b) ? 0 : lev(a, b) <= Math.ceil(Math.max(a.length, b.length) / 2) ? 1 : 2.5;
// Выравнивание текста и услышанного (как при подсчёте ошибок чтения)
function alignReading(ref, hyp) {
  const n = ref.length, m = hyp.length;
  const D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) D[i][0] = i;
  for (let j = 0; j <= m; j++) D[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    D[i][j] = Math.min(D[i - 1][j - 1] + subCost(ref[i - 1], hyp[j - 1]), D[i - 1][j] + 1, D[i][j - 1] + 1);
  const res = ref.map(w => ({ w, st: 'miss' }));
  let extra = 0, i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + subCost(ref[i - 1], hyp[j - 1])) {
      res[i - 1] = rcSame(ref[i - 1], hyp[j - 1]) ? { w: ref[i - 1], st: 'ok' } : { w: ref[i - 1], st: 'sub', heard: hyp[j - 1] };
      i--; j--;
    } else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { i--; }
    else { extra++; j--; }
  }
  return { res, extra };
}

function pageReadCheckList() {
  app.innerHTML = header('Проверка чтения', '#/speaking', "O'qishni tekshirish") +
    hint('Выбери текст и прочитай его вслух. Сайт посчитает, сколько слов ты читаешь в минуту.',
      "Matnni tanla va ovoz chiqarib o'qi. Sayt bir daqiqada nechta so'z o'qishingni hisoblaydi.") + `
    <div class="tiles">${CONTENT.reading.map((x, i) => `<a class="tile t-${['teal', 'blue', 'orange', 'green', 'purple'][i % 5]}" href="#/readcheck/${x.id}">
      <span class="ti">${x.e}</span><b>${x.title}</b><small>${rcWords(x.lines.join(' ')).length} слов</small></a>`).join('')}</div>
    ${asrPanel()}`;
  bindAsrPanel();
}
function asrPanel() {
  if (!SR) return `<p class="note">В этом браузере нет распознавания речи — работает режим секундомера.<br><span class="uz">Bu brauzer nutqni tanib ololmaydi — sekundomer rejimi ishlaydi.</span></p>`;
  return `<div class="panel asr-panel">
    <label class="asr-toggle"><input type="checkbox" id="asr" ${asrAllowed() ? 'checked' : ''}>
      <span><b>Автоматическая проверка чтения</b> (для взрослых)<br>
      <small>Голос ребёнка во время чтения обрабатывает сервис распознавания речи браузера (Google или Apple). На сайте запись не сохраняется. Включайте с согласия родителей.</small></span></label>
  </div>`;
}
function bindAsrPanel() {
  const cb = document.getElementById('asr');
  if (!cb) return;
  cb.onchange = () => {
    if (cb.checked && !confirm('Включить автоматическую проверку? Голос будет обрабатываться сервисом распознавания речи Google/Apple. Согласие родителей получено?')) { cb.checked = false; return; }
    try { localStorage.setItem(ASR_KEY, cb.checked ? '1' : '0'); } catch (e) {}
  };
}

function pageReadCheck(id) {
  if (!id) return pageReadCheckList();
  const item = findBy(CONTENT.reading, id);
  const text = item.lines.join(' ');
  const shown = text.split(/\s+/).filter(w => rcNorm(w));
  const ref = shown.map(rcNorm);
  const auto = !!SR && asrAllowed();
  const myGen = pageGen;
  let t0 = 0, timer = null, finals = [], interim = '', confs = [], running = false, stopping = false;

  app.innerHTML = header('Читаем вслух: ' + item.title, '#/readcheck', "Ovoz chiqarib o'qiymiz") +
    hint(auto ? 'Нажми «Начать» и читай вслух. Компьютер слушает и отмечает слова.' : 'Нажми «Начать», прочитай текст вслух и нажми «Стоп».',
      auto ? "«Boshlash»ni bos va ovoz chiqarib o'qi. Kompyuter tinglab, so'zlarni belgilaydi." : "«Boshlash»ni bos, matnni o'qi va «To'xta»ni bos.") + `
    <div class="panel rc-text" id="rctext">${shown.map((w, i) => `<span class="rcw" data-i="${i}">${w}</span>`).join(' ')}</div>
    <div class="rc-bar"><span class="rc-time" id="rctime">0:00</span><span class="rc-mode">${auto ? '🤖 авто-проверка' : '⏱️ секундомер'}</span></div>
    <div class="row"><button class="btn" id="rcgo">▶️ Начать</button></div>
    <p class="feedback" id="fb"></p>
    <div id="rcres"></div>`;
  const go = document.getElementById('rcgo'), fb = document.getElementById('fb');
  const tick = () => { const s = Math.floor((Date.now() - t0) / 1000); document.getElementById('rctime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const heard = () => rcWords([...finals, interim].join(' '));
  function paintLive() {
    const { res } = alignReading(ref, heard());
    // зелёным — только слова до последнего узнанного (дальше ребёнок ещё не дочитал)
    const last = res.map(r => r.st).lastIndexOf('ok');
    app.querySelectorAll('.rcw').forEach((s, i) => s.className = 'rcw' + (i <= last && res[i].st === 'ok' ? ' ok' : ''));
    if (last === ref.length - 1 && finals.length && !stopping) { stopping = true; later(finish, 1200); }
  }
  function start() {
    stopAudio();
    t0 = Date.now(); running = true; stopping = false; finals = []; interim = ''; confs = [];
    timer = setInterval(() => { if (myGen !== pageGen) return clearInterval(timer); tick(); }, 250);
    go.innerHTML = '⏹️ Стоп'; go.onclick = finish;
    document.getElementById('rcres').innerHTML = '';
    app.querySelectorAll('.rcw').forEach(s => s.className = 'rcw');
    if (!auto) return;
    const listen = () => {
      const r = new SR();
      r.lang = 'ru-RU'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
      r.onresult = e => {
        interim = '';
        for (let k = e.resultIndex; k < e.results.length; k++) {
          const x = e.results[k];
          if (x.isFinal) { finals.push(x[0].transcript); if (x[0].confidence > 0) confs.push(x[0].confidence); }
          else interim += ' ' + x[0].transcript;
        }
        if (myGen === pageGen) paintLive();
      };
      r.onerror = e => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { fb.textContent = 'Нет доступа к микрофону. Разреши его в браузере.'; finish(true); }
        else if (e.error === 'network') { fb.textContent = 'Для авто-проверки нужен интернет. Время всё равно считается.'; }
      };
      // Android останавливает распознавание после паузы — запускаем снова, пока ребёнок читает
      r.onend = () => { if (activeRec === r && running && myGen === pageGen) { interim && finals.push(interim); interim = ''; listen(); } };
      activeRec = r;
      try { r.start(); } catch (e) {}
    };
    listen();
  }
  function finish(cancel) {
    if (!running) return;
    running = false; clearInterval(timer);
    const r = activeRec; activeRec = null; if (r) try { r.stop(); } catch (e) {}
    go.innerHTML = '🔁 Ещё раз'; go.onclick = start;
    if (cancel === true) return;
    const secs = Math.max(1, (Date.now() - t0) / 1000);
    if (interim) finals.push(interim);
    // быстрее 200 слов в минуту ребёнок 2–4 класса не читает — значит, «Стоп» нажали случайно
    if (secs < ref.length * 0.3) {
      fb.textContent = 'Слишком быстро! Прочитай весь текст и потом нажми «Стоп».'; fb.className = 'feedback';
      app.querySelectorAll('.rcw').forEach(x => x.className = 'rcw');
      return;
    }
    fb.textContent = '';
    const hyp = heard();
    const now = { d: today(), id: item.id, title: item.title, secs: Math.round(secs) };
    let html;
    if (auto && hyp.length) {
      const { res, extra } = alignReading(ref, hyp);
      const ok = res.filter(x => x.st === 'ok').length, miss = res.filter(x => x.st === 'miss').length, sub = res.filter(x => x.st === 'sub').length;
      now.wpm = Math.round(ok / (secs / 60)); now.acc = ok / ref.length;
      const conf = confs.length ? Math.round(confs.reduce((a, b) => a + b, 0) / confs.length * 100) : null;
      app.querySelectorAll('.rcw').forEach((s, i) => {
        s.className = 'rcw ' + res[i].st;
        s.title = res[i].st === 'sub' ? 'Услышано: ' + res[i].heard : res[i].st === 'miss' ? 'Пропущено' : '';
      });
      html = `<div class="stats rc-stats">
          <div class="stat"><span>⚡</span><b>${now.wpm}</b><small>слов в минуту</small></div>
          <div class="stat"><span>🎯</span><b>${Math.round(now.acc * 100)}%</b><small>верно (${ok} из ${ref.length})</small></div>
        </div>
        <div class="panel rc-legend">
          <span class="rcw ok">верно</span> ${ok} · <span class="rcw sub">замена</span> ${sub} · <span class="rcw miss">пропуск</span> ${miss} · лишние слова/повторы: ${extra}
          <p class="note">Время: ${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')}${conf !== null ? ` · уверенность распознавания: ${conf}%` : ''}.<br>
          Компьютер может ошибаться, особенно с детским голосом и акцентом. Это подсказка, а не оценка — спорное пусть проверит учитель.</p>
        </div>`;
      recordResult('readcheck:' + item.id, now.acc);
    } else {
      now.wpm = Math.round(ref.length / (secs / 60));
      html = `<div class="stats rc-stats">
          <div class="stat"><span>⚡</span><b>${now.wpm}</b><small>слов в минуту</small></div>
          <div class="stat"><span>⏱️</span><b>${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')}</b><small>время</small></div>
        </div>${auto ? '<p class="note">Слова не распознаны — посчитано только время.</p>' : ''}`;
      recordResult('readcheck:' + item.id, 1);
    }
    markDone('readcheck:' + item.id);
    const reads = progress.reads || (progress.reads = []);
    reads.push(now); if (reads.length > 60) reads.splice(0, reads.length - 60);
    addStars(1);
    const prev = reads.filter(x => x.id === item.id).slice(-2, -1)[0];
    document.getElementById('rcres').innerHTML = html +
      (window.__hwReturn ? `<div class="row"><a class="btn btn-hw" href="${window.__hwReturn}">📌 К домашнему заданию</a></div>` : '') +
      (prev ? `<p class="feedback ${now.wpm >= prev.wpm ? 'good' : ''}">${now.wpm > prev.wpm ? `Быстрее, чем в прошлый раз (${prev.wpm})! ⭐` : `В прошлый раз: ${prev.wpm} слов в минуту.`}</p>` : '');
  }
  go.onclick = start;
}

Object.assign(EXTRA_ROUTES, { readcheck: pageReadCheck });
