// ===== Di.Play — стартовая страница (ученик / учитель), входной тест, конфиденциальность =====

const ROLE_KEY = 'diplay-role';
const getRole = () => { try { return localStorage.getItem(ROLE_KEY) || ''; } catch (e) { return ''; } };
const setRole = r => { try { localStorage.setItem(ROLE_KEY, r); } catch (e) {} };
// Стартовую страницу показываем один раз. Кто уже занимался — считаем учеником.
function needStart() {
  if (getRole()) return false;
  if (progress.stars > 0 || (progress.letters || []).length) { setRole('pupil'); return false; }
  return true;
}

function pageStart() {
  window.__hwReturn = null;
  app.innerHTML = `
    <section class="hero start-hero">
      <h1>Добро пожаловать в Di.Play! 👋</h1>
      <p>Учим русский язык играя.<br><span class="uz">Di.Play'ga xush kelibsiz! O'ynab rus tilini o'rganamiz.</span></p>
    </section>
    <h2 class="sub center">Кто ты? <span class="uz">Sen kimsan?</span></h2>
    <div class="role-pick">
      <button class="role" data-r="pupil"><span>🧒</span><b>Я ученик</b><small>Men o'quvchiman</small></button>
      <button class="role" data-r="teacher"><span>🧑‍🏫</span><b>Я учитель</b><small>Men o'qituvchiman</small></button>
    </div>
    <p class="note">Ничего не нужно регистрировать. Всё хранится только на этом устройстве.<br>
      <span class="uz">Ro'yxatdan o'tish shart emas. Hammasi faqat shu qurilmada saqlanadi.</span>
      <a class="link" href="#/privacy">Конфиденциальность</a></p>`;
  app.querySelectorAll('.role').forEach(b => b.onclick = () => {
    setRole(b.dataset.r);
    if (b.dataset.r === 'teacher') location.hash = '#/teacher'; else pagePupilStart();
  });
}
function pagePupilStart() {
  app.innerHTML = header('Привет!', '#/start', 'Salom!') + `
    <div class="panel">
      <label for="name">Как тебя зовут? <span class="uz">Isming nima?</span></label>
      <input id="name" maxlength="20" placeholder="Имя" value="${escapeHtml(progress.name || '')}">
      ${classFields()}
    </div>
    <div class="panel start-diag">
      <span>🧭</span>
      <div><b>Входной тест</b><p>12 коротких заданий. Узнаем, что ты уже знаешь, и подскажем, с чего начать.</p>
        <p class="uz">12 ta qisqa topshiriq. Nimani bilishingni aniqlaymiz va qayerdan boshlashni aytamiz.</p></div>
    </div>
    <div class="row"><button class="btn" id="go-diag">Пройти тест</button><button class="btn btn-light" id="go-home">Начать без теста</button></div>`;
  const inp = document.getElementById('name');
  bindClassFields();
  const saveName = () => { progress.name = inp.value.trim(); saveProgress(); };
  document.getElementById('go-diag').onclick = () => { saveName(); location.hash = '#/diag/go'; };
  document.getElementById('go-home').onclick = () => { saveName(); location.hash = '#/'; };
}
// Полоска на главной для учителя
function roleBanner() {
  return getRole() === 'teacher'
    ? `<a class="lessons-banner teacher-banner" href="#/teacher"><span>🧑‍🏫</span><div><b>Кабинет учителя</b><small>Коды учеников, задания, тесты · O'qituvchi xonasi</small></div><i>→</i></a>` : '';
}

// ---------- Входной (диагностический) тест ----------
const DIAG_PARTS = {
  letters: { name: 'Буквы', uz: 'Harflar', href: '#/alphabet', go: 'Алфавит' },
  words: { name: 'Слова', uz: "So'zlar", href: '#/words', go: 'Слова' },
  listen: { name: 'Слушание', uz: 'Tinglash', href: '#/listen', go: 'Слушаем' },
  read: { name: 'Чтение', uz: "O'qish", href: '#/reading', go: 'Чтение' },
  gram: { name: 'Грамматика', uz: 'Grammatika', href: '#/grammar', go: 'Грамматика' },
};
const DIAG_READ = [['Это красное яблоко.', 'яблоко'], ['Ракета летит в космос.', 'ракета'], ['Я сплю на кровати.', 'кровать'],
  ['Снег белый.', 'снег'], ['Я пишу ручкой.', 'ручка'], ['Лимон жёлтый.', 'лимон'], ['Мышка любит сыр.', 'сыр'], ['Пожарный тушит огонь.', 'пожарный']];
