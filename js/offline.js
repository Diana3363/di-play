// ===== Di.Play — офлайн-режим и установка на телефон =====
const AUDIO_CACHE = 'diplay-audio';
let installPrompt = null;

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
// Chrome/Android: кнопка «Установить» появляется, когда браузер разрешает установку
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); installPrompt = e;
  document.querySelectorAll('.install-btn').forEach(b => b.hidden = false);
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  document.querySelectorAll('.install-btn').forEach(b => b.hidden = true);
});
function installApp() {
  if (!installPrompt) return;
  installPrompt.prompt();
  installPrompt.userChoice.finally(() => { installPrompt = null; document.querySelectorAll('.install-btn').forEach(b => b.hidden = true); });
}

// Полоска «Нет интернета»
function updateOnline() { const w = document.getElementById('offline-bar'); if (w) w.hidden = navigator.onLine; }
window.addEventListener('online', updateOnline);
window.addEventListener('offline', updateOnline);
document.addEventListener('DOMContentLoaded', updateOnline);

// Все mp3 сайта (без повторов)
function allAudioUrls() {
  return [...new Set(Object.values(typeof AUDIO_FILES !== 'undefined' ? AUDIO_FILES : {}))]
    .map(f => new URL(encodeURI(f), location.href).href);
}
async function audioSaved() {
  if (!('caches' in window)) return 0;
  const c = await caches.open(AUDIO_CACHE);
  const have = new Set((await c.keys()).map(r => r.url));
  return allAudioUrls().filter(u => have.has(u)).length;
}

function offlinePanel() {
  if (!('caches' in window) || !('serviceWorker' in navigator)) return '';
  return `<h2 class="sub">Без интернета <span class="uz">Internetsiz</span></h2>
    <div class="panel offline-panel">
      <p>Скачай озвучку один раз — и занимайся без интернета.<br><span class="uz">Ovozlarni bir marta yuklab ol va internetsiz o'rgan.</span></p>
      <div class="progress-bar"><i id="dl-bar" style="width:0%"></i></div>
      <p class="dl-status" id="dl-status">Проверяю…</p>
      <div class="row">
        <button class="btn" id="dl-all">⬇️ Скачать всё (≈10 МБ)</button>
        <button class="btn btn-light install-btn" ${installPrompt ? '' : 'hidden'}>📲 Установить</button>
      </div>
    </div>`;
}
async function offlineBind() {
  const btn = document.getElementById('dl-all');
  if (!btn) return;
  const g = pageGen;
  const bar = document.getElementById('dl-bar'), st = document.getElementById('dl-status');
  const urls = allAudioUrls();
  const show = n => {
    if (g !== pageGen) return;
    bar.style.width = (n / urls.length * 100) + '%';
    st.textContent = n >= urls.length ? '✅ Всё скачано. Можно заниматься без интернета.' : `Скачано: ${n} из ${urls.length}`;
    btn.hidden = n >= urls.length;
  };
  document.querySelectorAll('.install-btn').forEach(b => b.onclick = installApp);
  show(await audioSaved());
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = 'Скачиваю…';
    const c = await caches.open(AUDIO_CACHE);
    const have = new Set((await c.keys()).map(r => r.url));
    let n = have.size, failed = 0;
    const todo = urls.filter(u => !have.has(u));
    n = urls.length - todo.length;
    // по 6 файлов одновременно
    for (let i = 0; i < todo.length; i += 6) {
      await Promise.all(todo.slice(i, i + 6).map(async u => {
        try { const r = await fetch(u); if (r.ok) { await c.put(u, r); n++; } else failed++; } catch (e) { failed++; }
      }));
      show(n);
    }
    if (g !== pageGen) return;
    btn.disabled = false; btn.textContent = '⬇️ Скачать всё (≈10 МБ)';
    if (failed) st.textContent = `Скачано: ${n} из ${urls.length}. Не получилось: ${failed} — проверь интернет и нажми ещё раз.`;
  };
}
