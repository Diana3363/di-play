// ===== Di.Play — домашние задания по ссылке (без сервера) =====
// Учитель выбирает задания → получает ссылку → отправляет классу (Telegram и т.п.).
// Ученик открывает ссылку, выполняет задания и отправляет учителю код результата (DH1-…).
// Учитель вставляет коды на странице «Для учителя» и видит таблицу: ученик × задание.
//
// ВАЖНО: порядок hwCatalog() должен только дополняться В КОНЕЦ — иначе старые ссылки сломаются.

const HW_STORE = 'diplay-teacher-hw';
const HW_RESULTS = 'diplay-teacher-hwres';

function hwCatalog() {
  return [
    ...reportCatalog(),
    ...CONTENT.reading.map(x => ({ key: 'readcheck:' + x.id, group: 'readcheck', name: 'Чтение вслух: ' + x.title })),
    ...REPORT_GAMES.map(g => ({ key: 'game:' + g, group: 'game', name: REPORT_GAME_NAMES[g] })),
  ];
}
const HW_GROUPS = { ...REPORT_GROUPS, readcheck: 'Чтение вслух (скорость)', game: 'Игры' };
function hwHref(key) {
  const [t, id] = key.split(':');
  return { gram: '#/gram/', read: '#/read/', book: '#/book/', dialog: '#/dialog/', listen: '#/listen/', write: '#/write/', readcheck: '#/readcheck/', game: '#/game/' }[t] + id;
}
const hwIcon = g => ({ gram: '✍️', read: '📖', book: '🎧', dialog: '💬', listen: '👂', write: '✏️', readcheck: '🎙️', game: '🎮' }[g] || '•');

// --- кодирование ссылки задания ---
function hwEncode(hw) {
  const cat = hwCatalog();
  const title = new TextEncoder().encode(hw.title.slice(0, 40));
  const u16 = v => [(v >> 8) & 255, v & 255];
  const bytes = [1, ...hw.id, ...u16(hw.start), ...u16(hw.due || 0), title.length, ...title,
    hw.keys.length, ...hw.keys.map(k => cat.findIndex(c => c.key === k))];
  return b64u([...bytes, ...reportSum(bytes)]);
}
function hwDecode(s) {
  const all = unb64u(s), bytes = all.slice(0, -2), sum = reportSum(bytes);
  if (all[all.length - 2] !== sum[0] || all[all.length - 1] !== sum[1]) throw new Error('Ссылка повреждена');
  if (bytes[0] !== 1) throw new Error('Обновите страницу');
  let i = 1;
  const id = [...bytes.slice(i, i + 4)]; i += 4;
  const start = (bytes[i] << 8) | bytes[i + 1]; i += 2;
  const due = (bytes[i] << 8) | bytes[i + 1]; i += 2;
  const tl = bytes[i++]; const title = new TextDecoder().decode(bytes.slice(i, i + tl)); i += tl;
  const n = bytes[i++], cat = hwCatalog();
  const keys = [...bytes.slice(i, i + n)].map(k => cat[k] && cat[k].key).filter(Boolean);
  return { id, idHex: id.map(b => b.toString(16).padStart(2, '0')).join(''), start, due, title, keys, code: s };
}
const hwDay = d => { const x = new Date(d * 864e5); return x.toLocaleDateString('ru-RU', { timeZone: 'UTC' }); };

// Результат задания учеником: попытка после выдачи задания
function hwTaskScore(hw, key) {
  const s = (progress.scores || {})[key];
  if (!s || s.d < hw.start) return null;
  return s.last;
}

// --- код результата ученика ---
function hwResultCode(hw) {
  if (!progress.sent) { progress.sent = true; saveProgress(); }
  const name = new TextEncoder().encode((progress.name || '').slice(0, 24));
  const day = today();
  const bytes = [1, ...hw.id, (day >> 8) & 255, day & 255, name.length, ...name, hw.keys.length,
    ...hw.keys.map(k => { const v = hwTaskScore(hw, k); return v === null ? 255 : Math.round(v * 100); })];
  return 'DH1-' + b64u([...bytes, ...reportSum(bytes)]);
}
function hwReadResult(code) {
  const m = String(code).trim().match(/^DH(\d+)-([A-Za-z0-9_-]+)$/);
  if (!m) throw new Error('Это не код задания');
  const all = unb64u(m[2]), bytes = all.slice(0, -2), sum = reportSum(bytes);
  if (all[all.length - 2] !== sum[0] || all[all.length - 1] !== sum[1]) throw new Error('Код повреждён — попросите ученика скопировать его ещё раз');
  let i = 1;
  const idHex = [...bytes.slice(i, i + 4)].map(b => b.toString(16).padStart(2, '0')).join(''); i += 4;
  const day = (bytes[i] << 8) | bytes[i + 1]; i += 2;
  const nl = bytes[i++]; const name = new TextDecoder().decode(bytes.slice(i, i + nl)) || 'Без имени'; i += nl;
  const n = bytes[i++];
  const scores = [...bytes.slice(i, i + n)].map(v => v === 255 ? null : v);
  return { idHex, day, name, scores, code };
}

