// ===== Di.Play — коды результатов для учителя (без сервера) =====
// Ученик получает короткий код со своими результатами и отправляет его учителю
// (например, в Telegram). Учитель вставляет коды на странице «Для учителя» —
// и видит таблицу класса. Данные хранятся только на устройствах ученика и учителя.
//
// ВАЖНО: в REPORT_CATALOG новые задания добавлять только В КОНЕЦ списков CONTENT,
// иначе старые коды прочитаются неправильно.

const REPORT_VER = 1;
const REPORT_EPOCH = Date.UTC(2026, 0, 1);
const REPORT_GAMES = ['pictures', 'build', 'fillword', 'memory', 'crossword', 'puzzle'];
const REPORT_GAME_NAMES = { pictures: 'Найди картинку', build: 'Собери слово', fillword: 'Филворд', memory: 'Найди пару', crossword: 'Кроссворд', puzzle: 'Пазл' };
const TEACHER_STORE = 'diplay-teacher-v1';

function reportCatalog() {
  return [
    ...CONTENT.grammar.map(g => ({ key: 'gram:' + g.id, group: 'gram', name: g.title })),
    ...CONTENT.reading.map(x => ({ key: 'read:' + x.id, group: 'read', name: x.title })),
    ...CONTENT.books.map(x => ({ key: 'book:' + x.id, group: 'book', name: x.title })),
    ...CONTENT.dialogs.map(x => ({ key: 'dialog:' + x.id, group: 'dialog', name: x.title })),
    { key: 'listen:words', group: 'listen', name: 'Слушай слова' },
    { key: 'listen:instr', group: 'listen', name: 'Слушай и выполняй' },
    { key: 'listen:sent', group: 'listen', name: 'Слушай предложения' },
    { key: 'write:letter', group: 'write', name: 'Вставь букву' },
    { key: 'write:dictation', group: 'write', name: 'Диктант' },
    { key: 'write:sentence', group: 'write', name: 'Составь предложение' },
  ];
}
const REPORT_GROUPS = { gram: 'Грамматика', read: 'Чтение', book: 'Аудиокниги', dialog: 'Диалоги', listen: 'Слушание', write: 'Письмо' };

// --- байты <-> base64url ---
const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
function reportSum(bytes) {   // простая контрольная сумма: защищает от опечаток и случайной правки
  let h = 0x811c9dc5;
  for (const b of [...bytes, 68, 80]) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return [(h >>> 8) & 255, h & 255];
}

function makeReportCode() {
  const p = progress, done = p.done || {};
  const cat = reportCatalog();
  const words = p.words || {};
  const u8 = v => Math.max(0, Math.min(255, v | 0));
  const u16 = v => { v = Math.max(0, Math.min(65535, v | 0)); return [v >> 8, v & 255]; };
  const day = Math.floor((Date.now() - REPORT_EPOCH) / 864e5);
  const keys = Object.keys(done);
  const bits = new Array(Math.ceil(cat.length / 8)).fill(0);
  cat.forEach((c, i) => { if (done[c.key]) bits[i >> 3] |= 1 << (i & 7); });
  const name = new TextEncoder().encode((p.name || '').slice(0, 24));
  const bytes = [
    REPORT_VER, ...u16(day), ...u16(p.stars),
    u8(p.letters.length), u8(keys.filter(k => k.startsWith('trace:')).length), ...u16(keys.filter(k => k.startsWith('speak:')).length),
    u8(Object.keys(words).length), u8(Object.values(words).filter(w => w.b >= 4).length),
    ...REPORT_GAMES.map(g => u8((p.games || {})[g] || 0)),
    u8(cat.length), ...bits,
    u8(name.length), ...name,
    ...reportActivityBytes(),
    ...reportExtraBytes(cat),
  ];
  return 'DP' + REPORT_VER + '-' + b64u([...bytes, ...reportSum(bytes)]);
}

