// ===== Di.Play — «Мои классы и ученики», загрузка списка из Excel, урок у доски, профиль учителя =====
// Без сервера: список классов, учеников и результаты у доски хранятся только на устройстве учителя.

const CLASSES_KEY = 'diplay-classes-v1';
function clsLoad() {
  try { const d = JSON.parse(localStorage.getItem(CLASSES_KEY) || 'null'); if (d) return { profile: {}, classes: [], board: [], ...d }; } catch (e) {}
  return { profile: {}, classes: [], board: [] };
}
function clsSave(d) { try { localStorage.setItem(CLASSES_KEY, JSON.stringify(d)); } catch (e) { alert('Не удалось сохранить: память браузера заполнена.'); } }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const normName = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
const normCls = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/класс/g, '').replace(/[«»"'“”„\s\-]/g, '');
const fullName = p => `${p.last} ${p.first}`.trim();
const sortPupils = list => list.slice().sort((a, b) => fullName(a).localeCompare(fullName(b), 'ru'));
const sortClasses = d => d.classes.sort((a, b) => a.name.localeCompare(b.name, 'ru', { numeric: true }));
function findClassByName(d, name) { const k = normCls(name); return d.classes.find(c => normCls(c.name) === k); }
function addClass(d, name) {
  let c = findClassByName(d, name);
  if (!c) { c = { id: uid(), name: String(name).trim(), pupils: [] }; d.classes.push(c); sortClasses(d); }
  return c;
}
const parseGrp = v => /2|втор|ikkinchi|ii/i.test(String(v || '')) ? 2 : 1;

// Связать коды отчётов с учениками из списка: класс и группа берутся из списка учителя
function rosterApply(rows) {
  const d = clsLoad();
  if (!d.classes.length) return;
  rows.forEach(r => {
    const nm = normName(r.name), cands = [];
    d.classes.forEach(c => c.pupils.forEach(p => { if (normName(p.last + ' ' + p.first) === nm || normName(p.first + ' ' + p.last) === nm) cands.push([c, p]); }));
    const m = cands.length === 1 ? cands[0] : cands.find(([c]) => r.cls && normCls(c.name) === normCls(r.cls));
    if (m) { r.cls = m[0].name; r.grp = String(m[1].grp); r.pid = m[1].id; }
  });
}
function reportRowsAll() {
  const rows = teacherLoad().map(code => { try { return { code, ...readReportCode(code) }; } catch (e) { return null; } }).filter(Boolean);
  rosterApply(rows);
  return rows;
}
// Ученики из списка с учётом фильтра класса и группы
function rosterPupils(f) {
  const d = clsLoad(), out = [];
  d.classes.forEach(c => { if (f.cls && c.name !== f.cls) return; c.pupils.forEach(p => { if (!f.grp || String(p.grp) === f.grp) out.push({ c, p }); }); });
  return out;
}

// Результаты у доски → строки электронного журнала (по ученику, заданию и дню)
function boardJournal(f) {
  const d = clsLoad(), byId = {}, out = {};
  d.classes.forEach(c => c.pupils.forEach(p => { byId[p.id] = { c, p }; }));
  d.board.forEach(b => {
    const x = byId[b.pid];
    if (!x || (f.cls && x.c.name !== f.cls) || (f.grp && String(x.p.grp) !== f.grp)) return;
    const k = b.pid + '|' + b.key + '|' + b.d;
    const o = out[k] || (out[k] = { name: fullName(x.p), cls: x.c.name + ' / ' + x.p.grp, group: 'У доски ' + dayLabel(b.d), task: b.task, ok: 0, n: 0, d: b.d });
    o.n++; if (b.ok) o.ok++;
  });
  return Object.values(out).sort((a, b) => a.name.localeCompare(b.name, 'ru') || a.d - b.d)
    .map(o => ({ ...o, p: Math.round(o.ok / o.n * 100), best: Math.round(o.ok / o.n * 100), e: o.n - o.ok }));
}
function profileCsvLines() {
  const p = clsLoad().profile || {};
  const name = [p.last, p.first, p.middle].filter(Boolean).join(' ');
  const lines = [];
  if (name) lines.push(['Учитель', name]);
  if (p.school) lines.push(['Школа', p.school]);
  if (p.region || p.city) lines.push(['Область, город / район', [p.region, p.city].filter(Boolean).join(', ')]);
  if (lines.length) lines.push(['']);
  return lines;
}

// ---------- Excel: шаблон (.xlsx) и чтение файла (.xlsx или .csv) ----------
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipStore(files, type) {
  const enc = new TextEncoder(), parts = [], central = [];
  let off = 0;
  files.forEach(f => {
    const name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [12, 0x21, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, name.length, 2]]
      .forEach(([o, v, s]) => s === 4 ? lh.setUint32(o, v, true) : lh.setUint16(o, v, true));
    parts.push(new Uint8Array(lh.buffer), name, data);
    const ch = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [14, 0x21, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, name.length, 2], [42, off, 4]]
      .forEach(([o, v, s]) => s === 4 ? ch.setUint32(o, v, true) : ch.setUint16(o, v, true));
    central.push(new Uint8Array(ch.buffer), name);
    off += 30 + name.length + data.length;
  });
  const cd = central.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cd, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type });
}
const xmlEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function xlsxBlob(rows, widths, sheet = 'Лист1') {
  const col = i => String.fromCharCode(65 + i);
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', RNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const sheetXml = `${head}<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, ri) =>
    `<row r="${ri + 1}">${r.map((v, ci) => v === '' || v === null || v === undefined ? '' : typeof v === 'number'
      ? `<c r="${col(ci)}${ri + 1}"><v>${v}</v></c>`
      : `<c r="${col(ci)}${ri + 1}" t="inlineStr"${ri === 0 ? ' s="1"' : ''}><is><t>${xmlEsc(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
  return zipStore([
    { name: '[Content_Types].xml', data: `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>` },
    { name: '_rels/.rels', data: `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RNS}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `${head}<workbook xmlns="${NS}" xmlns:r="${RNS}"><sheets><sheet name="${xmlEsc(sheet)}" sheetId="1" r:id="rId1"/></sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RNS}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${RNS}/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: `${head}<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>` },
    { name: 'xl/worksheets/sheet1.xml', data: sheetXml },
  ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
function saveBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function downloadTemplate(cls) {
  const rows = [['№', 'Фамилия', 'Имя', 'Класс', 'Группа']];
  for (let i = 1; i <= 40; i++) rows.push([i, '', '', i === 1 && cls ? cls : '', '']);
  saveBlob(xlsxBlob(rows, [6, 22, 18, 10, 10], 'Ученики'), 'diplay-shablon-uchenikov.xlsx');
}
async function unzipFiles(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf), dec = new TextDecoder();
  let e = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('Это не файл Excel (.xlsx).');
  const cnt = dv.getUint16(e + 10, true), files = {};
  let p = dv.getUint32(e + 16, true);
  for (let k = 0; k < cnt; k++) {
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true),
      xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), loff = dv.getUint32(p + 42, true);
    files[dec.decode(u8.subarray(p + 46, p + 46 + nlen))] = { method, csize, loff };
    p += 46 + nlen + xlen + clen;
  }
  const get = async name => {
    const f = files[name]; if (!f) return null;
    const start = f.loff + 30 + dv.getUint16(f.loff + 26, true) + dv.getUint16(f.loff + 28, true), data = u8.subarray(start, start + f.csize);
    if (f.method === 0) return dec.decode(data);
    if (f.method !== 8 || typeof DecompressionStream === 'undefined') throw new Error('Этот браузер не открывает .xlsx. Сохраните таблицу в Excel как «CSV» и загрузите её.');
    return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  return { names: Object.keys(files), get };
}
async function readXlsx(buf) {
  const z = await unzipFiles(buf), P = new DOMParser();
  const tags = (node, t) => [...node.getElementsByTagNameNS('*', t)];
  const ssXml = await z.get('xl/sharedStrings.xml');
  const ss = ssXml ? tags(P.parseFromString(ssXml, 'application/xml'), 'si').map(si => tags(si, 't').map(t => t.textContent).join('')) : [];
  const sheet = z.names.filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)))[0];
  if (!sheet) throw new Error('В файле нет листа с таблицей.');
  const doc = P.parseFromString(await z.get(sheet), 'application/xml');
  return tags(doc, 'row').map(row => {
    const r = [];
    tags(row, 'c').forEach(c => {
      const ref = (c.getAttribute('r') || '').replace(/\d+/g, '');
      const ci = ref ? ref.split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1 : r.length;
      const t = c.getAttribute('t'), v = tags(c, 'v')[0];
      r[ci] = t === 's' ? ss[+(v && v.textContent)] || '' : t === 'inlineStr' ? tags(c, 't').map(x => x.textContent).join('') : v ? v.textContent : '';
    });
    return Array.from(r, x => x === undefined ? '' : String(x).trim());
  });
}
function readCsv(buf) {
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { text = new TextDecoder('windows-1251').decode(buf); }
  text = text.replace(/^﻿/, '');
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  const first = lines[0] || '', sep = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  return lines.map(l => {
    const out = []; let cur = '', q = false;
    for (let i = 0; i < l.length; i++) {
      const ch = l[i];
      if (q) { if (ch === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === sep) { out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    out.push(cur.trim()); return out;
  });
}
// Строки таблицы → классы и ученики. Столбцы ищем по заголовкам: Фамилия, Имя, Класс, Группа.
function importPupils(rows, defClass) {
  const d = clsLoad(), res = { added: 0, updated: 0, skipped: 0, classes: new Set() };
  let hi = rows.findIndex(r => r.some(c => /фамил|familiya/i.test(c)) || r.some(c => /^имя$|^ism$/i.test(c)));
  let col = { num: 0, last: 1, first: 2, cls: 3, grp: 4 };
  if (hi >= 0) {
    const h = rows[hi].map(c => c.toLowerCase());
    const find = re => h.findIndex(c => re.test(c));
    col = { last: find(/фамил|familiya/), first: find(/^имя|имя|^ism/), cls: find(/класс|sinf/), grp: find(/групп|guruh/) };
    if (col.first === col.last) col.first = -1;
  }
  rows.slice(hi + 1).forEach(r => {
    let last = col.last >= 0 ? r[col.last] || '' : '', first = col.first >= 0 ? r[col.first] || '' : '';
    if (last && !first && last.includes(' ')) [last, first] = [last.split(' ')[0], last.split(' ').slice(1).join(' ')];
    if (!last && !first) return;
    if (/^\d+$/.test(last + first)) { res.skipped++; return; }
    const cname = (col.cls >= 0 && r[col.cls]) || defClass || 'Без класса';
    const c = addClass(d, cname); res.classes.add(c.name);
    const grp = parseGrp(col.grp >= 0 ? r[col.grp] : '');
    const ex = c.pupils.find(p => normName(fullName(p)) === normName(last + ' ' + first));
    if (ex) { if (ex.grp !== grp) { ex.grp = grp; res.updated++; } else res.skipped++; }
    else { c.pupils.push({ id: uid(), last, first, grp }); res.added++; }
  });
  clsSave(d);
  return res;
}
function excelBox(defClass) {
  return `<div class="panel xl-box"><h3>📥 Список учеников из Excel</h3>
    <p class="note">1. Скачайте шаблон. 2. Впишите фамилию, имя, класс и группу (1 или 2). 3. Загрузите файл — ученики появятся сами. Повторная загрузка не создаёт дублей.</p>
    <div class="row"><button class="btn btn-light" id="xl-tpl">⬇️ Скачать шаблон Excel</button>
      <label class="btn" for="xl-file">📤 Загрузить файл</label><input type="file" id="xl-file" accept=".xlsx,.csv" hidden></div>
    <p class="feedback" id="xl-fb"></p></div>`;
}
function excelBind(defClass, after) {
  document.getElementById('xl-tpl').onclick = () => downloadTemplate(defClass);
  document.getElementById('xl-file').onchange = async e => {
    const f = e.target.files[0], fb = document.getElementById('xl-fb');
    if (!f) return;
    try {
      const buf = await f.arrayBuffer();
      const rows = /\.csv$/i.test(f.name) ? readCsv(buf) : await readXlsx(buf);
      const r = importPupils(rows, defClass);
      after(`Добавлено учеников: ${r.added}` + (r.updated ? `, изменена группа: ${r.updated}` : '') + (r.skipped ? `, уже были в списке: ${r.skipped}` : '') +
        (r.classes.size ? `. Классы: ${[...r.classes].join(', ')}` : '. В файле не найдено учеников — проверьте столбцы «Фамилия» и «Имя».'));
    } catch (er) { fb.textContent = er.message || 'Не удалось прочитать файл.'; fb.className = 'feedback'; }
    e.target.value = '';
  };
}

// ---------- Страница «Мои классы и ученики» ----------
const REGIONS_UZ = ['Республика Каракалпакстан', 'Андижанская область', 'Бухарская область', 'Джизакская область', 'Кашкадарьинская область',
  'Навоийская область', 'Наманганская область', 'Самаркандская область', 'Сурхандарьинская область', 'Сырдарьинская область',
  'Ташкентская область', 'Ферганская область', 'Хорезмская область', 'город Ташкент'];
function pageClasses(msg) {
  const d = clsLoad(), p = d.profile || {}, reps = reportRowsAll();
  const pname = [p.last, p.first, p.middle].filter(Boolean).join(' ');
  const inp = (k, label, ph, opt) => `<label>${label}${opt ? ' <small>(необязательно)</small>' : ''}<input data-prof="${k}" maxlength="60" placeholder="${ph}" value="${escapeHtml(p[k] || '')}"></label>`;
  app.innerHTML = header('Мои классы и ученики', '#/teacher', "Sinflarim va o'quvchilarim") +
    hint('Создайте классы, разделите учеников на группы или загрузите список из Excel. Коды учеников сами привязываются к этому списку.',
      "Sinflarni yarating yoki ro'yxatni Excel'dan yuklang.") + `
    <details class="panel prof"${pname ? '' : ' open'}><summary><b>👤 Мой профиль</b> — ${pname ? escapeHtml(pname) : 'не заполнен'}</summary>
      <div class="prof-grid">${inp('last', 'Фамилия', 'Каримова')}${inp('first', 'Имя', 'Малика')}${inp('middle', 'Отчество', '', true)}
        <label>Область<select data-prof="region"><option value="">— выберите —</option>${REGIONS_UZ.map(r => `<option ${p.region === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
        ${inp('city', 'Город или район', 'Ургенч')}${inp('school', 'Школа (название и номер)', 'Школа № 12')}</div>
      <p class="note">Профиль хранится только на этом устройстве и подставляется в журнал и таблицы Excel.</p></details>
    <p class="feedback ${msg ? 'good' : ''}" id="cl-fb">${msg || ''}</p>
    ${d.classes.length ? `<div class="cl-cards">${d.classes.map(c => {
      const g1 = c.pupils.filter(x => x.grp === 1).length, g2 = c.pupils.filter(x => x.grp === 2).length;
      const sent = c.pupils.filter(x => reps.some(r => r.pid === x.id)).length;
      return `<a class="cl-card" href="#/class/${c.id}"><b>${escapeHtml(c.name)}</b><span>${c.pupils.length} учеников</span>
        <small>1 группа: ${g1} · 2 группа: ${g2}</small><small>прислали код: ${sent}</small></a>`; }).join('')}</div>`
      : '<p class="note">Классов пока нет — создайте класс или загрузите список из Excel.</p>'}
    <div class="panel"><h3>➕ Новый класс</h3><div class="add-row"><input id="cl-new" maxlength="12" placeholder="Например: 2 «А»"><button class="btn" id="cl-add">Создать</button></div></div>
    ${excelBox('')}
    <div class="row"><a class="btn" href="#/board">🧑‍🏫 Урок у доски</a><a class="btn btn-light" href="#/teacher">К результатам</a></div>`;
  app.querySelectorAll('[data-prof]').forEach(el => el.oninput = el.onchange = () => {
    const dd = clsLoad(); dd.profile = { ...dd.profile, [el.dataset.prof]: el.value.trim() }; clsSave(dd);
  });
  const add = () => {
    const v = document.getElementById('cl-new').value.trim();
    if (!v) return;
    const dd = clsLoad(); const c = addClass(dd, v); clsSave(dd); location.hash = '#/class/' + c.id;
  };
  document.getElementById('cl-add').onclick = add;
  document.getElementById('cl-new').onkeydown = e => { if (e.key === 'Enter') add(); };
  excelBind('', m => pageClasses(m));
}

// ---------- Страница одного класса ----------
function pageClass(id, msg) {
  const d = clsLoad(), c = d.classes.find(x => x.id === id);
  if (!c) { location.replace('#/classes'); return; }
  const reps = reportRowsAll();
  const repOf = p => reps.find(r => r.pid === p.id);
  const list = sortPupils(c.pupils);
  const groupTable = g => {
    const ps = list.filter(p => p.grp === g);
    return `<h2 class="sub">${g} группа <small>${ps.length} уч.</small></h2>
      ${ps.length ? `<div class="t-wrap"><table class="t-table cl-table"><thead><tr><th>№</th><th>Фамилия</th><th>Имя</th><th>Группа</th><th>Код отчёта</th><th></th></tr></thead><tbody>
      ${ps.map((p, i) => { const r = repOf(p); return `<tr><td>${i + 1}</td>
        <td><input data-edit="last" data-id="${p.id}" value="${escapeHtml(p.last)}" maxlength="30"></td>
        <td><input data-edit="first" data-id="${p.id}" value="${escapeHtml(p.first)}" maxlength="30"></td>
        <td><select data-edit="grp" data-id="${p.id}"><option ${p.grp === 1 ? 'selected' : ''}>1</option><option ${p.grp === 2 ? 'selected' : ''}>2</option></select></td>
        <td>${r ? `<span class="t-yes">✓ ${r.date.toLocaleDateString('ru-RU')}</span>${pupilAvg(r) !== null ? ` · ${pupilAvg(r)}%` : ''}` : '<span class="t-no">нет</span>'}</td>
        <td><button class="t-del" data-del="${p.id}" title="Удалить ученика">✕</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="note">В этой группе пока нет учеников.</p>'}`;
  };
  app.innerHTML = header(c.name + ' класс', '#/classes', 'Sinf') + `
    <div class="stats t-sum"><div class="stat"><span>👧</span><b>${c.pupils.length}</b><small>учеников</small></div>
      <div class="stat"><span>1️⃣</span><b>${c.pupils.filter(p => p.grp === 1).length}</b><small>в 1 группе</small></div>
      <div class="stat"><span>2️⃣</span><b>${c.pupils.filter(p => p.grp === 2).length}</b><small>во 2 группе</small></div>
      <div class="stat"><span>📨</span><b>${c.pupils.filter(p => repOf(p)).length}</b><small>прислали код</small></div></div>
    <div class="row"><a class="btn" href="#/board/${c.id}">🧑‍🏫 Урок у доски</a><button class="btn btn-light" id="cl-pick">🎲 Случайный ученик</button><button class="btn btn-light" id="cl-res">📊 Результаты класса</button></div>
    <div class="panel"><h3>➕ Добавить ученика</h3><div class="add-row">
      <input id="np-last" maxlength="30" placeholder="Фамилия"><input id="np-first" maxlength="30" placeholder="Имя">
      <select id="np-grp"><option value="1">1 группа</option><option value="2">2 группа</option></select><button class="btn" id="np-add">Добавить</button></div></div>
    <p class="feedback ${msg ? 'good' : ''}" id="np-fb">${msg || ''}</p>
    ${groupTable(1)}${groupTable(2)}
    ${excelBox(c.name)}
    <div class="row"><button class="btn btn-light" id="cl-ren">✏️ Переименовать класс</button><button class="btn btn-light" id="cl-del">🗑️ Удалить класс</button></div>`;
  const upd = fn => { const dd = clsLoad(), cc = dd.classes.find(x => x.id === id); fn(dd, cc); clsSave(dd); };
  document.getElementById('np-add').onclick = () => {
    const last = document.getElementById('np-last').value.trim(), first = document.getElementById('np-first').value.trim(), grp = +document.getElementById('np-grp').value;
    if (!last && !first) return;
    let dup = false;
    upd((dd, cc) => { dup = cc.pupils.some(p => normName(fullName(p)) === normName(last + ' ' + first)); if (!dup) cc.pupils.push({ id: uid(), last, first, grp }); });
    pageClass(id, dup ? 'Такой ученик уже есть в классе.' : `Добавлен: ${last} ${first}`);
    document.getElementById('np-last').focus();
  };
  app.querySelectorAll('[data-edit]').forEach(el => el.onchange = () => {
    upd((dd, cc) => { const p = cc.pupils.find(x => x.id === el.dataset.id); if (p) p[el.dataset.edit] = el.dataset.edit === 'grp' ? +el.value : el.value.trim(); });
    if (el.dataset.edit === 'grp') pageClass(id);
  });
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const p = c.pupils.find(x => x.id === b.dataset.del);
    if (p && confirm(`Удалить ученика ${fullName(p)} из класса? Его результаты у доски тоже не будут показываться.`)) { upd((dd, cc) => { cc.pupils = cc.pupils.filter(x => x.id !== p.id); }); pageClass(id); }
  });
  const toFilter = (to, grp) => { try { sessionStorage.setItem('diplay-tfilter', JSON.stringify({ cls: c.name, grp: grp || '' })); } catch (e) {} location.hash = to; };
  document.getElementById('cl-pick').onclick = () => toFilter('#/pick');
  document.getElementById('cl-res').onclick = () => toFilter('#/teacher');
  document.getElementById('cl-ren').onclick = () => {
    const v = (prompt('Новое название класса:', c.name) || '').trim();
    if (!v || v === c.name) return;
    if (findClassByName(d, v)) { alert('Класс с таким названием уже есть.'); return; }
    upd((dd, cc) => { cc.name = v; sortClasses(dd); }); pageClass(id);
  };
  document.getElementById('cl-del').onclick = () => {
    if (!confirm(`Удалить класс ${c.name} и список его учеников (${c.pupils.length})? Коды отчётов учеников останутся в кабинете учителя.`)) return;
    const dd = clsLoad(); dd.classes = dd.classes.filter(x => x.id !== id); clsSave(dd); location.hash = '#/classes';
  };
  excelBind(c.name, m => pageClass(id, m));
}

// ---------- Урок у доски ----------
// Учитель выбирает класс, группу, тему и задание. Задание открывается на весь экран,
// ученики отвечают по очереди, ответ проверяется сразу и записывается в электронный журнал.
function boardTask(l) {
  const [type, id] = l.split(':');
  if (type === 'gram') { const g = CONTENT.grammar.find(x => x.id === id); return g && { key: l, name: '✍️ ' + g.title, title: g.title, rule: [g.rule, g.ruleUz], qs: () => shuffle(g.items) }; }
  if (['read', 'book', 'dialog'].includes(type)) {
    const list = type === 'read' ? CONTENT.reading : type === 'book' ? CONTENT.books : CONTENT.dialogs, x = list.find(y => y.id === id);
    return x && x.questions && x.questions.length && { key: l, name: { read: '📖 ', book: '🎧 ', dialog: '💬 ' }[type] + x.title, title: x.title,
      lines: x.lines.map(z => typeof z === 'string' ? z : z.t), dialog: type === 'dialog', qs: () => x.questions.slice() };
  }
  return null;
}
function boardTopics() {
  return CURRICULUM.quarters.flatMap(q => q.topics.map((tp, ti) => ({ id: q.n + '-' + ti, q: q.n, title: tp.title, e: tp.e, tasks: tp.links.map(boardTask).filter(Boolean) })))
    .filter(t => t.tasks.length);
}
let BL = null;   // текущий урок у доски
function pageBoard(classId) {
  const d = clsLoad();
  if (!d.classes.length) {
    app.innerHTML = header('Урок у доски', '#/teacher', 'Doskada dars') + `<div class="panel priv"><h3>Сначала добавьте класс и учеников</h3>
      <p>На уроке у доски сайт вызывает учеников по очереди и записывает их ответы в журнал. Для этого нужен список класса.</p>
      <div class="row"><a class="btn" href="#/classes">👥 Мои классы и ученики</a></div></div>`;
    return;
  }
  const topics = boardTopics(), last = (() => { try { return JSON.parse(localStorage.getItem('diplay-board-last') || '{}'); } catch (e) { return {}; } })();
  const cid = classId || last.c || d.classes[0].id;
  app.innerHTML = header('Урок у доски', '#/teacher', 'Doskada dars') +
    hint('Выберите класс, группу и задание. Ученики будут отвечать по очереди — ответы проверятся сами и попадут в электронный журнал.',
      "Sinf, guruh va topshiriqni tanlang. O'quvchilar navbat bilan javob beradi.") + `
    <div class="panel bl-setup">
      <label>Класс<select id="bl-c">${d.classes.map(c => `<option value="${c.id}" ${c.id === cid ? 'selected' : ''}>${escapeHtml(c.name)} (${c.pupils.length})</option>`).join('')}</select></label>
      <label>Группа<select id="bl-g"><option value="all">Весь класс</option><option value="1" ${last.g === '1' ? 'selected' : ''}>1 группа</option><option value="2" ${last.g === '2' ? 'selected' : ''}>2 группа</option></select></label>
      <label>Тема урока<select id="bl-t">${[1, 2, 3, 4].map(q => `<optgroup label="${q}-я четверть">${topics.filter(t => t.q === q).map(t =>
        `<option value="${t.id}" ${t.id === last.t ? 'selected' : ''}>${t.e || ''} ${escapeHtml(t.title)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <label>Задание<select id="bl-k"></select></label>
      <label>Порядок<select id="bl-o"><option value="list">по списку</option><option value="rand" ${last.o === 'rand' ? 'selected' : ''}>случайно</option></select></label>
      <label class="bl-chk"><input type="checkbox" id="bl-big" checked> Крупный режим доски и весь экран</label>
    </div>
    <p class="feedback" id="bl-fb"></p>
    <div class="row"><button class="btn" id="bl-go">▶ Начать урок</button><a class="btn btn-light" href="#/classes">👥 Мои классы</a></div>`;
  const fillTasks = () => {
    const t = topics.find(x => x.id === document.getElementById('bl-t').value);
    document.getElementById('bl-k').innerHTML = t.tasks.map(k => `<option value="${k.key}" ${k.key === last.k ? 'selected' : ''}>${escapeHtml(k.name)}</option>`).join('');
  };
  document.getElementById('bl-t').onchange = fillTasks; fillTasks();
  document.getElementById('bl-go').onclick = () => {
    const dd = clsLoad(), c = dd.classes.find(x => x.id === document.getElementById('bl-c').value), g = document.getElementById('bl-g').value;
    const t = topics.find(x => x.id === document.getElementById('bl-t').value), task = t.tasks.find(k => k.key === document.getElementById('bl-k').value);
    let pupils = sortPupils(c.pupils.filter(p => g === 'all' || String(p.grp) === g));
    if (!pupils.length) { const fb = document.getElementById('bl-fb'); fb.textContent = 'В этой группе нет учеников. Добавьте их в «Мои классы».'; fb.className = 'feedback'; return; }
    const order = document.getElementById('bl-o').value;
    if (order === 'rand') pupils = shuffle(pupils);
    try { localStorage.setItem('diplay-board-last', JSON.stringify({ c: c.id, g, t: t.id, k: task.key, o: order })); } catch (e) {}
    if (document.getElementById('bl-big').checked && typeof setBoard === 'function') setBoard(true);
    BL = { c, g, task, pupils, i: 0, session: [] };
    if (task.lines) boardText(); else boardQuiz();
  };
}
function boardText() {
  const t = BL.task;
  app.innerHTML = header(t.title, '#/board') + `<div class="panel bl-text">${t.lines.map(l => `<p>${escapeHtml(l)}</p>`).join('')}</div>
    <div class="row"><button class="btn btn-light" id="bl-say">🔊 Послушать</button><button class="btn" id="bl-q">▶ К вопросам</button></div>`;
  document.getElementById('bl-say').onclick = async () => { const g = pageGen; for (const l of t.lines) { if (g !== pageGen || !(await playText(l))) return; await wait(250); } };
  document.getElementById('bl-q').onclick = () => { stopAudio(); boardQuiz(); };
}
function boardWho() {
  const p = BL.pupils[BL.i % BL.pupils.length];
  return `<div class="bl-who"><span>Отвечает</span><b>${escapeHtml(fullName(p))}</b>
    <small>${BL.c.name}${BL.g !== 'all' ? ' · ' + BL.g + ' группа' : ''} · ${BL.i % BL.pupils.length + 1} из ${BL.pupils.length}</small>
    <div class="bl-tools"><button class="btn btn-light small-btn" id="bl-skip" title="Ученика нет на уроке или отвечает другой">⏭ Другой ученик</button>
      <button class="btn btn-light small-btn" id="bl-full" title="Весь экран">⛶</button></div></div>`;
}
function boardBindWho() {
  const s = document.getElementById('bl-skip'); if (s) s.onclick = () => { BL.i++; const w = document.querySelector('.bl-who'); w.outerHTML = boardWho(); boardBindWho(); };
  const f = document.getElementById('bl-full'); if (f) f.onclick = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); };
}
function boardQuiz() {
  const t = BL.task;
  runQuiz({ title: t.title, back: '#/board', questions: t.qs(), rule: t.rule, pause: 1500, noSave: true, replay: t.dialog ? t.lines : null,
    banner: () => boardWho(), afterRender: boardBindWho,
    onAnswer: (n, ok) => {
      const p = BL.pupils[BL.i % BL.pupils.length], d = clsLoad();
      d.board.push({ d: today(), pid: p.id, key: t.key, task: t.title, ok });
      if (d.board.length > 5000) d.board.splice(0, d.board.length - 5000);
      clsSave(d);
      BL.session.push({ p, ok }); BL.i++;
    },
    onDone: () => boardSummary() });
}
function boardSummary() {
  const per = {};
  BL.session.forEach(x => { const o = per[x.p.id] || (per[x.p.id] = { p: x.p, ok: 0, n: 0 }); o.n++; if (x.ok) o.ok++; });
  const list = Object.values(per).sort((a, b) => fullName(a.p).localeCompare(fullName(b.p), 'ru'));
  const ok = BL.session.filter(x => x.ok).length;
  app.innerHTML = header('Итоги урока', '#/board', 'Dars natijalari') + `
    <div class="finish"><div class="big-emoji">🎉</div><h2>Класс ответил верно: ${ok} из ${BL.session.length}</h2><p class="uz">Barakalla!</p></div>
    <div class="t-wrap"><table class="t-table"><thead><tr><th>Ученик</th><th>Верно с первого раза</th><th>Ошибся</th></tr></thead><tbody>
      ${list.map(o => `<tr><td>${escapeHtml(fullName(o.p))}</td><td>${o.ok}</td><td class="${o.n - o.ok ? 't-warn' : ''}">${o.n - o.ok}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">✅ Результаты сохранены в электронный журнал (Кабинет учителя → Электронный журнал).</p>
    <div class="row"><button class="btn" id="bl-more">🔁 Ещё раз — следующие ученики</button><a class="btn btn-light" href="#/board">Другое задание</a><a class="btn btn-light" href="#/teacher">📒 К журналу</a>${document.body.classList.contains('board') ? '<button class="btn btn-light" id="bl-exit">Выйти из режима доски</button>' : ''}</div>`;
  document.getElementById('bl-more').onclick = () => { BL.session = []; boardQuiz(); };
  const ex = document.getElementById('bl-exit'); if (ex) ex.onclick = () => { setBoard(false); ex.remove(); };
}

Object.assign(EXTRA_ROUTES, { classes: () => pageClasses(), class: id => pageClass(id), board: id => pageBoard(id) });