// ---------- Ученик: страница задания ----------
function pageHomework(code) {
  let hw;
  try { hw = hwDecode(code || ''); } catch (e) {
    app.innerHTML = header('Домашнее задание', '#/', 'Uy vazifasi') + `<p class="feedback">${e.message}. Попросите учителя прислать ссылку ещё раз.</p>`;
    return;
  }
  // запоминаем задание на устройстве ученика, чтобы оно было на главной
  const my = progress.hw || (progress.hw = {});
  if (!my[hw.idHex]) { my[hw.idHex] = hw.code; saveProgress(); }
  window.__hwReturn = '#/hw/' + hw.code; window.__hwLabel = null;
  const cat = hwCatalog();
  const doneN = hw.keys.filter(k => hwTaskScore(hw, k) !== null).length;
  const late = hw.due && today() > hw.due;
  app.innerHTML = header('Домашнее задание', '#/', 'Uy vazifasi') + `
    <div class="panel hw-head">
      <h2>📌 ${escapeHtml(hw.title || 'Задание')}</h2>
      <p>Выдано: ${hwDay(hw.start)}${hw.due ? ` · <b class="${late ? 'hw-late' : ''}">Сдать до: ${hwDay(hw.due)}</b>` : ''}</p>
      <div class="progress-bar"><i style="width:${doneN / hw.keys.length * 100}%"></i></div>
      <p><b>Выполнено: ${doneN} из ${hw.keys.length}</b> <span class="uz">· Bajarildi</span></p>
    </div>
    <div class="hw-list">${hw.keys.map(k => {
      const c = cat.find(x => x.key === k), v = hwTaskScore(hw, k);
      return `<a class="hw-item ${v !== null ? 'done' : ''}" href="${hwHref(k)}"><span>${hwIcon(c.group)}</span><b>${escapeHtml(c.name)}</b>
        <i>${v === null ? 'Начать →' : Math.round(v * 100) + '%'}</i></a>`;
    }).join('')}</div>
    ${hint('Сделай все задания и отправь код учителю. Можно отправить и раньше.', "Barcha vazifalarni bajar va kodni o'qituvchiga yubor. Oldinroq ham yuborsang bo'ladi.")}
    <div class="row"><button class="btn" id="hwsend">📤 Отправить результат учителю</button></div>
    <div id="hwcode"></div>`;
  app.querySelectorAll('.hw-item').forEach(a => a.addEventListener('click', () => { window.__hwReturn = '#/hw/' + hw.code; window.__hwLabel = null; }));
  document.getElementById('hwsend').onclick = () => {
    if (!progress.name) {
      const v = prompt('Напиши своё имя и фамилию (Ism va familiyang):', '');
      if (!v || !v.trim()) return;
      progress.name = v.trim().slice(0, 24); saveProgress();
    }
    const rc = hwResultCode(hw);
    document.getElementById('hwcode').innerHTML = `<div class="panel">
      <p>👤 <b>${escapeHtml(progress.name)}</b> · ${doneN} из ${hw.keys.length}</p>
      <textarea class="rep-code" readonly rows="3" id="hwc">${rc}</textarea>
      <div class="row"><button class="btn" id="hwcopy">📋 Копировать</button>
      ${navigator.share ? '<button class="btn btn-light" id="hwshare">📤 Отправить</button>' : ''}</div>
      <p class="feedback" id="fb"></p>
      <div class="qr-box">${typeof QR !== 'undefined' ? QR.svg(teacherLink(rc), 230) : ''}
        <p>📷 Покажи этот QR-код учителю — он наведёт камеру телефона, и результат добавится сам.<br><span class="uz">Bu QR-kodni o'qituvchingga ko'rsat — u telefon kamerasini to'g'rilasa, natija o'zi qo'shiladi.</span></p></div></div>`;
    document.getElementById('hwcopy').onclick = async () => {
      try { await navigator.clipboard.writeText(rc); } catch (e) { const t = document.getElementById('hwc'); t.select(); document.execCommand('copy'); }
      const fb = document.getElementById('fb'); fb.textContent = 'Код скопирован!'; fb.className = 'feedback good';
    };
    const sh = document.getElementById('hwshare');
    if (sh) sh.onclick = () => navigator.share({ title: 'Di.Play — домашнее задание', text: `${progress.name} · ${hw.title}: ${rc}` }).catch(() => {});
  };
}
// Активные задания для главной страницы
function hwBanner() {
  const list = Object.values(progress.hw || {}).map(c => { try { return hwDecode(c); } catch (e) { return null; } }).filter(Boolean)
    .filter(h => !h.due || today() <= h.due + 7);
  return list.map(h => {
    const d = h.keys.filter(k => hwTaskScore(h, k) !== null).length;
    if (d === h.keys.length && h.due && today() > h.due) return '';
    return `<a class="lessons-banner hw-banner" href="#/hw/${h.code}"><span>📌</span><div><b>${escapeHtml(h.title || 'Домашнее задание')}</b>
      <small>Сделано ${d} из ${h.keys.length}${h.due ? ' · до ' + hwDay(h.due) : ''} · Uy vazifasi</small></div><i>→</i></a>`;
  }).join('');
}