function readReportCode(code) {
  const m = String(code).trim().match(/^DP(\d+)-([A-Za-z0-9_-]+)$/);
  if (!m) throw new Error('Это не код Di.Play');
  const all = unb64u(m[2]);
  const bytes = all.slice(0, -2), sum = all.slice(-2);
  const want = reportSum(bytes);
  if (sum[0] !== want[0] || sum[1] !== want[1]) throw new Error('Код повреждён — попросите ученика скопировать его ещё раз');
  if (bytes[0] !== 1) throw new Error('Код от новой версии сайта — обновите страницу');
  let i = 1;
  const u8 = () => bytes[i++];
  const u16 = () => (bytes[i++] << 8) | bytes[i++];
  const r = { day: u16(), stars: u16(), letters: u8(), trace: u8(), speak: u16(), wordsStarted: u8(), wordsLearned: u8(), games: {} };
  REPORT_GAMES.forEach(g => r.games[g] = u8());
  const n = u8(), cat = reportCatalog();
  const bits = bytes.slice(i, i + Math.ceil(n / 8)); i += Math.ceil(n / 8);
  r.done = cat.slice(0, n).filter((c, k) => bits[k >> 3] & (1 << (k & 7))).map(c => c.key);
  const len = u8();
  r.name = new TextDecoder().decode(bytes.slice(i, i + len)) || 'Без имени';
  r.date = new Date(REPORT_EPOCH + r.day * 864e5);
  i += len;
  // Дополнительный блок «A» — дни занятий (старые коды его не содержат, старые версии сайта его пропускают)
  if (bytes[i] === 65 && bytes.length >= i + 10) {
    i++;
    const base = REPORT_DAY0 + u16();
    const mask = ((u8() << 24) | (u8() << 16) | (u8() << 8) | u8()) >>> 0;
    const ago = u8(), week = u16();
    r.act = { base, days: [...Array(28)].map((_, k) => base - k).filter((d, k) => mask & (1 << k)),
      last: ago === 255 ? null : base - ago, weekStars: week };
  }
  // Блок «B» — класс, группа, баллы и ошибки по заданиям, динамика по неделям, чтение
  if (bytes[i] === 66) { try { i = readReportExtra(bytes, i + 1, r); } catch (e) {} }
  return r;
}
// Дни занятий за последние 28 дней (по календарю устройства ученика)
const REPORT_DAY0 = REPORT_EPOCH / 864e5;
function reportActivityBytes() {
  const a = progress.act || {}, t = today();
  let mask = 0;
  for (let k = 0; k < 28; k++) if (a[t - k] !== undefined) mask |= 1 << k;
  const days = Object.keys(a).map(Number).filter(d => d <= t);
  const last = days.length ? Math.max(...days) : null;
  const ago = last === null ? 255 : Math.min(254, t - last);
  let week = 0; for (let k = 0; k < 7; k++) week += a[t - k] || 0;
  const base = Math.max(0, t - REPORT_DAY0);
  mask >>>= 0;
  return [65, base >> 8, base & 255, (mask >>> 24) & 255, (mask >>> 16) & 255, (mask >>> 8) & 255, mask & 255, ago, Math.min(65535, week) >> 8, Math.min(65535, week) & 255];
}
// Для учителя: сколько дней занимался за N дней до отчёта, и когда последний раз
const actCount = (r, n) => r.act ? r.act.days.filter(d => d > r.act.base - n).length : null;
function actLastText(r) {
  if (!r.act) return '—';
  if (r.act.last === null) return 'не занимался';
  const ago = today() - r.act.last;
  return ago <= 0 ? 'сегодня' : ago === 1 ? 'вчера' : `${ago} дн. назад`;
}
function actStrip(r, n = 14) {
  if (!r.act) return '<span class="t-no">старый код</span>';
  return `<span class="act-strip" title="Последние ${n} дней до отчёта">${[...Array(n)].map((_, k) => {
    const d = r.act.base - (n - 1 - k);
    return `<i class="${r.act.days.includes(d) ? 'on' : ''}" title="${dayLabel(d)}"></i>`; }).join('')}</span>`;
}

