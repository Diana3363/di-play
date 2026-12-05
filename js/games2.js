// ===== Di.Play — игры: Кроссворд и Пазл =====

// ---------- Кроссворд ----------
// Слова сами собираются в кроссворд. Подсказка — картинка и голос.
function buildCrossword(want = 5, maxSide = 9) {
  const pool = ALL_WORDS.filter(w => w.w.length >= 3 && w.w.length <= 7 && !/[ ъ]/.test(w.w));
  for (let attempt = 0; attempt < 80; attempt++) {
    const cand = pick(pool, 25);
    const grid = new Map();                          // "r,c" -> буква
    const at = (r, c) => grid.get(r + ',' + c);
    const placed = [];
    const put = (w, r, c, h) => {
      const W = w.w.toUpperCase();
      [...W].forEach((ch, i) => grid.set((h ? r : r + i) + ',' + (h ? c + i : c), ch));
      placed.push({ ...w, W, r, c, h, solved: false });
    };
    const fits = (W, r, c, h) => {
      const dr = h ? 0 : 1, dc = h ? 1 : 0;
      if (at(r - dr, c - dc) || at(r + dr * W.length, c + dc * W.length)) return false;
      let cross = 0;
      for (let i = 0; i < W.length; i++) {
        const rr = r + dr * i, cc = c + dc * i, cur = at(rr, cc);
        if (cur) { if (cur !== W[i]) return false; cross++; }
        else if (at(rr + dc, cc + dr) || at(rr - dc, cc - dr)) return false;   // соседи сбоку
      }
      return cross > 0 && cross < W.length;
    };
    const bounds = () => {
      const ks = [...grid.keys()].map(k => k.split(',').map(Number));
      return { r0: Math.min(...ks.map(k => k[0])), r1: Math.max(...ks.map(k => k[0])), c0: Math.min(...ks.map(k => k[1])), c1: Math.max(...ks.map(k => k[1])) };
    };
    put(cand[0], 0, 0, true);
    for (const w of cand.slice(1)) {
      if (placed.length >= want) break;
      if (placed.some(p => p.e === w.e || p.w === w.w)) continue;
      const W = w.w.toUpperCase(), opts = [];
      for (const [k, ch] of grid) {
        const [r, c] = k.split(',').map(Number);
        for (let i = 0; i < W.length; i++) if (W[i] === ch) {
          for (const h of [true, false]) {
            const r0 = h ? r : r - i, c0 = h ? c - i : c;
            if (fits(W, r0, c0, h)) opts.push([r0, c0, h]);
          }
        }
      }
      for (const [r0, c0, h] of shuffle(opts)) {
        const before = new Map(grid);
        put(w, r0, c0, h);
        const b = bounds();
        if (b.r1 - b.r0 < maxSide && b.c1 - b.c0 < maxSide) break;
        grid.clear(); before.forEach((v, k) => grid.set(k, v)); placed.pop();
      }
    }
    if (placed.length >= want) {
      const b = bounds();
      placed.forEach(p => { p.r -= b.r0; p.c -= b.c0; });
      // номера по порядку: сверху вниз, слева направо
      placed.sort((a, b2) => a.r - b2.r || a.c - b2.c);
      let n = 0; const nums = {};
      placed.forEach(p => { const k = p.r + ',' + p.c; p.n = nums[k] || (nums[k] = ++n); });
      return { words: placed, rows: b.r1 - b.r0 + 1, cols: b.c1 - b.c0 + 1 };
    }
  }
  return null;
}

