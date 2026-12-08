// ===== Di.Play — история результатов и графики прогресса =====
// Всё хранится только на этом устройстве (progress.scores, progress.log, progress.hist, progress.reads).

// Результат задания: доля правильных ответов 0..1. Сохраняем лучший и последний результат.
// info (необязательно): { ok, total } — сколько верно из скольких, чтобы учитель видел число ошибок
function recordResult(key, pct, info) {
  pct = Math.max(0, Math.min(1, pct));
  const err = info && info.total ? Math.max(0, info.total - info.ok) : undefined;
  if (typeof markActive === 'function') markActive(0);
  const sc = progress.scores || (progress.scores = {});
  const prev = sc[key];
  sc[key] = { best: Math.max(pct, prev ? prev.best : 0), last: pct, n: (prev ? prev.n : 0) + 1, d: today() };
  if (err !== undefined) { sc[key].e = err; sc[key].q = info.total; }
  const log = progress.log || (progress.log = []);
  log.push(err !== undefined ? { d: today(), k: key, p: Math.round(pct * 100), e: err } : { d: today(), k: key, p: Math.round(pct * 100) });
  if (log.length > 400) log.splice(0, log.length - 400);
  saveProgress();
}
// Снимок дня: сколько звёзд и слов было к концу дня (вызывается из saveProgress)
function snapshotDay() {
  const h = progress.hist || (progress.hist = {});
  const words = progress.words || {};
  h[today()] = [progress.stars, Object.values(words).filter(w => w.b >= 4).length, Object.keys(progress.done || {}).length];
  const days = Object.keys(h).map(Number).sort((a, b) => a - b);
  if (days.length > 120) days.slice(0, days.length - 120).forEach(d => delete h[d]);
}
const dayLabel = d => { const x = new Date(d * 864e5); return `${x.getUTCDate()}.${String(x.getUTCMonth() + 1).padStart(2, '0')}`; };

// Звёзды, заработанные за каждый из последних N дней
function starsPerDay(n = 14) {
  const h = progress.hist || {};
  const days = Object.keys(h).map(Number).sort((a, b) => a - b);
  const t = today(), out = [];
  for (let d = t - n + 1; d <= t; d++) {
    if (!h[d]) { out.push({ d, v: 0 }); continue; }
    const prev = days.filter(x => x < d).pop();
    // первый день истории: звёзды до него неизвестны — не показываем их как «заработанные за день»
    out.push({ d, v: prev === undefined ? 0 : Math.max(0, h[d][0] - h[prev][0]) });
  }
  return out;
}