// ---------- Страница ученика ----------
function pageReport() {
  if (!progress.name) {
    app.innerHTML = header('Отчёт для учителя', '#/progress', "O'qituvchi uchun hisobot") + `
      <div class="panel">
        <label for="rname">Напиши своё имя и фамилию <span class="uz">Ism va familiyangni yoz</span></label>
        <input id="rname" maxlength="24" placeholder="Например: Азиз Каримов">
        ${classFields()}
        <button class="btn" id="rgo">Дальше →</button>
      </div>`;
    bindClassFields();
    document.getElementById('rgo').onclick = () => {
      const v = document.getElementById('rname').value.trim();
      if (v) { progress.name = v; saveProgress(); pageReport(); }
    };
    return;
  }
  const code = makeReportCode();
  const r = readReportCode(code);
  const cat = reportCatalog();
  app.innerHTML = header('Отчёт для учителя', '#/progress', "O'qituvchi uchun hisobot") +
    hint('Скопируй код и отправь его учителю (например, в Telegram).', "Kodni nusxala va o'qituvchingga yubor (masalan, Telegramda).") + `
    <div class="panel report">
      <p class="rep-name">👤 <b>${escapeHtml(r.name)}</b>${r.cls ? ` · ${escapeHtml(r.cls)} класс` : ''}${r.grp ? ` · группа ${escapeHtml(r.grp)}` : ''} · ${r.date.toLocaleDateString('ru-RU')}</p>
      <div class="rep-chips">
        <span>⭐ ${r.stars}</span>${r.act ? `<span>📅 ${actCount(r, 7)} дн. за неделю</span>` : ''}<span>🔤 ${r.letters}/33</span><span>📚 ${r.wordsLearned} слов</span>
        ${Object.keys(REPORT_GROUPS).map(g => `<span>${REPORT_GROUPS[g]}: ${r.done.filter(k => k.startsWith(g + ':')).length}/${cat.filter(c => c.group === g).length}</span>`).join('')}
      </div>
      <textarea id="code" class="rep-code" readonly rows="3">${code}</textarea>
      <div class="row">
        <button class="btn" id="copy">📋 Копировать</button>
        ${navigator.share ? '<button class="btn btn-light" id="share">📤 Отправить</button>' : ''}
      </div>
      <p class="feedback" id="fb"></p>
      <div class="qr-box">${typeof QR !== 'undefined' ? QR.svg(teacherLink(code), 290) : ''}
        <p>📷 Покажи этот QR-код учителю — он наведёт камеру телефона, и результат добавится сам.<br><span class="uz">Bu QR-kodni o'qituvchingga ko'rsat — u telefon kamerasini to'g'rilasa, natija o'zi qo'shiladi.</span></p></div>
    </div>
    <p class="note">Имя или класс неверные? Исправь их в «Мои успехи».<br><span class="uz">Ism yoki sinf noto'g'rimi? «Natijalarim»da tuzat.</span></p>`;
  const ta = document.getElementById('code');
  document.getElementById('copy').onclick = async () => {
    try { await navigator.clipboard.writeText(code); } catch (e) { ta.select(); document.execCommand('copy'); }
    const fb = document.getElementById('fb'); fb.textContent = 'Код скопирован!'; fb.className = 'feedback good';
  };
  const sh = document.getElementById('share');
  if (sh) sh.onclick = () => navigator.share({ title: 'Di.Play — мои результаты', text: `${r.name}: ${code}` }).catch(() => {});
}
// Ссылка для учителя: открывает «Кабинет учителя» и сразу добавляет код (для QR)
const teacherLink = code => location.origin + location.pathname + '#/tadd/' + code;
function teacherAddFromLink(code) {
  try { if (!localStorage.getItem('diplay-role')) localStorage.setItem('diplay-role', 'teacher'); sessionStorage.setItem('diplay-pending-code', code || ''); } catch (e) {}
  location.replace('#/teacher');
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ---------- Страница учителя ----------
function teacherLoad() { try { return JSON.parse(localStorage.getItem(TEACHER_STORE) || '[]'); } catch (e) { return []; } }
function teacherSave(list) { try { localStorage.setItem(TEACHER_STORE, JSON.stringify(list)); } catch (e) {} }

function pageTeacher() {
  const list = teacherLoad();
  const allRows = list.map(code => { try { return { code, ...readReportCode(code) }; } catch (e) { return null; } }).filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  rosterApply(allRows);
  const rows = teacherFilterRows(allRows);
  const hasCls = rows.some(r => r.cls || r.grp);
  // Рейтинг класса: по умолчанию выключен (дети видят только свой прогресс). Включает учитель.
  let rating = false; try { rating = !!localStorage.getItem('diplay-teacher-rating'); } catch (e) {}
  if (rating) rows.sort((a, b) => b.stars - a.stars || b.wordsLearned - a.wordsLearned || a.name.localeCompare(b.name, 'ru'));
  const place = i => i > 0 && rows[i].stars === rows[i - 1].stars && rows[i].wordsLearned === rows[i - 1].wordsLearned ? place(i - 1) : i + 1;
  const medal = n => ['🥇', '🥈', '🥉'][n - 1] || n;
  const cat = reportCatalog();
  const cnt = (r, g) => r.done.filter(k => k.startsWith(g + ':')).length;
  const tot = g => cat.filter(c => c.group === g).length;
  app.innerHTML = header('Для учителя', '#/', "O'qituvchi uchun") +
    hint('Вставьте коды учеников — отчёты (DP1-…) и домашние задания (DH1-…), можно сразу несколько — и нажмите «Добавить». Или просто наведите камеру телефона на QR-код ученика — код добавится сам.',
      "O'quvchilar kodlarini qo'ying (bir nechtasini — har birini yangi qatordan) va «Qo'shish»ni bosing.") + `
    <div class="row t-top"><a class="btn" href="#/classes">👥 Мои классы и ученики</a><a class="btn" href="#/board">🧑‍🏫 Урок у доски</a><a class="btn btn-light" href="#/pick">🎲 Случайный ученик</a></div>
    <div class="panel">
      <textarea id="codes" class="rep-code" rows="4" placeholder="DP1-..."></textarea>
      <div class="row"><button class="btn" id="add">➕ Добавить</button></div>
      <p class="feedback" id="fb"></p>
    </div>
    ${rows.length > 1 ? `<label class="panel rating-sw"><input type="checkbox" id="rating" ${rating ? 'checked' : ''}><span><b>🏆 Рейтинг класса</b>
      <small>Места по звёздам и выученным словам. Видит только учитель на этом устройстве. Сравнивать детей вслух не советуем — хвалите каждого за личный рост.</small></span></label>` : ''}
    ${teacherFilterBar(allRows)}
    ${teacherSummary(rows)}
    <h2 class="sub">Мой класс: ${rows.length} ${rows.length === 1 ? 'ученик' : rows.length >= 2 && rows.length <= 4 ? 'ученика' : 'учеников'}</h2>
    ${rows.length ? `<div class="t-wrap"><table class="t-table">
      <thead><tr>${rating ? '<th>Место</th>' : ''}<th>Ученик</th>${hasCls ? '<th>Класс</th>' : ''}<th>Дата</th><th>Занимался (14 дней)</th><th>Последний раз</th><th>⭐</th><th>Буквы</th><th>Слова</th><th>Средний балл</th><th>Ошибок</th>
        ${Object.keys(REPORT_GROUPS).map(g => `<th>${REPORT_GROUPS[g]}</th>`).join('')}<th>Говорение</th><th>Игры</th><th>Проверено учителем</th><th></th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr>${rating ? `<td class="t-place">${medal(place(i))}</td>` : ''}
        <td><button class="t-name" data-i="${i}">${escapeHtml(r.name)}</button></td>${hasCls ? `<td>${escapeHtml([r.cls, r.grp].filter(Boolean).join(' / ') || '—')}</td>` : ''}
        <td>${r.date.toLocaleDateString('ru-RU')}</td><td>${actStrip(r)}${r.act ? ` <small>${actCount(r, 14)} из 14</small>` : ''}</td>
        <td class="${r.act && (r.act.last === null || today() - r.act.last >= 3) ? 't-warn' : ''}">${actLastText(r)}</td><td>${r.stars}</td><td>${r.letters}/33</td><td>${r.wordsLearned}</td>
        <td class="${pupilAvg(r) !== null && pupilAvg(r) < 60 ? 't-warn' : ''}">${pctText(pupilAvg(r))}</td><td>${pupilErr(r) === null ? '—' : pupilErr(r)}</td>
        ${Object.keys(REPORT_GROUPS).map(g => `<td>${cnt(r, g)}/${tot(g)}</td>`).join('')}
        <td>${r.speak}</td><td>${Object.values(r.games).reduce((a, b) => a + b, 0)}</td><td>${oralCell(r)}</td>
        <td><button class="t-del" data-code="${r.code}" title="Удалить">✕</button></td></tr>`).join('')}</tbody>
    </table></div>
    <div id="detail"></div>
    <div class="row"><button class="btn btn-light" id="csv">⬇️ Скачать таблицу (Excel)</button><a class="btn btn-light" href="#/pick">🎲 Случайный ученик</a></div>
    ${teacherAnalytics(rows)}` : `<p class="note">${allRows.length ? 'В этом классе или группе пока нет учеников.' : 'Пока нет кодов.'}</p>${teacherAnalytics(rows)}`}
    ${testTeacherSection()}
    ${hwTeacherSection()}
    <p class="note">Коды хранятся только на этом устройстве учителя.</p>`;
  hwTeacherBind();
  testTeacherBind();
  // Код пришёл по ссылке из QR — добавляем сразу
  let pend = ''; try { pend = sessionStorage.getItem('diplay-pending-code') || ''; sessionStorage.removeItem('diplay-pending-code'); } catch (e) {}
  if (pend) setTimeout(() => { const ta = document.getElementById('codes'); if (ta) { ta.value = pend; document.getElementById('add').click(); } }, 0);
  const rs = document.getElementById('rating');
  if (rs) rs.onchange = () => { try { rs.checked ? localStorage.setItem('diplay-teacher-rating', '1') : localStorage.removeItem('diplay-teacher-rating'); } catch (e) {} pageTeacher(); };

  document.getElementById('add').onclick = () => {
    const fb = document.getElementById('fb');
    const raw = document.getElementById('codes').value;
    const found = raw.match(/DP\d+-[A-Za-z0-9_-]+/g) || [];
    const [hwOk, hwBad, hwN] = hwAcceptCodes(raw);
    if (!found.length && !hwN) { fb.textContent = 'Код не найден. Коды начинаются с DP1- или DH1-'; fb.className = 'feedback'; return; }
    let cur = teacherLoad(), ok = 0, bad = [];
    for (const code of found) {
      try {
        const r = readReportCode(code);
        // один ученик — одна строка: оставляем самый свежий код
        cur = cur.filter(c => { try { const o = readReportCode(c); return !(o.name === r.name && (o.cls || '') === (r.cls || '') && o.day <= r.day); } catch (e) { return false; } });
        if (!cur.some(c => { try { const o = readReportCode(c); return o.name === r.name && (o.cls || '') === (r.cls || ''); } catch (e) { return false; } })) cur.push(code);
        ok++;
      } catch (e) { bad.push(e.message); }
    }
    teacherSave(cur); pageTeacher();
    const fb2 = document.getElementById('fb');
    bad.push(...hwBad);
    fb2.textContent = `Добавлено: ${ok + hwOk}` + (bad.length ? `. Ошибки: ${bad.join('; ')}` : '');
    fb2.className = 'feedback' + (bad.length ? '' : ' good');
  };
  app.querySelectorAll('.t-del').forEach(b => b.onclick = () => {
    const r = readReportCode(b.dataset.code);
    if (confirm(`Удалить ${r.name} из списка?`)) { teacherSave(teacherLoad().filter(c => c !== b.dataset.code)); pageTeacher(); }
  });
  app.querySelectorAll('.t-name').forEach(b => b.onclick = () => {
    const r = rows[+b.dataset.i];
    document.getElementById('detail').innerHTML = `<div class="panel t-detail"><h3>${escapeHtml(r.name)}${r.cls || r.grp ? ` <small>${escapeHtml([r.cls && r.cls + ' класс', r.grp && 'группа ' + r.grp].filter(Boolean).join(', '))}</small>` : ''}${pupilAvg(r) !== null ? ` · средний балл ${pupilAvg(r)}%` : ''}</h3>
      ${oralCheckHtml(r)}
      ${Object.keys(REPORT_GROUPS).map(g => `<p><b>${REPORT_GROUPS[g]}:</b> ${cat.filter(c => c.group === g).map(c =>
        `<span class="${r.done.includes(c.key) ? 't-yes' : 't-no'}">${r.done.includes(c.key) ? '✓' : '·'} ${escapeHtml(c.name)}${r.scores && r.scores[c.key] ? ` <b>${r.scores[c.key].p}%</b>${r.scores[c.key].e ? ` <small>(ошибок ${r.scores[c.key].e})</small>` : ''}` : ''}</span>`).join(' ')}</p>`).join('')}
      <p><b>Игры:</b> ${REPORT_GAMES.map(g => `${REPORT_GAME_NAMES[g]} — ${r.games[g]}`).join(', ')}</p>
      <p><b>Прописи:</b> ${r.trace} букв · <b>Слова:</b> начато ${r.wordsStarted}, выучено ${r.wordsLearned}</p>
      ${r.act ? `<p><b>Дни занятий:</b> за 7 дней — ${actCount(r, 7)}, за 28 дней — ${actCount(r, 28)} · звёзд за неделю: ${r.act.weekStars} · последний раз: ${actLastText(r)}</p>
        <div class="act-cal">${[...Array(28)].map((_, k) => { const d = r.act.base - 27 + k;
          return `<span class="${r.act.days.includes(d) ? 'on' : ''}">${dayLabel(d)}</span>`; }).join('')}</div>`
        : '<p class="t-no">Код старой версии — дни занятий не записаны. Попросите ученика прислать новый код.</p>'}</div>`;
    oralBind(r, () => { pageTeacher(); const nb = document.querySelector(`.t-name[data-i="${b.dataset.i}"]`); if (nb) nb.click(); });
    document.getElementById('detail').scrollIntoView({ behavior: 'smooth' });
  });
  const csv = document.getElementById('csv');
  if (csv) csv.onclick = () => {
    const head = [...(rating ? ['Место'] : []), 'Ученик', 'Класс', 'Группа', 'Дата', 'Дней за 7', 'Дней за 28', 'Последний раз', 'Звёзды', 'Буквы', 'Слов выучено', ...Object.values(REPORT_GROUPS), 'Говорение', 'Игры', 'Средний балл', 'Ошибок', 'Чтение (слов в минуту)', 'Проверено учителем'];
    // «3 из 5», а не «3/5»: Excel превращает дроби в даты
    const lines = rows.map((r, i) => [...(rating ? [place(i)] : []), r.name, r.cls || '', r.grp || '', r.date.toLocaleDateString('ru-RU'), r.act ? actCount(r, 7) : '', r.act ? actCount(r, 28) : '', r.act && r.act.last !== null ? new Date(r.act.last * 864e5).toLocaleDateString('ru-RU', { timeZone: 'UTC' }) : '', r.stars, r.letters, r.wordsLearned,
      ...Object.keys(REPORT_GROUPS).map(g => `${cnt(r, g)} из ${tot(g)}`), r.speak, Object.values(r.games).reduce((a, b) => a + b, 0),
      pupilAvg(r) === null ? '' : pupilAvg(r) + '%', pupilErr(r) === null ? '' : pupilErr(r), r.read && r.read.n ? r.read.last : '',
      (s => s.total ? `${s.ok} из ${s.total}` + (s.pend ? `, ждёт ${s.pend}` : '') : '')(oralStatus(r))]);
    const text = [...profileCsvLines(), head, ...lines].map(l => l.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
    a.download = 'diplay-class.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  ['fcls', 'fgrp'].forEach(id => { const el = document.getElementById(id); if (el) el.onchange = () => {
    const f = teacherFilter(); f[id === 'fcls' ? 'cls' : 'grp'] = el.value;
    try { sessionStorage.setItem('diplay-tfilter', JSON.stringify(f)); } catch (e) {} pageTeacher(); }; });
  const jc = document.getElementById('jcsv');
  if (jc) jc.onclick = () => downloadCsv('diplay-journal.csv', ['№', 'Ученик', 'Класс / группа', 'Раздел', 'Задание', 'Результат, %', 'Лучший, %', 'Ошибок'],
    journalAll(rows).map((j, i) => [i + 1, j.name, j.cls, j.group, j.task, j.p, j.best, j.e]));
}

Object.assign(EXTRA_ROUTES, { report: pageReport, teacher: pageTeacher, tadd: teacherAddFromLink });