function gameCrossword() {
  const { words, rows, cols } = buildCrossword(5) || buildCrossword(4);
  const cellsOf = p => [...p.W].map((ch, i) => (p.h ? p.r : p.r + i) * cols + (p.h ? p.c + i : p.c));
  const answer = {}, fill = {}, locked = new Set();
  words.forEach(p => cellsOf(p).forEach((k, i) => answer[k] = p.W[i]));
  let cur = 0, mistakes = 0;

  function draw() {
    const p = words[cur];
    const active = new Set(cellsOf(p));
    const numAt = {}; words.forEach(w => numAt[cellsOf(w)[0]] = w.n);
    const ABC = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЬЭЮЯ';
    const extra = pick([...ABC].filter(ch => !p.W.includes(ch)), Math.max(2, 8 - new Set(p.W).size));
    const keys = shuffle([...new Set([...p.W]), ...extra]);
    app.innerHTML = header('Кроссворд', '#/games', 'Krossvord') +
      hint('Выбери картинку и впиши слово буквами.', "Rasmni tanla va so'zni harflar bilan yoz.") + `
      <div class="cw-grid" style="grid-template-columns:repeat(${cols}, var(--cw))">${Array.from({ length: rows * cols }, (_, k) =>
        answer[k] ? `<div class="cw-cell ${active.has(k) ? 'act' : ''} ${locked.has(k) ? 'ok' : ''}">${numAt[k] ? `<i>${numAt[k]}</i>` : ''}${fill[k] || ''}</div>`
          : '<div class="cw-empty"></div>').join('')}</div>
      <div class="cw-clues">${words.map((w, i) => `<button class="cw-clue ${i === cur ? 'on' : ''} ${w.solved ? 'done' : ''}" data-i="${i}"><b>${w.n}</b><span>${w.e}</span><small>${w.h ? '→' : '↓'}</small></button>`).join('')}</div>
      <div class="cw-keys">${keys.map(ch => `<button class="key cw-key" data-ch="${ch}">${ch}</button>`).join('')}<button class="key cw-key del" id="del">⌫</button><button class="key cw-key" id="say">🔊</button></div>
      <p class="feedback" id="fb"></p>`;
    const cellPx = Math.min(42, Math.floor((Math.min(innerWidth, 520) - 48) / cols));
    app.querySelector('.cw-grid').style.setProperty('--cw', cellPx + 'px');
    app.querySelectorAll('.cw-clue').forEach(b => b.onclick = () => { cur = +b.dataset.i; draw(); speak(words[cur].w); });
    app.querySelectorAll('.cw-key[data-ch]').forEach(b => b.onclick = () => type(b.dataset.ch));
    document.getElementById('del').onclick = back;
    document.getElementById('say').onclick = () => speak(p.w);
  }
  function type(ch) {
    const p = words[cur]; if (p.solved) return;
    const k = cellsOf(p).find(x => !locked.has(x) && !fill[x]);
    if (k === undefined) return;
    fill[k] = ch; draw(); check();
  }
  function back() {
    const p = words[cur];
    const k = cellsOf(p).filter(x => !locked.has(x) && fill[x]).pop();
    if (k !== undefined) { delete fill[k]; draw(); }
  }
  function check() {
    const p = words[cur], cs = cellsOf(p);
    if (cs.some(k => !fill[k] && !locked.has(k))) return;
    const fb = document.getElementById('fb');
    if (cs.every(k => fill[k] === answer[k])) {
      p.solved = true; cs.forEach(k => { locked.add(k); fill[k] = answer[k]; });
      speak(p.w);
      const nxt = words.findIndex(w => !w.solved);
      if (nxt < 0) {
        gamePlayed('crossword', Math.max(0, 1 - mistakes / words.length));
        draw(); document.getElementById('fb').textContent = praise(); document.getElementById('fb').className = 'feedback good';
        later(() => { app.innerHTML = header('Кроссворд', '#/games') + finishScreen(mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1, '#/game/crossword', 'Кроссворд решён!'); }, 1400);
        return;
      }
      cur = nxt; draw();
      document.getElementById('fb').textContent = praise(); document.getElementById('fb').className = 'feedback good';
      if (typeof reviewMark === 'function') reviewMark(p.w, true);
    } else {
      mistakes++;
      fb.textContent = 'Не так. Попробуй ещё!'; fb.className = 'feedback';
      app.querySelectorAll('.cw-cell.act').forEach(c => c.classList.add('bad'));
      if (typeof reviewMark === 'function') reviewMark(p.w, false);
      later(() => { cs.forEach(k => { if (!locked.has(k)) delete fill[k]; }); draw(); speak(p.w); }, 900);
    }
  }
  draw(); speak(words[cur].w);
}