function diagQuestions() {
  const qs = [];
  const letters = ALPHABET.filter(a => a.t !== 's');
  pick(letters, 3).forEach(a => {
    const wrong = pick(letters.filter(x => x.l !== a.l && x.t === a.t), 3);
    qs.push({ part: 'letters', t: 'pic', s: a.say || a.l.toLowerCase(), q: 'Какую букву ты слышишь?', a: [a, ...wrong].map(x => x.l + x.l.toLowerCase()), c: 0 });
  });
  pick(ALL_WORDS, 3).forEach(w => {
    const wrong = pick(ALL_WORDS.filter(x => x.w !== w.w), 3);
    qs.push({ part: 'words', t: 'pic', s: w.w, q: 'Какое слово ты слышишь?', a: [w, ...wrong].map(x => x.e), c: 0 });
  });
  pick(CONTENT.sentences.filter(x => x.t === 'choice' && x.s), 2).forEach(x => qs.push({ ...x, part: 'listen' }));
  pick(DIAG_READ, 2).forEach(([s, w]) => {
    const it = ALL_WORDS.find(x => x.w === w);
    const wrong = pick(ALL_WORDS.filter(x => !DIAG_READ.some(r => r[1] === x.w)), 3);
    qs.push({ part: 'read', t: 'pic', mute: true, q: `Прочитай: «${s}»`, a: [it.e, ...wrong.map(x => x.e)], c: 0 });
  });
  pick(CONTENT.grammar.flatMap(g => g.items.filter(i => i.t === 'gap')), 2).forEach(x => qs.push({ ...x, part: 'gram' }));
  return qs;
}
function diagAdvice(d) {
  const p = d.total;
  const weak = Object.keys(DIAG_PARTS).filter(k => d.s[k] && d.s[k][0] < d.s[k][1]).sort((a, b) => d.s[a][0] / d.s[a][1] - d.s[b][0] / d.s[b][1]);
  const main = p < 0.5 ? ['Начни с алфавита и слогов.', "Alifbo va bo'g'inlardan boshla.", '#/alphabet', 'Алфавит']
    : p < 0.8 ? ['Повтори слова, потом занимайся по урокам.', "So'zlarni takrorla, keyin darslar bo'yicha shug'ullan.", '#/words', 'Слова']
    : ['Отлично! Начинай уроки по программе.', "A'lo! Dastur bo'yicha darslarni boshla.", '#/lessons', 'Уроки'];
  return { main, weak };
}
function pageDiag(arg) {
  const d = progress.diag;
  if (arg !== 'go' && d) return diagResult(d, false);
  if (arg !== 'go') {
    app.innerHTML = header('Входной тест', '#/progress', 'Kirish testi') + `
      <div class="panel start-diag"><span>🧭</span><div><b>12 коротких заданий</b>
        <p>Буквы, слова, слушание, чтение и грамматика. Узнаем, с чего тебе лучше начать.</p>
        <p class="uz">Harflar, so'zlar, tinglash, o'qish va grammatika. Qayerdan boshlash yaxshiroq ekanini bilib olamiz.</p></div></div>
      <div class="row"><a class="btn" href="#/diag/go">Начать тест</a></div>`;
    return;
  }
  const qs = diagQuestions();
  runQuiz({ title: 'Входной тест', uz: 'Kirish testi', back: '#/', again: '#/diag/go', key: 'diag', questions: qs, home: ['#/', 'На главную'],
    onDone: res => {
      const s = {};
      qs.forEach((q, i) => { const x = s[q.part] || (s[q.part] = [0, 0]); x[1]++; if (res[i]) x[0]++; });
      const total = res.filter(Boolean).length / qs.length;
      progress.diag = { d: today(), s, total };
      markDone('diag');
      diagResult(progress.diag, true);
    } });
}
function diagResult(d, fresh) {
  const adv = diagAdvice(d);
  const pct = Math.round(d.total * 100);
  app.innerHTML = header('Входной тест', '#/', 'Kirish testi') + `
    <div class="finish diag-res">
      <div class="big-emoji">${pct >= 80 ? '🏆' : pct >= 50 ? '👍' : '🌱'}</div>
      <h2>Правильно: ${pct}%</h2>
      <p class="uz">To'g'ri javoblar</p>
      ${fresh ? `<div class="stars-earned">⭐⭐<span>+2</span></div>` : `<p class="note">Тест пройден ${dayLabel(d.d)}</p>`}
    </div>
    <div class="panel diag-parts">${Object.keys(DIAG_PARTS).filter(k => d.s[k]).map(k => { const [ok, n] = d.s[k];
      return `<div class="dp"><span>${DIAG_PARTS[k].name} <small class="uz">${DIAG_PARTS[k].uz}</small></span>
        <div class="dp-bar"><i class="${ok === n ? 'ok' : ok ? 'mid' : 'low'}" style="width:${ok / n * 100}%"></i></div><b>${ok}/${n}</b></div>`; }).join('')}</div>
    <div class="panel diag-adv"><b>🧭 Совет: ${adv.main[0]}</b><p class="uz">${adv.main[1]}</p>
      ${adv.weak.length ? `<p>Позанимайся ещё: ${adv.weak.map(k => `<a class="chip" href="${DIAG_PARTS[k].href}">${DIAG_PARTS[k].go}</a>`).join(' ')}</p>` : ''}</div>
    <div class="row"><a class="btn" href="${adv.main[2]}">${adv.main[3]} →</a><a class="btn btn-light" href="#/diag/go">Пройти ещё раз</a></div>`;
  if (fresh) addStars(2);
}