// ---------- Учитель: создание задания ----------
function pageHomeworkNew() {
  const cat = hwCatalog();
  const groups = Object.keys(HW_GROUPS);
  app.innerHTML = header('Новое задание', '#/teacher', 'Yangi vazifa') +
    hint('Выберите задания, срок — и отправьте ссылку классу.', "Vazifalar va muddatni tanlang — havolani sinfga yuboring.") + `
    <div class="panel">
      <label for="hwt">Название</label>
      <input id="hwt" maxlength="40" placeholder="Например: Урок 21–22. В комнате">
      <label for="hwd">Сдать до (необязательно)</label>
      <input id="hwd" type="date">
    </div>
    <div class="hw-pick">${groups.map(g => `<details ${g === 'gram' ? 'open' : ''}><summary>${hwIcon(g)} ${HW_GROUPS[g]}</summary>
      ${cat.filter(c => c.group === g).map(c => `<label class="hw-opt"><input type="checkbox" value="${c.key}"> ${escapeHtml(c.name)}</label>`).join('')}</details>`).join('')}</div>
    <p class="hw-count" id="hwn">Выбрано: 0</p>
    <div class="row"><button class="btn" id="hwmake">🔗 Создать ссылку</button></div>
    <p class="feedback" id="fb"></p>
    <div id="hwout"></div>`;
  const boxes = [...app.querySelectorAll('.hw-opt input')];
  boxes.forEach(b => b.onchange = () => { document.getElementById('hwn').textContent = 'Выбрано: ' + boxes.filter(x => x.checked).length; });
  document.getElementById('hwmake').onclick = () => {
    const keys = boxes.filter(x => x.checked).map(x => x.value);
    const fb = document.getElementById('fb');
    if (!keys.length) { fb.textContent = 'Выберите хотя бы одно задание.'; fb.className = 'feedback'; return; }
    if (keys.length > 30) { fb.textContent = 'Не больше 30 заданий.'; fb.className = 'feedback'; return; }
    const dv = document.getElementById('hwd').value;
    const due = dv ? Math.floor(Date.UTC(...dv.split('-').map((v, i) => i === 1 ? v - 1 : +v)) / 864e5) : 0;
    const id = [...crypto.getRandomValues(new Uint8Array(4))];
    const hw = { id, start: today(), due, title: document.getElementById('hwt').value.trim() || 'Домашнее задание', keys };
    const code = hwEncode(hw);
    const link = location.href.split('#')[0].replace(/\?.*$/, '') + '#/hw/' + code;
    const list = hwTeacherList(); list.push(code); try { localStorage.setItem(HW_STORE, JSON.stringify(list)); } catch (e) {}
    fb.textContent = '';
    document.getElementById('hwout').innerHTML = `<div class="panel"><p><b>Ссылка для учеников:</b></p>
      <textarea class="rep-code" readonly rows="3" id="hwlink">${link}</textarea>
      <div class="row"><button class="btn" id="hwcp">📋 Копировать</button>
      ${navigator.share ? '<button class="btn btn-light" id="hwsh">📤 Отправить</button>' : ''}
      <a class="btn btn-light" href="#/teacher">К результатам</a></div><p class="feedback" id="fb2"></p></div>`;
    document.getElementById('hwcp').onclick = async () => {
      try { await navigator.clipboard.writeText(link); } catch (e) { const t = document.getElementById('hwlink'); t.select(); document.execCommand('copy'); }
      const f = document.getElementById('fb2'); f.textContent = 'Ссылка скопирована!'; f.className = 'feedback good';
    };
    const sh = document.getElementById('hwsh');
    if (sh) sh.onclick = () => navigator.share({ title: hw.title, text: `📌 ${hw.title} — Di.Play`, url: link }).catch(() => {});
  };
}
function hwTeacherList() { try { return JSON.parse(localStorage.getItem(HW_STORE) || '[]'); } catch (e) { return []; } }
function hwResultsList() { try { return JSON.parse(localStorage.getItem(HW_RESULTS) || '[]'); } catch (e) { return []; } }