// --- Графики (SVG, одна серия, без легенды; подсказка при наведении/нажатии; таблица) ---
function barChart(data, { title, unit, color = '#4dabf7' }) {
  const W = 340, H = 150, padL = 26, padB = 22, padT = 10;
  const max = Math.max(4, ...data.map(x => x.v));
  const step = Math.ceil(max / 4);
  const top = step * 4;
  const bw = (W - padL) / data.length;
  const y = v => padT + (H - padT - padB) * (1 - v / top);
  const grid = [0, 1, 2, 3, 4].map(i => `<line x1="${padL}" x2="${W}" y1="${y(i * step)}" y2="${y(i * step)}" class="ch-grid"/>
    <text x="${padL - 5}" y="${y(i * step) + 4}" class="ch-ax" text-anchor="end">${i * step}</text>`).join('');
  const bars = data.map((x, i) => {
    const bx = padL + i * bw + 2, w = Math.max(4, bw - 4), h = Math.max(0, y(0) - y(x.v));
    const r = Math.min(4, w / 2, h);
    const path = h ? `M${bx},${y(0)} V${y(x.v) + r} Q${bx},${y(x.v)} ${bx + r},${y(x.v)} H${bx + w - r} Q${bx + w},${y(x.v)} ${bx + w},${y(x.v) + r} V${y(0)} Z` : '';
    return `<g class="ch-hit" data-tip="${dayLabel(x.d)}: ${x.v} ${unit}">
      <rect x="${padL + i * bw}" y="${padT}" width="${bw}" height="${H - padT - padB}" fill="transparent"/>
      ${path ? `<path d="${path}" fill="${color}"/>` : ''}
      ${i % 2 === (data.length - 1) % 2 ? `<text x="${bx + w / 2}" y="${H - 6}" class="ch-ax" text-anchor="middle">${dayLabel(x.d)}</text>` : ''}</g>`;
  }).join('');
  return chartBox(title, `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${grid}${bars}</svg>`, data.map(x => [dayLabel(x.d), x.v + ' ' + unit]));
}
function lineChart(points, { title, unit, color = '#2f9e44' }) {
  const W = 340, H = 150, padL = 30, padB = 22, padT = 12, padR = 12;
  const max = Math.max(10, ...points.map(p => p.v));
  const step = Math.ceil(max / 4 / 5) * 5, top = step * 4;
  const n = points.length;
  const x = i => n === 1 ? (padL + W - padR) / 2 : padL + 8 + (W - padL - padR - 16) * i / (n - 1);
  const y = v => padT + (H - padT - padB) * (1 - v / top);
  const grid = [0, 1, 2, 3, 4].map(i => `<line x1="${padL}" x2="${W}" y1="${y(i * step)}" y2="${y(i * step)}" class="ch-grid"/>
    <text x="${padL - 5}" y="${y(i * step) + 4}" class="ch-ax" text-anchor="end">${i * step}</text>`).join('');
  const line = n > 1 ? `<polyline points="${points.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>` : '';
  const dots = points.map((p, i) => `<g class="ch-hit" data-tip="${p.label}: ${p.v} ${unit}">
    <circle cx="${x(i)}" cy="${y(p.v)}" r="14" fill="transparent"/>
    <circle cx="${x(i)}" cy="${y(p.v)}" r="4.5" fill="${color}" stroke="#fff" stroke-width="2"/>
    ${i === 0 || i === n - 1 ? `<text x="${x(i)}" y="${H - 6}" class="ch-ax" text-anchor="middle">${p.short}</text>` : ''}</g>`).join('');
  const lastP = points[n - 1];
  const lbl = lastP ? `<text x="${Math.min(x(n - 1), W - 30)}" y="${y(lastP.v) - 10}" class="ch-val" text-anchor="middle">${lastP.v}</text>` : '';
  return chartBox(title, `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${grid}${line}${dots}${lbl}</svg>`, points.map(p => [p.label, p.v + ' ' + unit]));
}
function chartBox(title, svg, rows) {
  return `<div class="chart panel"><h3>${title}</h3><div class="ch-plot">${svg}<div class="ch-tip" hidden></div></div>
    <details class="ch-table"><summary>Таблица · Jadval</summary><table>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table></details></div>`;
}
function bindCharts(root) {
  root.querySelectorAll('.ch-plot').forEach(plot => {
    const tip = plot.querySelector('.ch-tip');
    const show = (g, ev) => {
      tip.textContent = g.dataset.tip; tip.hidden = false;
      const r = plot.getBoundingClientRect(), b = g.getBoundingClientRect();
      tip.style.left = Math.min(r.width - 10, Math.max(10, b.left - r.left + b.width / 2)) + 'px';
      tip.style.top = Math.max(0, b.top - r.top - 6) + 'px';
      plot.querySelectorAll('.ch-hit').forEach(x => x.classList.toggle('dim', x !== g));
    };
    const hide = () => { tip.hidden = true; plot.querySelectorAll('.ch-hit').forEach(x => x.classList.remove('dim')); };
    plot.querySelectorAll('.ch-hit').forEach(g => {
      g.addEventListener('mouseenter', e => show(g, e));
      g.addEventListener('click', e => show(g, e));
    });
    plot.addEventListener('mouseleave', hide);
  });
}

// Блок для «Мои успехи»
function historyPanel() {
  const spd = starsPerDay(14);
  const reads = (progress.reads || []).slice(-10);
  const sc = progress.scores || {};
  const recent = (progress.log || []).slice(-6).reverse();
  const nameOf = k => {
    const c = typeof reportCatalog === 'function' ? reportCatalog().find(x => x.key === k) : null;
    if (c) return c.name;
    const extra = { review: '🧠 Повторение слов', 'words:riddles': '🕵️ Угадай слово', 'words:ant': '↔️ Слова-наоборот', 'words:syn': '🤝 Похожие слова',
      'write:copy': '📓 Списывание', 'game:vowels': '🎮 Гласная или согласная', 'game:sylls': '🎮 Слово из слогов' };
    if (extra[k]) return extra[k];
    const by = (list, id) => (list || []).find(x => x.id === id);
    if (k.startsWith('retell:')) return '🗣️ Пересказ: ' + ((by(CONTENT.books, k.slice(7)) || {}).title || '');
    if (k.startsWith('compose:')) return '📝 Рассказ: ' + ((by((CONTENT.extra || {}).compose, k.slice(8)) || {}).title || '');
    if (k.startsWith('color:')) return '🎨 Раскраска: ' + ((by((CONTENT.extra || {}).coloring, k.slice(6)) || {}).title || '');
    if (k.startsWith('game:')) return '🎮 ' + (REPORT_GAME_NAMES[k.slice(5)] || k.slice(5));
    if (k.startsWith('readcheck:')) { const t = CONTENT.reading.find(x => x.id === k.slice(10)); return '🎙️ Чтение вслух: ' + (t ? t.title : ''); }
    return k;
  };
  return `<h2 class="sub">Мой прогресс <span class="uz">Rivojlanishim</span></h2>
    ${barChart(spd, { title: 'Звёзды за последние 14 дней', unit: '⭐' })}
    ${reads.length ? lineChart(reads.map(r => ({ v: r.wpm, label: `${dayLabel(r.d)} · ${r.title}`, short: dayLabel(r.d) })),
      { title: 'Скорость чтения (слов в минуту)', unit: 'сл/мин' }) : ''}
    ${recent.length ? `<div class="panel list">${recent.map(l => `<div class="li"><span>${dayLabel(l.d)} · ${nameOf(l.k)}</span><b>${l.p}%</b></div>`).join('')}</div>` : ''}`;
}
