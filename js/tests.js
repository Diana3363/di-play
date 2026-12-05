// ===== Di.Play — тесты, которые создаёт учитель (без сервера) =====
// Учитель пишет свои вопросы → получает ссылку → ученики проходят тест → присылают код DH1-…
// Тест целиком хранится в самой ссылке (сжатый), поэтому сервер не нужен.

const TEST_STORE = 'diplay-teacher-tests';

async function testPack(obj) {
  let bytes = new TextEncoder().encode(JSON.stringify(obj));
  let flag = 'r';
  if (window.CompressionStream) {
    try {
      const z = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
      if (z.length < bytes.length) { bytes = z; flag = 'z'; }
    } catch (e) {}
  }
  return flag + b64u(bytes);
}
async function testUnpack(code) {
  const flag = code[0];
  let bytes = unb64u(code.slice(1));
  if (flag === 'z') {
    if (!window.DecompressionStream) throw new Error('Браузер устарел — обновите его или откройте в Chrome');
    bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  } else if (flag !== 'r') throw new Error('Ссылка повреждена');
  const t = JSON.parse(new TextDecoder().decode(bytes));
  if (!t || !Array.isArray(t.q) || !t.q.length) throw new Error('В тесте нет вопросов');
  return { ...t, code };
}
const testHw = t => ({ id: t.i.match(/../g).map(h => parseInt(h, 16)), idHex: t.i, start: t.d, keys: ['test:' + t.i] });
// Вопросы теста → формат общего движка runQuiz
function testQuestions(t) {
  return t.q.map(q => {
    const base = { e: q.e || undefined };
    if (q.k === 'tf') return { ...base, t: 'tf', q: q.l ? '' : q.x, s: q.l ? q.x : undefined, c: !!q.c };
    const ans = q.a.filter(a => a.trim());
    const okText = q.a[q.c];
    const shuffled = shuffle(ans);
    if (q.k === 'gap') return { ...base, t: 'gap', q: q.x, a: shuffled, c: shuffled.indexOf(okText) };
    return { ...base, t: 'choice', q: q.l ? '' : q.x, s: q.l ? q.x : undefined, a: shuffled, c: shuffled.indexOf(okText) };
  });
}

// ---------- Ученик ----------
async function pageTest(code) {
  const g = pageGen;
  let t;
  try { t = await testUnpack(code || ''); } catch (e) {
    if (g !== pageGen) return;
    app.innerHTML = header('Тест', '#/', 'Test') + `<p class="feedback">${e.message}. Попросите учителя прислать ссылку ещё раз.</p>`;
    return;
  }
  if (g !== pageGen) return;
  const my = progress.tests || (progress.tests = {});
  if (!my[t.i]) { my[t.i] = code; saveProgress(); }
  const hw = testHw(t);
  const v = hwTaskScore(hw, hw.keys[0]);
  app.innerHTML = header('Тест от учителя', '#/', "O'qituvchidan test") + `
    <div class="panel hw-head">
      <h2>📝 ${escapeHtml(t.t || 'Тест')}</h2>
      <p>Вопросов: ${t.q.length}${t.u ? ` · <b>Сдать до: ${hwDay(t.u)}</b>` : ''}</p>
      ${v !== null ? `<p class="test-score">Твой результат: <b>${Math.round(v * 100)}%</b></p>` : ''}
    </div>
    <div class="row"><a class="btn" href="#/tgo/${code}">${v === null ? '▶️ Начать тест' : '🔁 Пройти ещё раз'}</a></div>
    ${v !== null ? `<div class="row"><button class="btn btn-light" id="tsend">📤 Отправить результат учителю</button></div><div id="tcode"></div>` : ''}`;
  const send = document.getElementById('tsend');
  if (send) send.onclick = () => {
    if (!progress.name) {
      const nm = prompt('Напиши своё имя и фамилию (Ism va familiyang):', '');
      if (!nm || !nm.trim()) return;
      progress.name = nm.trim().slice(0, 24); saveProgress();
    }
    const rc = hwResultCode(hw);
    document.getElementById('tcode').innerHTML = `<div class="panel"><p>👤 <b>${escapeHtml(progress.name)}</b> · ${Math.round(v * 100)}%</p>
      <textarea class="rep-code" readonly rows="3" id="tc">${rc}</textarea>
      <div class="row"><button class="btn" id="tcopy">📋 Копировать</button>
      ${navigator.share ? '<button class="btn btn-light" id="tshare">📤 Отправить</button>' : ''}</div><p class="feedback" id="fb"></p></div>`;
    document.getElementById('tcopy').onclick = async () => {
      try { await navigator.clipboard.writeText(rc); } catch (e) { const x = document.getElementById('tc'); x.select(); document.execCommand('copy'); }
      const f = document.getElementById('fb'); f.textContent = 'Код скопирован!'; f.className = 'feedback good';
    };
    const sh = document.getElementById('tshare');
    if (sh) sh.onclick = () => navigator.share({ title: 'Di.Play — тест', text: `${progress.name} · ${t.t}: ${rc}` }).catch(() => {});
  };
}
async function pageTestGo(code) {
  const g = pageGen;
  let t;
  try { t = await testUnpack(code || ''); } catch (e) { if (g === pageGen) location.hash = '#/t/' + code; return; }
  if (g !== pageGen) return;
  window.__hwReturn = null;
  runQuiz({ title: t.t || 'Тест', uz: "O'qituvchidan test", back: '#/t/' + code, again: '#/tgo/' + code, key: 'test:' + t.i,
    questions: testQuestions(t), home: ['#/t/' + code, 'К тесту'] });
}
function testBanner() {
  return Object.values(progress.tests || {}).map(code => {
    const i = Object.keys(progress.tests).find(k => progress.tests[k] === code);
    const s = (progress.scores || {})['test:' + i];
    return s ? '' : `<a class="lessons-banner hw-banner" href="#/t/${code}"><span>📝</span><div><b>Новый тест от учителя</b><small>Пройди тест · Testni bajar</small></div><i>→</i></a>`;
  }).join('');
}