// ---------- Пазл ----------
// Картинка разрезана на 9 частей. Меняй части местами, потом выбери слово.
function emojiImage(e, size = 300) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff3d6'; g.fillRect(0, 0, size, size);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.floor(size * 0.78)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
  g.fillText(e, size / 2, size * 0.54);
  return cv.toDataURL('image/png');
}

function gamePuzzle() {
  const ROUNDS = 4, N = 3;
  const targets = pick(ALL_WORDS.filter(w => !w.w.includes(' ')), ROUNDS);
  let r = 0, correct = 0;
  function round() {
    if (r >= ROUNDS) {
      gamePlayed('puzzle', correct / ROUNDS);
      app.innerHTML = header('Пазл', '#/games') + finishScreen(correct >= 4 ? 3 : correct >= 2 ? 2 : 1, '#/game/puzzle', `Угадано слов: ${correct} из ${ROUNDS}`);
      return;
    }
    const t = targets[r];
    const img = emojiImage(t.e);
    let order;
    do { order = shuffle([...Array(N * N).keys()]); } while (order.every((x, i) => x === i));
    let sel = null, moves = 0;
    function draw() {
      app.innerHTML = header('Пазл', '#/games', 'Boshqotirma') + `
        <div class="progress-bar"><i style="width:${r / ROUNDS * 100}%"></i></div>
        ${hint('Собери картинку: нажми на две части, чтобы поменять их местами.', "Rasmni yig': ikki qismni bosib, o'rnini almashtir.")}
        <div class="pz" style="--n:${N}">${order.map((piece, pos) =>
          `<button class="pz-tile ${sel === pos ? 'sel' : ''} ${piece === pos ? 'right' : ''}" data-pos="${pos}" aria-label="Часть ${pos + 1}"
            style="background-image:url(${img});background-position:${(piece % N) * 50}% ${Math.floor(piece / N) * 50}%"></button>`).join('')}</div>
        <p class="feedback" id="fb"></p>`;
      app.querySelectorAll('.pz-tile').forEach(b => b.onclick = () => {
        const pos = +b.dataset.pos;
        if (sel === null) { sel = pos; draw(); return; }
        if (sel !== pos) { [order[sel], order[pos]] = [order[pos], order[sel]]; moves++; }
        sel = null;
        if (order.every((x, i) => x === i)) solved(); else draw();
      });
    }
    function solved() {
      const opts = shuffle([t, ...pick(ALL_WORDS.filter(w => w.e !== t.e && w.w !== t.w), 2)]);
      let first = true;
      app.innerHTML = header('Пазл', '#/games', 'Boshqotirma') + `
        <div class="progress-bar"><i style="width:${(r + 0.5) / ROUNDS * 100}%"></i></div>
        <div class="pz done" style="--n:1"><div class="pz-full" style="background-image:url(${img})"></div></div>
        <h2 class="center">Что это? <span class="uz">Bu nima?</span></h2>
        <div class="rv-words pz-words">${opts.map(o => `<button class="opt rv-w" data-w="${o.w}">${o.w}</button>`).join('')}</div>
        <p class="feedback" id="fb"></p>`;
      app.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        const fb = document.getElementById('fb');
        if (b.dataset.w === t.w) {
          b.classList.add('ok'); app.querySelectorAll('.opt').forEach(x => x.disabled = true);
          if (first) correct++;
          if (typeof reviewMark === 'function') reviewMark(t.w, first);
          fb.textContent = praise(); fb.className = 'feedback good';
          speak(t.w); r++; later(round, 1400);
        } else {
          first = false; b.classList.add('bad'); b.disabled = true;
          fb.textContent = 'Попробуй ещё раз'; fb.className = 'feedback';
        }
      });
    }
    draw();
  }
  round();
}