// ---------- Конфиденциальность ----------
function pagePrivacy() {
  const sec = (t, uz, ru, uzText) => `<div class="panel priv"><h3>${t} <span class="uz">· ${uz}</span></h3><p>${ru}</p><p class="uz">${uzText}</p></div>`;
  app.innerHTML = header('Конфиденциальность', '#/', 'Maxfiylik') +
    sec('Что мы храним', 'Nimani saqlaymiz',
      'Имя (если ребёнок его ввёл), звёзды, изученные буквы и слова, результаты заданий. Всё это хранится только в браузере на этом устройстве (localStorage). У Di.Play нет сервера и базы данных — мы не получаем и не видим эти данные.',
      "Ism (agar bola kiritgan bo'lsa), yulduzlar, o'rganilgan harflar va so'zlar, topshiriq natijalari. Bularning hammasi faqat shu qurilmadagi brauzerda saqlanadi. Di.Play'da server va ma'lumotlar bazasi yo'q — biz bu ma'lumotlarni olmaymiz va ko'rmaymiz.") +
    sec('Коды для учителя', "O'qituvchi uchun kodlar",
      'Отчёт (DP1-…) и ответ на задание (DH1-…) — это строка с именем и результатами. Её передаёт сам ученик или родитель (например, в мессенджере). Сайт сам ничего никуда не отправляет. Учитель хранит коды только на своём устройстве.',
      "Hisobot (DP1-…) va topshiriq javobi (DH1-…) — ism va natijalar yozilgan qator. Uni o'quvchi yoki ota-onasi o'zi yuboradi. Sayt o'zi hech narsa yubormaydi. O'qituvchi kodlarni faqat o'z qurilmasida saqlaydi.") +
    sec('Микрофон', 'Mikrofon',
      'Запись голоса («Говорим», «Перескажи») слышит только ребёнок на этом устройстве. Она не сохраняется и пропадает, когда закрываешь страницу. Автоматическая проверка чтения выключена. Если взрослый её включит, голос обрабатывает сервис распознавания речи браузера (Google или Apple) — включайте только с согласия родителей.',
      "Ovoz yozuvini («Gapiramiz», «Qayta hikoya qil») faqat bola shu qurilmada eshitadi. U saqlanmaydi va sahifa yopilganda o'chadi. O'qishni avtomatik tekshirish o'chirilgan. Agar kattalar uni yoqsa, ovozni brauzerning nutqni tanish xizmati (Google yoki Apple) qayta ishlaydi — faqat ota-onaning roziligi bilan yoqing.") +
    sec('Сторонние сервисы', 'Boshqa xizmatlar',
      'Сайт размещён на GitHub Pages, шрифт загружается с Google Fonts. Эти сервисы, как любой сайт, видят технические данные запроса (IP-адрес, тип браузера). Рекламы, счётчиков и слежки на сайте нет.',
      "Sayt GitHub Pages'da joylashgan, shrift Google Fonts'dan yuklanadi. Bu xizmatlar har qanday sayt kabi so'rovning texnik ma'lumotlarini (IP-manzil, brauzer turi) ko'radi. Saytda reklama, hisoblagich va kuzatuv yo'q.") +
    sec('Как удалить данные', "Ma'lumotlarni qanday o'chirish",
      'Откройте «Мои успехи» и нажмите «Начать заново». Или очистите данные сайта в настройках браузера.',
      "«Natijalarim» bo'limini oching va «Qaytadan boshlash»ni bosing. Yoki brauzer sozlamalarida sayt ma'lumotlarini tozalang.") +
    `<div class="row"><a class="btn btn-light" href="#/start">Сменить роль (ученик / учитель)</a></div>`;
}

Object.assign(EXTRA_ROUTES, { start: pageStart, diag: pageDiag, privacy: pagePrivacy });