// Принять коды DH1-… (вызывается со страницы учителя). Возвращает [принято, ошибки]
function hwAcceptCodes(text) {
  const found = String(text).match(/DH\d+-[A-Za-z0-9_-]+/g) || [];
  let cur = hwResultsList(), ok = 0; const bad = [];
  for (const code of found) {
    try {
      const r = hwReadResult(code);
      cur = cur.filter(c => { try { const o = hwReadResult(c); return !(o.idHex === r.idHex && o.name === r.name); } catch (e) { return false; } });
      cur.push(code); ok++;
    } catch (e) { bad.push(e.message); }
  }
  try { localStorage.setItem(HW_RESULTS, JSON.stringify(cur)); } catch (e) {}
  return [ok, bad, found.length];
}

// Раздел «Домашние задания» на странице учителя
function hwTeacherSection() {
  const hws = hwTeacherList().map(c => { try { return hwDecode(c); } catch (e) { return null; } }).filter(Boolean).reverse();
  const res = hwResultsList().map(c => { try { return hwReadResult(c); } catch (e) { return null; } }).filter(Boolean);
  const cat = hwCatalog();
  const cls = v => v === null ? 'hw-no' : v >= 80 ? 'hw-hi' : v >= 50 ? 'hw-mid' : 'hw-lo';
  return `<h2 class="sub">Домашние задания</h2>
    <div class="row"><a class="btn" href="#/hwnew">➕ Создать задание</a></div>
    ${hws.length ? hws.map(h => {
      const rows = res.filter(r => r.idHex === h.idHex).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
      return `<div class="panel hw-t"><h3>📌 ${escapeHtml(h.title)} <small>· выдано ${hwDay(h.start)}${h.due ? ' · до ' + hwDay(h.due) : ''} · сдали: ${rows.length}</small></h3>
        <button class="btn btn-light small-btn hw-copy" data-link="${h.code}">🔗 Ссылка</button>
        ${rows.length ? `<div class="t-wrap"><table class="t-table"><thead><tr><th>Ученик</th><th>Дата</th><th>Итог</th>
          ${h.keys.map((k, i) => `<th title="${escapeHtml(cat.find(c => c.key === k).name)}">${hwIcon(cat.find(c => c.key === k).group)} ${i + 1}</th>`).join('')}</tr></thead>
          <tbody>${rows.map(r => {
            const done = r.scores.filter(v => v !== null);
            const avg = done.length ? Math.round(done.reduce((a, b) => a + b, 0) / done.length) : 0;
            return `<tr><td>${escapeHtml(r.name)}</td><td>${hwDay(r.day)}</td><td><b>${done.length}/${h.keys.length}</b> · ${avg}%</td>
              ${h.keys.map((k, i) => `<td class="${cls(r.scores[i] ?? null)}">${r.scores[i] == null ? '—' : r.scores[i] + '%'}</td>`).join('')}</tr>`;
          }).join('')}</tbody></table></div>
          <p class="note">${h.keys.map((k, i) => `${i + 1} — ${escapeHtml(cat.find(c => c.key === k).name)}`).join(' · ')}</p>` : '<p class="note">Пока никто не прислал код.</p>'}
      </div>`;
    }).join('') : '<p class="note">Заданий пока нет.</p>'}`;
}
function hwTeacherBind() {
  app.querySelectorAll('.hw-copy').forEach(b => b.onclick = async () => {
    const link = location.href.split('#')[0].replace(/\?.*$/, '') + '#/hw/' + b.dataset.link;
    try { await navigator.clipboard.writeText(link); b.textContent = '✅ Скопировано'; } catch (e) { prompt('Ссылка:', link); }
  });
}

Object.assign(EXTRA_ROUTES, { hw: pageHomework, hwnew: pageHomeworkNew });