// ---------- Учитель: конструктор ----------
let testDraft = null;
function newQuestion(k) {
  return k === 'tf' ? { k, x: '', c: true, e: '', l: false }
    : k === 'gap' ? { k, x: '', a: ['', '', ''], c: 0, e: '' }
    : { k: 'choice', x: '', a: ['', '', '', ''], c: 0, e: '', l: false };
}
function pageTestNew() {
  if (!testDraft) testDraft = { t: '', u: 0, q: [newQuestion('choice')] };
  const d = testDraft;
  const kindName = { choice: 'Выбор ответа', tf: 'Верно / неверно', gap: 'Вставь слово' };
  app.innerHTML = header('Новый тест', '#/teacher', 'Yangi test') +
    hint('Напишите вопросы. Ученики увидят их по одному, вопросы озвучиваются. Правильный ответ отметьте кружком.',
      "Savollarni yozing. To'g'ri javobni belgilang.") + `
    <div class="panel">
      <label for="tt">Название теста</label><input id="tt" maxlength="40" value="${escapeHtml(d.t)}" placeholder="Например: Цвета">
      <label for="tu">Сдать до (необязательно)</label><input id="tu" type="date">
    </div>
    <div id="tqs">${d.q.map((q, n) => `<div class="panel tq" data-n="${n}">
      <div class="tq-head"><b>${n + 1}. ${kindName[q.k]}</b><button class="t-del" data-del="${n}" title="Удалить вопрос">✕</button></div>
      <label>${q.k === 'gap' ? 'Предложение (пропуск — три подчёркивания ___)' : q.k === 'tf' ? 'Утверждение' : 'Вопрос'}</label>
      <input class="tq-x" value="${escapeHtml(q.x)}" placeholder="${q.k === 'gap' ? 'У меня ___ кот.' : q.k === 'tf' ? 'Снег белый.' : 'Какого цвета банан?'}">
      <label>Картинка-эмодзи (необязательно)</label><input class="tq-e" maxlength="8" value="${escapeHtml(q.e)}" placeholder="🍌">
      ${q.k !== 'gap' ? `<label class="hw-opt"><input type="checkbox" class="tq-l" ${q.l ? 'checked' : ''}> Только на слух (текст вопроса скрыт — аудирование)</label>` : ''}
      ${q.k === 'tf' ? `<div class="tq-tf"><label class="hw-opt"><input type="radio" name="tf${n}" value="1" ${q.c ? 'checked' : ''}> Верно</label>
        <label class="hw-opt"><input type="radio" name="tf${n}" value="0" ${q.c ? '' : 'checked'}> Неверно</label></div>`
        : `<label>Ответы (кружок — правильный)</label>${q.a.map((a, k) => `<div class="tq-a"><input type="radio" name="c${n}" value="${k}" ${q.c === k ? 'checked' : ''}>
          <input class="tq-ans" data-k="${k}" value="${escapeHtml(a)}" placeholder="${k === 0 ? 'жёлтый' : 'ответ ' + (k + 1)}"></div>`).join('')}`}
    </div>`).join('')}</div>
    <div class="row tq-add">
      <button class="btn btn-light" data-add="choice">➕ Выбор ответа</button>
      <button class="btn btn-light" data-add="tf">➕ Верно / неверно</button>
      <button class="btn btn-light" data-add="gap">➕ Вставь слово</button>
    </div>
    <div class="row"><button class="btn btn-light" id="tprev">👀 Попробовать</button><button class="btn" id="tmake">🔗 Создать ссылку</button></div>
    <p class="feedback" id="fb"></p><div id="tout"></div>`;
  if (d.u) document.getElementById('tu').value = new Date(d.u * 864e5).toISOString().slice(0, 10);
  // всё, что вводит учитель, сразу сохраняем в черновик
  document.getElementById('tt').oninput = e => d.t = e.target.value;
  document.getElementById('tu').onchange = e => { const v = e.target.value; d.u = v ? Math.floor(Date.UTC(...v.split('-').map((x, i) => i === 1 ? x - 1 : +x)) / 864e5) : 0; };
  app.querySelectorAll('.tq').forEach(box => {
    const q = d.q[+box.dataset.n];
    box.querySelector('.tq-x').oninput = e => q.x = e.target.value;
    box.querySelector('.tq-e').oninput = e => q.e = e.target.value.trim();
    const l = box.querySelector('.tq-l'); if (l) l.onchange = e => q.l = e.target.checked;
    box.querySelectorAll('.tq-ans').forEach(inp => inp.oninput = e => q.a[+inp.dataset.k] = e.target.value);
    box.querySelectorAll('input[type=radio]').forEach(r => r.onchange = () => { if (q.k === 'tf') q.c = r.value === '1'; else q.c = +r.value; });
  });
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { d.q.splice(+b.dataset.del, 1); if (!d.q.length) d.q.push(newQuestion('choice')); pageTestNew(); });
  app.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    if (d.q.length >= 25) return;
    d.q.push(newQuestion(b.dataset.add)); pageTestNew();
    const last = app.querySelectorAll('.tq'); last[last.length - 1].scrollIntoView({ behavior: 'smooth' });
  });
  const problems = () => {
    if (!d.t.trim()) return 'Напишите название теста.';
    for (const [n, q] of d.q.entries()) {
      if (!q.x.trim()) return `Вопрос ${n + 1}: напишите текст.`;
      if (q.k === 'gap' && !q.x.includes('___')) return `Вопрос ${n + 1}: поставьте пропуск ___ в предложении.`;
      if (q.k !== 'tf') {
        if (!q.a[q.c] || !q.a[q.c].trim()) return `Вопрос ${n + 1}: правильный ответ (с кружком) пустой.`;
        if (q.a.filter(a => a.trim()).length < 2) return `Вопрос ${n + 1}: нужно хотя бы 2 варианта ответа.`;
      }
    }
    return '';
  };
  const fb = document.getElementById('fb');
  document.getElementById('tprev').onclick = () => {
    const p = problems(); if (p) { fb.textContent = p; fb.className = 'feedback'; return; }
    runQuiz({ title: d.t + ' (проверка)', uz: '', back: '#/testnew', again: '#/testnew', key: 'test:preview', noSave: true,
      questions: testQuestions({ q: d.q }), home: ['#/testnew', 'К конструктору'] });
  };
  document.getElementById('tmake').onclick = async () => {
    const p = problems(); if (p) { fb.textContent = p; fb.className = 'feedback'; return; }
    const i = [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, '0')).join('');
    const clean = { i, d: today(), u: d.u || 0, t: d.t.trim().slice(0, 60),
      q: d.q.map(q => q.k === 'tf' ? { k: 'tf', x: q.x.trim(), c: q.c, e: q.e || undefined, l: q.l || undefined }
        : { k: q.k, x: q.x.trim(), a: q.a.map(a => a.trim()), c: q.c, e: q.e || undefined, l: q.l || undefined }) };
    const code = await testPack(clean);
    const link = location.href.split('#')[0].replace(/\?.*$/, '') + '#/t/' + code;
    const list = testTeacherList(); list.push(code); try { localStorage.setItem(TEST_STORE, JSON.stringify(list)); } catch (e) {}
    testDraft = null;
    fb.textContent = '';
    document.getElementById('tout').innerHTML = `<div class="panel"><p><b>Ссылка на тест для учеников:</b></p>
      <textarea class="rep-code" readonly rows="3" id="tlink">${link}</textarea>
      <div class="row"><button class="btn" id="tcp">📋 Копировать</button>
      ${navigator.share ? '<button class="btn btn-light" id="tsh">📤 Отправить</button>' : ''}
      <a class="btn btn-light" href="#/teacher">К результатам</a></div><p class="feedback" id="fb2"></p></div>`;
    document.getElementById('tcp').onclick = async () => {
      try { await navigator.clipboard.writeText(link); } catch (e) { const x = document.getElementById('tlink'); x.select(); document.execCommand('copy'); }
      const f = document.getElementById('fb2'); f.textContent = 'Ссылка скопирована!'; f.className = 'feedback good';
    };
    const sh = document.getElementById('tsh');
    if (sh) sh.onclick = () => navigator.share({ title: clean.t, text: `📝 Тест: ${clean.t} — Di.Play`, url: link }).catch(() => {});
    document.getElementById('tout').scrollIntoView({ behavior: 'smooth' });
  };
}
function testTeacherList() { try { return JSON.parse(localStorage.getItem(TEST_STORE) || '[]'); } catch (e) { return []; } }

