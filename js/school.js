// ===== Di.Play — класс и группа, журнал учителя, проверка устных ответов,
//        «Слово из слогов», случайный ученик, страница «Об авторе» =====
// Всё по-прежнему без сервера: данные ученика уходят учителю только в коде отчёта (DP1-…).

// ---------- Класс и группа ученика ----------
function classFields() {
  return `<div class="cls-row">
    <label>Класс <span class="uz">Sinf</span><input id="pcls" maxlength="12" placeholder="2 «А»" value="${escapeHtml(progress.cls || '')}"></label>
    <label>Группа <span class="uz">Guruh</span><input id="pgrp" maxlength="12" placeholder="1" value="${escapeHtml(progress.grp || '')}"></label>
  </div>`;
}
function bindClassFields() {
  [['pcls', 'cls'], ['pgrp', 'grp']].forEach(([id, k]) => {
    const el = document.getElementById(id);
    if (el) el.oninput = () => { progress[k] = el.value.trim(); saveProgress(); };
  });
}

// ---------- Блок «B» кода отчёта ----------
// [66] класс, группа · по каждому заданию каталога: % последней попытки, ошибок, лучший % ·
// 4 недели: средний % и число заданий · чтение: последняя и лучшая скорость, попыток, пересказов
function reportExtraBytes(cat) {
  const p = progress, sc = p.scores || {}, t = today(), log = p.log || [];
  const str = s => { const b = [...new TextEncoder().encode(String(s || '').slice(0, 12))]; return [b.length, ...b]; };
  const pc = v => Math.max(0, Math.min(100, Math.round(v * 100)));
  const out = [66, ...str(p.cls), ...str(p.grp), cat.length];
  cat.forEach(c => {
    const s = sc[c.key];
    out.push(s ? pc(s.last) : 255, s && s.e !== undefined ? Math.min(254, s.e) : 255, s ? pc(s.best) : 255);
  });
  for (let w = 0; w < 4; w++) {
    const L = log.filter(l => l.d <= t - 7 * w && l.d > t - 7 * (w + 1));
    out.push(L.length ? Math.round(L.reduce((a, l) => a + l.p, 0) / L.length) : 255, Math.min(255, L.length));
  }
  const wpm = (p.reads || []).map(r => r.wpm || 0);
  out.push(Math.min(255, wpm.length ? wpm[wpm.length - 1] : 0), Math.min(255, wpm.length ? Math.max(...wpm) : 0), Math.min(255, wpm.length),
    Math.min(255, Object.keys(p.done || {}).filter(k => k.startsWith('retell:')).length));
  return out;
}
function readReportExtra(b, i, r) {
  const need = n => { if (i + n > b.length) throw new Error('short'); };
  const str = () => { need(1); const n = b[i++]; need(n); const s = new TextDecoder().decode(b.slice(i, i + n)); i += n; return s; };
  r.cls = str(); r.grp = str();
  need(1); const n = b[i++], cat = reportCatalog(); need(n * 3);
  r.scores = {};
  for (let k = 0; k < n; k++) {
    const p = b[i++], e = b[i++], best = b[i++];
    if (k < cat.length && p !== 255) r.scores[cat[k].key] = { p, e: e === 255 ? null : e, best };
  }
  need(8); r.weeks = [];
  for (let w = 0; w < 4; w++) { const p = b[i++], c = b[i++]; r.weeks.push({ p: p === 255 ? null : p, n: c }); }
  need(4); r.read = { last: b[i++], best: b[i++], n: b[i++], retell: b[i++] };
  return i;
}

// ---------- Подсчёты для учителя ----------
const pupilScores = r => Object.values(r.scores || {});
const pupilAvg = r => { const s = pupilScores(r); return s.length ? Math.round(s.reduce((a, x) => a + x.p, 0) / s.length) : null; };
const pupilErr = r => { const s = pupilScores(r).filter(x => x.e !== null); return s.length ? s.reduce((a, x) => a + x.e, 0) : null; };
const avgOf = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
const pctText = v => v === null || v === undefined ? '—' : v + '%';

// Фильтр по классу и группе (запоминается до закрытия вкладки)
function teacherFilter() { try { return JSON.parse(sessionStorage.getItem('diplay-tfilter') || '{}'); } catch (e) { return {}; } }
function teacherFilterRows(all) {
  const f = teacherFilter();
  return all.filter(r => (!f.cls || (r.cls || '') === f.cls) && (!f.grp || (r.grp || '') === f.grp));
}
function teacherFilterBar(all) {
  const f = teacherFilter();
  const roster = clsLoad().classes.filter(c => c.pupils.length);
  const cls = [...new Set([...all.map(r => r.cls || ''), ...roster.map(c => c.name)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru', { numeric: true }));
  const grp = [...new Set([...all.map(r => r.grp || ''), ...(roster.length ? ['1', '2'] : [])].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'));
  if (!cls.length && !grp.length) return '';
  const sel = (id, list, cur, label) => list.length ? `<label>${label} <select id="${id}"><option value="">все</option>${list.map(v =>
    `<option ${v === cur ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}</select></label>` : '';
  return `<div class="panel t-filter">${sel('fcls', cls, f.cls, 'Класс')}${sel('fgrp', grp, f.grp, 'Группа')}</div>`;
}

// Сводка: ученики, средний балл класса и групп, задания, ошибки
function teacherSummary(rows) {
  if (!rows.length) return '';
  const active = rows.filter(r => pupilScores(r).length || r.done.length);
  const avg = avgOf(rows.map(pupilAvg).filter(v => v !== null));
  const tasks = rows.reduce((a, r) => a + pupilScores(r).length, 0);
  const errs = rows.reduce((a, r) => a + (pupilErr(r) || 0), 0);
  const groups = [...new Set(rows.map(r => r.grp || '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'));
  return `<div class="stats t-sum">
      <div class="stat"><span>👧</span><b>${rows.length}</b><small>учеников</small></div>
      <div class="stat"><span>✅</span><b>${active.length}</b><small>выполняли задания</small></div>
      <div class="stat"><span>📊</span><b>${pctText(avg)}</b><small>средний балл</small></div>
      <div class="stat"><span>📝</span><b>${tasks}</b><small>заданий выполнено</small></div>
      <div class="stat"><span>❌</span><b>${errs}</b><small>ошибок</small></div>
    </div>
    ${groups.length > 1 ? `<p class="note t-groups">Средний балл по группам: ${groups.map(g =>
      `<b>${escapeHtml(g)}</b> — ${pctText(avgOf(rows.filter(r => r.grp === g).map(pupilAvg).filter(v => v !== null)))}`).join(' · ')}</p>` : ''}`;
}

// Самые сложные темы, динамика по неделям, электронный журнал
function teacherAnalytics(rows) {
  const withData = rows.filter(r => r.scores);
  if (!withData.length && boardJournal(teacherFilter()).length) return journalBlock(journalAll(rows));
  if (!withData.length) return rows.length ? '<p class="note">Баллы по заданиям, сложные темы и журнал появятся, когда ученики пришлют коды с новой версии сайта.</p>' : '';
  const cat = reportCatalog();
  // сложные темы
  const topics = cat.map(c => {
    const s = withData.map(r => r.scores[c.key]).filter(Boolean);
    const e = s.filter(x => x.e !== null).map(x => x.e);
    return { c, n: s.length, p: avgOf(s.map(x => x.p)), e: e.length ? Math.round(e.reduce((a, b) => a + b, 0) / e.length * 10) / 10 : null };
  }).filter(t => t.n).sort((a, b) => a.p - b.p || b.e - a.e);
  const hard = topics.filter(t => t.p < 100).slice(0, 5);
  // динамика: неделя 4 → 1 (последняя)
  const weekNames = ['3 недели назад', '2 недели назад', 'Прошлая неделя', 'Последняя неделя'];
  const weeks = [3, 2, 1, 0].map(w => ({ p: avgOf(withData.map(r => r.weeks[w].p).filter(v => v !== null)), n: withData.reduce((a, r) => a + r.weeks[w].n, 0) }));
  // журнал
  const jr = journalAll(rows);
  return `<h2 class="sub">Самые сложные темы</h2>
    ${hard.length ? `<div class="panel t-hard">${hard.map(t => `<div class="t-bar"><span>${escapeHtml(REPORT_GROUPS[t.c.group])}: <b>${escapeHtml(t.c.name)}</b>
        <small>${t.n} уч. · ошибок в среднем ${t.e === null ? '—' : t.e}</small></span>
        <i><em style="width:${t.p}%" class="${t.p < 60 ? 'low' : t.p < 80 ? 'mid' : ''}"></em></i><b>${t.p}%</b></div>`).join('')}</div>`
      : '<p class="note">Пока все выполненные задания решены на 100%.</p>'}
    <h2 class="sub">Динамика класса</h2>
    <div class="panel t-weeks">${weeks.map((w, k) => `<div class="t-week"><b>${pctText(w.p)}</b>
        <i><em style="height:${w.p || 0}%"></em></i><small>${weekNames[k]}<br>${w.n} заданий</small></div>`).join('')}</div>
    <p class="note">Средний балл за задания, выполненные в каждую из 4 недель до отчёта ученика.</p>
    ${journalBlock(jr)}`;
}
function journalAll(rows) { return [...journalRows(rows.filter(r => r.scores)), ...boardJournal(teacherFilter())]; }
function journalBlock(jr) {
  return `<details class="panel t-journal"><summary><b>📒 Электронный журнал</b> — ${jr.length} ${(n => n % 10 === 1 && n % 100 !== 11 ? 'запись' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'записи' : 'записей')(jr.length)}</summary>
      <div class="t-wrap"><table class="t-table"><thead><tr><th>№</th><th>Ученик</th><th>Класс</th><th>Раздел</th><th>Задание</th><th>Результат</th><th>Лучший</th><th>Ошибок</th></tr></thead>
      <tbody>${jr.map((j, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(j.name)}</td><td>${escapeHtml(j.cls)}</td><td>${escapeHtml(j.group)}</td><td>${escapeHtml(j.task)}</td>
        <td class="${j.p < 60 ? 't-warn' : ''}">${j.p}%</td><td>${j.best}%</td><td>${j.e === null ? '—' : j.e}</td></tr>`).join('')}</tbody></table></div>
      <div class="row"><button class="btn btn-light" id="jcsv">⬇️ Скачать журнал (Excel)</button></div></details>`;
}
function journalRows(rows) {
  const cat = reportCatalog(), out = [];
  rows.forEach(r => cat.forEach(c => { const s = r.scores && r.scores[c.key]; if (s) out.push({ name: r.name, cls: [r.cls, r.grp].filter(Boolean).join(' / '), group: REPORT_GROUPS[c.group], task: c.name, p: s.p, best: s.best, e: s.e }); }));
  return out;
}
function downloadCsv(name, head, lines) {
  const text = [...profileCsvLines(), head, ...lines].map(l => l.map(v => `"${String(v === null || v === undefined ? '' : v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Проверка учителем: чтение вслух, говорение, пересказ ----------
const CHECKS_KEY = 'diplay-teacher-checks';
const checksLoad = () => { try { return JSON.parse(localStorage.getItem(CHECKS_KEY) || '{}'); } catch (e) { return {}; } };
const checksSave = c => { try { localStorage.setItem(CHECKS_KEY, JSON.stringify(c)); } catch (e) {} };
const pupilKey = r => (r.cls || '') + '|' + r.name;
function oralItems(r) {
  const it = [];
  if (r.read && r.read.n) it.push({ id: 'read', name: '📖 Чтение вслух', val: `${r.read.last} слов/мин · лучший результат ${r.read.best} · попыток ${r.read.n}`, sig: r.read.n });
  if (r.speak) it.push({ id: 'speak', name: '🎤 Говорение (запись голоса)', val: `записей: ${r.speak}`, sig: r.speak });
  if (r.read && r.read.retell) it.push({ id: 'retell', name: '🗣️ Пересказ сказок', val: `пересказано сказок: ${r.read.retell}`, sig: r.read.retell });
  return it;
}
// ok — подтверждено, total — всего устных видов работы, pend — ждут проверки (новые или не проверенные)
function oralStatus(r) {
  const c = checksLoad()[pupilKey(r)] || {}, it = oralItems(r);
  let ok = 0, pend = 0;
  it.forEach(x => { const v = c[x.id]; if (v && v.sig === x.sig) { if (v.ok) ok++; } else pend++; });
  return { ok, total: it.length, pend };
}
function oralCell(r) {
  const s = oralStatus(r);
  if (!s.total) return '<span class="t-no">—</span>';
  return s.pend ? `<span class="t-pend">ждёт ${s.pend}</span>` : `<span class="t-yes">✓ ${s.ok}/${s.total}</span>`;
}
function oralCheckHtml(r) {
  const it = oralItems(r), c = checksLoad()[pupilKey(r)] || {};
  if (!it.length) return '<p class="t-no">Устных заданий и чтения вслух пока нет.</p>';
  return `<div class="oral"><h4>Проверка учителем <small>устные ответы и чтение сайт не может оценить сам</small></h4>
    ${it.map(x => { const v = c[x.id], fresh = v && v.sig === x.sig;
      return `<div class="oral-row ${fresh ? (v.ok ? 'ok' : 'no') : 'pend'}"><div><b>${x.name}</b><small>${x.val}</small>
          <small class="oral-st">${fresh ? (v.ok ? '✓ Подтверждено' : '✗ Не подтверждено — нужно повторить') + (v.mark ? ` · оценка ${v.mark}` : '') + ` · ${new Date(v.at).toLocaleDateString('ru-RU')}`
            : v ? '⏳ Есть новые попытки — проверьте ещё раз' : '⏳ Ждёт проверки'}</small></div>
        <div class="oral-btns"><select data-oral-mark="${x.id}" title="Оценка"><option value="">оценка</option>${[5, 4, 3, 2].map(m => `<option ${fresh && v.mark == m ? 'selected' : ''}>${m}</option>`).join('')}</select>
          <button class="btn small-btn" data-oral="${x.id}" data-ok="1">✓ Подтвердить</button>
          <button class="btn btn-light small-btn" data-oral="${x.id}" data-ok="0">✗ Повторить</button></div></div>`; }).join('')}</div>`;
}
function oralBind(r, rerender) {
  document.querySelectorAll('[data-oral]').forEach(b => b.onclick = () => {
    const id = b.dataset.oral, x = oralItems(r).find(i => i.id === id), all = checksLoad(), k = pupilKey(r);
    const mark = (document.querySelector(`[data-oral-mark="${id}"]`) || {}).value || '';
    all[k] = all[k] || {};
    all[k][id] = { ok: b.dataset.ok === '1', sig: x.sig, mark, at: Date.now() };
    checksSave(all); rerender();
  });
}

// ---------- Игра «Составь слово из слогов» ----------
const VOWELS_RU = 'аеёиоуыэюя';
// Деление на слоги для чтения. Согласные между гласными:
//  один — уходит к следующему слогу (ма-ма, се-мья); «й» остаётся слева (май-ка);
//  несколько — к следующему слогу уходит последний (кош-ка, маль-чик, порт-фель, солн-це),
//  а пара «шумный + р» уходит целиком (ви-но-град, сес-тра). «ь», «ъ» идут вместе со своим согласным.
function syllabify(word) {
  const ch = [...word.toLowerCase()];
  const vi = ch.map((c, i) => VOWELS_RU.includes(c) ? i : -1).filter(i => i >= 0);
  if (vi.length < 2) return [word.toLowerCase()];
  const cuts = [];
  for (let k = 0; k < vi.length - 1; k++) {
    const a = vi[k], b = vi[k + 1];
    const toks = [];   // начало каждого согласного (с его ь/ъ)
    for (let j = a + 1; j < b; j++) if (!'ьъ'.includes(ch[j])) toks.push(j);
    let right;
    if (!toks.length) right = 0;
    else if (toks.length === 1) right = ch[toks[0]] === 'й' ? 0 : 1;
    else {
      const t1 = toks[toks.length - 2], t2 = toks[toks.length - 1];
      const pair = 'бвгдзкпстфхжш'.includes(ch[t1]) && t2 === t1 + 1 && ch[t2] === 'р';
      right = pair ? 2 : 1;
      if (ch[toks[0]] === 'й') right = Math.min(right, toks.length - 1);
    }
    cuts.push(right ? toks[toks.length - right] : (toks.length ? b : a + 1));
  }
  const out = []; let s = 0;
  cuts.forEach(c => { out.push(ch.slice(s, c).join('')); s = c; });
  out.push(ch.slice(s).join(''));
  return out;
}
function syllWords() {
  const fixed = SYLL_WORDS.map(x => ({ s: x.s, e: x.e, w: x.s.join('') }));
  const more = ALL_WORDS.filter(w => /^[а-яё]+$/.test(w.w) && w.w.length <= 9)
    .map(w => ({ s: syllabify(w.w), e: w.e, w: w.w })).filter(x => x.s.length >= 2 && x.s.length <= 4);
  return [...fixed, ...more.filter(x => !fixed.some(f => f.w === x.w))];
}
function gameSylls() {
  const ROUNDS = 8, pool = syllWords();
  const qs = pick(pool, ROUNDS);
  let n = 0, correct = 0;
  function next() {
    if (n >= ROUNDS) {
      gamePlayed('sylls', correct / ROUNDS, { ok: correct, total: ROUNDS });
      app.innerHTML = header('Слово из слогов', '#/games') + finishScreen(correct >= 7 ? 3 : correct >= 5 ? 2 : 1, '#/sylls', `Правильно: ${correct} из ${ROUNDS}`);
      return;
    }
    const q = qs[n];
    const extra = pick(pool.filter(x => x.w !== q.w).flatMap(x => x.s).filter(s => !q.s.includes(s)), 1);
    const tiles = shuffle([...q.s, ...extra]);
    let pos = 0, missed = false;
    app.innerHTML = header('Слово из слогов', '#/games', "Bo'g'inlardan so'z") +
      `<div class="progress-bar"><i style="width:${n / ROUNDS * 100}%"></i></div>
      ${n === 0 ? hint('Посмотри на картинку и нажимай на слоги по порядку.', "Rasmga qara va bo'g'inlarni tartib bilan bos.") : ''}
      <div class="qbox"><button class="sy-pic" id="say" title="Послушать">${q.e}</button></div>
      <div class="sy-slots">${q.s.map((s, i) => `<span class="sy-slot" data-i="${i}"></span>`).join('<i>-</i>')}</div>
      <div class="sy-tiles">${tiles.map((s, i) => `<button class="sy-tile" data-s="${s}" data-k="${i}">${s}</button>`).join('')}</div>
      <p class="feedback" id="fb"></p>`;
    const fb = document.getElementById('fb');
    document.getElementById('say').onclick = () => speak(q.w);
    app.querySelectorAll('.sy-tile').forEach(b => b.onclick = () => {
      if (b.dataset.s === q.s[pos]) {
        speak(b.dataset.s, 0.7);
        b.disabled = true; b.classList.add('used');
        const slot = app.querySelector(`.sy-slot[data-i="${pos}"]`); slot.textContent = b.dataset.s; slot.classList.add('on');
        pos++;
        if (pos === q.s.length) {
          if (!missed) correct++;
          fb.textContent = praise() + ' ' + q.s.join('-'); fb.className = 'feedback good';
          app.querySelectorAll('.sy-tile').forEach(x => x.disabled = true);
          later(() => speak(q.w), 500);
          n++; later(next, 1800);
        }
      } else {
        missed = true; b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500);
        fb.textContent = pos === 0 ? 'Послушай слово ещё раз. С какого слога оно начинается?' : 'Не тот слог. Какой слог идёт дальше?';
        fb.className = 'feedback';
      }
    });
    later(() => speak(q.w), 300);
  }
  next();
}

// ---------- Случайный ученик (для доски) ----------
const PICK_KEY = 'diplay-pick-list';
function pickNamesFromClass() {
  const ro = rosterPupils(teacherFilter());
  if (ro.length) return sortPupils(ro.map(x => x.p)).map(fullName);
  return teacherFilterRows(teacherLoad().map(c => { try { return readReportCode(c); } catch (e) { return null; } }).filter(Boolean)).map(r => r.name); }
function pagePick() {
  let saved = ''; try { saved = localStorage.getItem(PICK_KEY) || ''; } catch (e) {}
  const fromClass = pickNamesFromClass();
  const list = () => document.getElementById('pk-list').value.split('\n').map(s => s.trim()).filter(Boolean);
  let left = [];
  app.innerHTML = header('Случайный ученик', '#/teacher', "Tasodifiy o'quvchi") + `
    <div class="pick-box"><div class="pick-name" id="pk-name">?</div><p class="note" id="pk-left"></p>
      <div class="row"><button class="btn pick-go" id="pk-go">🎲 Выбрать</button></div>
      <label class="pick-opt"><input type="checkbox" id="pk-norep" checked> Не повторять, пока не выберем всех</label></div>
    <details class="panel"><summary><b>Список учеников</b> — по одному в строке</summary>
      <textarea id="pk-list" class="rep-code" rows="8" placeholder="Алиев Али&#10;Каримова Малика">${escapeHtml(saved || fromClass.join('\n'))}</textarea>
      <div class="row">${fromClass.length ? `<button class="btn btn-light" id="pk-class">Взять из моего класса (${fromClass.length})</button>` : ''}</div>
      <p class="note">Список хранится только на этом устройстве.</p></details>`;
  const nameEl = document.getElementById('pk-name'), leftEl = document.getElementById('pk-left');
  const reset = () => { left = shuffle(list()); leftEl.textContent = left.length ? `Осталось: ${left.length}` : 'Добавьте имена учеников в список ниже.'; };
  reset();
  document.getElementById('pk-list').oninput = e => { try { localStorage.setItem(PICK_KEY, e.target.value); } catch (er) {} reset(); };
  const cb = document.getElementById('pk-class');
  if (cb) cb.onclick = () => { const ta = document.getElementById('pk-list'); ta.value = fromClass.join('\n'); ta.oninput({ target: ta }); };
  let busy = false;
  document.getElementById('pk-go').onclick = () => {
    const all = list();
    if (busy || !all.length) return;
    const norep = document.getElementById('pk-norep').checked;
    if (!left.length) left = shuffle(all);
    const chosen = norep ? left.pop() : all[Math.floor(Math.random() * all.length)];
    busy = true; nameEl.classList.remove('done');
    let k = 0;
    const tick = () => {
      if (k++ < 16) { nameEl.textContent = all[Math.floor(Math.random() * all.length)]; later(tick, 60 + k * 8); return; }
      nameEl.textContent = chosen; nameEl.classList.add('done'); busy = false;
      leftEl.textContent = norep ? (left.length ? `Осталось: ${left.length}` : 'Выбрали всех — начинаем заново.') : '';
      if (norep && !left.length) left = shuffle(all);
    };
    tick();
  };
}

// ---------- Об авторе проекта ----------
// Заполните поля — пустые поля на странице не показываются.
const ABOUT = {
  author: 'Искандарова Диана Дониёровна',
  role: 'Автор и инициатор проекта',
  school: 'Ургенчский государственный педагогический институт (УрДПИ)',
  direction: '13.00.01 — Теория педагогики. История педагогических учений',
  level: 'PhD (докторантура, самостоятельный соискатель)',
  city: 'Ургенч',
  contact: '+998 99 545-10-18',
};
function pageAbout() {
  const rows = [['Автор', ABOUT.author], ['', ABOUT.role], ['Учебное заведение', ABOUT.school], ['Направление', ABOUT.direction], ['Уровень обучения', ABOUT.level], ['Город', ABOUT.city], ['Телефон', ABOUT.contact]]
    .filter(([, v]) => v);
  app.innerHTML = header('Об авторе проекта', '#/', 'Loyiha muallifi haqida') + `
    <div class="panel priv about">
      <h3>🎓 Di.Play — авторский образовательный проект</h3>
      <p>Di.Play — бесплатная интерактивная платформа для изучения русского языка учениками 2 класса школ Узбекистана.
        Уроки построены по школьной программе, все задания озвучены, есть подсказки на узбекском языке.</p>
      <p class="uz">Di.Play — O'zbekiston maktablarining 2-sinf o'quvchilari uchun rus tilini o'rganish bo'yicha bepul interaktiv platforma.</p>
      ${rows.length ? `<dl class="about-dl">${rows.map(([k, v]) => `${k ? `<dt>${k}</dt>` : '<dt></dt>'}<dd>${escapeHtml(v)}</dd>`).join('')}</dl>` : ''}
      <p>Год создания: 2026 · Сайт работает без регистрации и не собирает данные детей.</p>
      <div class="row"><a class="btn btn-light" href="#/privacy">Конфиденциальность</a><a class="btn btn-light" href="#/credits">Авторы озвучки</a></div>
    </div>`;
}

Object.assign(EXTRA_ROUTES, { sylls: gameSylls, pick: pagePick, about: pageAbout });