// Раздел «Мои тесты» на странице учителя (заполняется асинхронно — тесты сжаты)
function testTeacherSection() {
  return `<h2 class="sub">Мои тесты</h2>
    <div class="row"><a class="btn" href="#/testnew">➕ Создать тест</a></div>
    <div id="ttlist"><p class="note">Загрузка…</p></div>`;
}
async function testTeacherBind() {
  const g = pageGen, box = document.getElementById('ttlist');
  if (!box) return;
  const tests = (await Promise.all(testTeacherList().map(c => testUnpack(c).catch(() => null)))).filter(Boolean).reverse();
  if (g !== pageGen) return;
  const res = hwResultsList().map(c => { try { return hwReadResult(c); } catch (e) { return null; } }).filter(Boolean);
  const cls = v => v >= 80 ? 'hw-hi' : v >= 50 ? 'hw-mid' : 'hw-lo';
  box.innerHTML = tests.length ? tests.map(t => {
    const rows = res.filter(r => r.idHex === t.i).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    const avg = rows.filter(r => r.scores[0] != null);
    return `<div class="panel hw-t"><h3>📝 ${escapeHtml(t.t)} <small>· ${t.q.length} вопр. · создан ${hwDay(t.d)}${t.u ? ' · до ' + hwDay(t.u) : ''} · сдали: ${rows.length}${avg.length ? ' · средний ' + Math.round(avg.reduce((a, r) => a + r.scores[0], 0) / avg.length) + '%' : ''}</small></h3>
      <button class="btn btn-light small-btn t-copy" data-code="${t.code}">🔗 Ссылка</button>
      ${rows.length ? `<div class="t-wrap"><table class="t-table"><thead><tr><th>Ученик</th><th>Дата</th><th>Результат</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${escapeHtml(r.name)}</td><td>${hwDay(r.day)}</td><td class="${r.scores[0] == null ? 'hw-no' : cls(r.scores[0])}">${r.scores[0] == null ? 'не пройден' : r.scores[0] + '%'}</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="note">Пока никто не прислал код.</p>'}</div>`;
  }).join('') : '<p class="note">Тестов пока нет.</p>';
  box.querySelectorAll('.t-copy').forEach(b => b.onclick = async () => {
    const link = location.href.split('#')[0].replace(/\?.*$/, '') + '#/t/' + b.dataset.code;
    try { await navigator.clipboard.writeText(link); b.textContent = '✅ Скопировано'; } catch (e) { prompt('Ссылка:', link); }
  });
}

Object.assign(EXTRA_ROUTES, { t: pageTest, tgo: pageTestGo, testnew: pageTestNew });
