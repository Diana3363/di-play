// ===== Di.Play — страница урока по шагам =====
// Цель → Слова и примеры → Правило → Упражнения → Итоговая проверка
// Содержание берётся из программы (curriculum.json) и уже готовых материалов сайта.

const LESSON_GOALS = {
  'Знакомство': ['Научиться здороваться, знакомиться и говорить, как тебя зовут.', "Salomlashish, tanishish va ismingni aytishni o'rganamiz."],
  'Кто это?': ['Научиться спрашивать «Кто это?» и называть людей и животных.', "«Кто это?» deb so'rash va odamlar, hayvonlarni nomlashni o'rganamiz."],
  'Что это?': ['Научиться спрашивать «Что это?» и называть предметы.', "«Что это?» deb so'rash va narsalarni nomlashni o'rganamiz."],
  'Обобщение': ['Повторить слова и правила, которые мы изучили, и проверить себя.', "O'rganganlarimizni takrorlaymiz va o'zimizni tekshiramiz."],
  'Учебные принадлежности': ['Узнать названия школьных вещей и говорить «мой, моя, моё».', "Maktab buyumlari nomlarini va «мой, моя, моё»ni o'rganamiz."],
  'Чему мы учимся в школе?': ['Рассказать, что мы делаем в школе: читаем, пишем, считаем.', "Maktabda nima qilishimizni aytamiz: o'qiymiz, yozamiz, sanaymiz."],
  'Один или много?': ['Научиться говорить об одном предмете и о многих: кот — коты.', "Bitta va ko'p narsani aytishni o'rganamiz: кот — коты."],
  'Сколько тебе лет?': ['Научиться называть свой возраст и считать до десяти.', "Yoshingni aytish va o'ngacha sanashni o'rganamiz."],
  'Я и моя семья': ['Рассказать о своей семье: мама, папа, брат, сестра.', "Oilang haqida gapirib berasan: ona, ota, aka-uka, opa-singil."],
  'В комнате': ['Назвать вещи в комнате и сказать, где они: в шкафу, на столе.', "Xonadagi narsalarni va ular qayerdaligini aytamiz."],
  'Наш дом': ['Рассказать о своём доме: какой он и кто в нём живёт.', "Uying haqida gapirib berasan: u qanday va unda kim yashaydi."],
  'Кто что делает?': ['Научиться говорить, кто что делает: мама готовит, папа читает.', "Kim nima qilayotganini aytishni o'rganamiz."],
  'Помогаем маме': ['Рассказать, как мы помогаем дома.', "Uyda qanday yordam berishimizni aytamiz."],
  'В цирке': ['Узнать новые слова и правило «ест» или «есть».', "Yangi so'zlar va «ест» yoki «есть» qoidasini o'rganamiz."],
  'Мы танцуем и поём': ['Научиться говорить: я пою, ты поёшь, мы танцуем.', "«я пою, ты поёшь, мы танцуем» deyishni o'rganamiz."],
  'Части тела человека': ['Назвать части тела: голова, рука, нога, глаза.', "Tana a'zolarini nomlaymiz."],
  'Режим дня': ['Рассказать о своём дне: утром, днём, вечером.', "Kun tartibing haqida gapirib berasan."],
  'Надо, надо умываться': ['Назвать вещи для чистоты и сказать, что мы делаем утром.', "Tozalik buyumlarini nomlaymiz va ertalab nima qilishimizni aytamiz."],
  'Цвета': ['Назвать цвета и сказать, какой предмет: красный мяч, синяя ручка.', "Ranglarni nomlaymiz: qizil to'p, ko'k ruchka."],
  'Одежда и обувь': ['Назвать одежду и обувь и сказать, что ты надеваешь.', "Kiyim va poyabzallarni nomlaymiz."],
  'Овощи и фрукты': ['Назвать овощи и фрукты и сказать «наш, наша, наше».', "Sabzavot va mevalarni nomlaymiz."],
  'Масленица': ['Узнать о русском празднике Масленица.', "Rus bayrami — Maslenitsa haqida bilib olamiz."],
  'Мамин праздник': ['Рассказать о маме и поздравить её с праздником.', "Onamiz haqida gapiramiz va bayram bilan tabriklaymiz."],
  'Навруз': ['Рассказать о празднике Навруз по-русски.', "Navro'z bayrami haqida ruscha gapiramiz."],
  'Космос': ['Узнать слова о космосе: звезда, планета, ракета.', "Koinot haqidagi so'zlarni o'rganamiz."],
  'Домашние животные и птицы': ['Назвать домашних животных и птиц и сказать, где они живут.', "Uy hayvonlari va qushlarni nomlaymiz."],
  'Дикие животные и птицы': ['Назвать диких животных и птиц.', "Yovvoyi hayvonlar va qushlarni nomlaymiz."],
  'В лесу': ['Рассказать, кто живёт в лесу и где он: на дереве, в норе.', "O'rmonda kim yashashini aytamiz."],
  'Русская сказка «Теремок»': ['Послушать сказку «Теремок» и ответить на вопросы.', "«Teremok» ertagini tinglab, savollarga javob beramiz."],
  'Узбекская сказка «Скорпион и черепаха»': ['Послушать сказку и рассказать, чему она учит.', "Ertakni tinglab, nimaga o'rgatishini aytamiz."],
  'Сказка о дружной работе «Репка»': ['Послушать сказку «Репка» и расставить героев по порядку.', "«Sholg'om» ertagini tinglaymiz."],
  'Я живу в Узбекистане': ['Рассказать о своей стране: я живу в Узбекистане.', "O'z yurting haqida gapirib berasan."],
  'Столица Ташкент': ['Рассказать о столице — Ташкенте.', "Poytaxt — Toshkent haqida gapirib berasan."],
  'Города Узбекистана': ['Назвать города Узбекистана: Самарканд, Бухара, Хива.', "O'zbekiston shaharlarini nomlaymiz."],
};

function lessonById(id) {
  const [qn, ti] = String(id || '').split('-').map(Number);
  const q = CURRICULUM.quarters.find(x => x.n === qn);
  const t = q && q.topics[ti];
  return t ? { ...t, id: `${qn}-${ti}`, quarter: qn } : null;
}
function lessonParts(t) {
  const by = type => t.links.filter(l => l.startsWith(type + ':')).map(l => l.split(':')[1]);
  return {
    themes: by('theme').map(id => THEMES.find(x => x.id === id)).filter(Boolean),
    grams: by('gram').map(id => CONTENT.grammar.find(x => x.id === id)).filter(Boolean),
    reads: [...by('read').map(id => CONTENT.reading.find(x => x.id === id)), ...by('book').map(id => CONTENT.books.find(x => x.id === id))].filter(Boolean),
    dialogs: by('dialog').map(id => CONTENT.dialogs.find(x => x.id === id)).filter(Boolean),
  };
}
function linkDone(l) {
  const [type, id] = l.split(':');
  if (type === 'game') return !!(progress.games || {})[id];
  if (type === 'theme') { const t = THEMES.find(x => x.id === id); return !!t && t.words.some(w => (progress.words || {})[w.w]); }
  return isDone(l);
}
const lessonDone = id => isDone('lesson:' + id);

// Вопросы итоговой проверки: из грамматики урока, слов темы и текстов
function lessonQuiz(t) {
  const p = lessonParts(t);
  let qs = [];
  p.grams.forEach(g => qs.push(...pick(g.items, p.grams.length > 1 ? 2 : 3)));
  p.themes.slice(0, 2).forEach(th => pick(th.words, 2).forEach(w => {
    const opts = shuffle([w, ...pick(ALL_WORDS.filter(x => x.e !== w.e), 3)]);
    qs.push({ t: 'pic', s: w.w, a: opts.map(o => o.e), c: opts.indexOf(w) });
  }));
  [...p.reads, ...p.dialogs].forEach(x => qs.push(...pick(x.questions || [], 2)));
  qs = shuffle(qs).slice(0, 6);
  if (qs.length < 3) qs.push(...pick(ALL_WORDS, 3 - qs.length).map(w => {
    const opts = shuffle([w, ...pick(ALL_WORDS.filter(x => x.e !== w.e), 3)]);
    return { t: 'pic', s: w.w, a: opts.map(o => o.e), c: opts.indexOf(w) };
  }));
  return qs;
}

function pageLesson(arg) {
  const [id, stepS] = String(arg || '').split('~');
  const t = lessonById(id);
  if (!t) { location.hash = '#/lessons'; return; }
  const step = Math.max(0, Math.min(4, +stepS || 0));
  const p = lessonParts(t);
  const goal = LESSON_GOALS[t.title] || ['Изучить тему «' + t.title + '».', "Mavzuni o'rganamiz."];
  const steps = ['🎯 Цель', '📚 Слова', '💡 Правило', '🧩 Упражнения', '✅ Проверка'];
  const nav = `<div class="ls-steps">${steps.map((s, i) => `<a class="ls-step ${i === step ? 'on' : ''} ${i < step ? 'past' : ''}" href="#/lesson/${t.id}~${i}">${s}</a>`).join('')}</div>`;
  const next = step < 4 ? `<a class="btn" href="#/lesson/${t.id}~${step + 1}">Дальше →</a>` : '';
  let body = '';

  if (step === 0) {
    body = `<div class="panel ls-goal"><div class="ls-emoji">${t.e}</div>
      <p class="ls-small">Урок ${t.lessons} · ${t.quarter}-я четверть</p>
      <h2>${t.title}</h2>
      <p><b>Цель урока:</b> ${goal[0]}<br><span class="uz">${goal[1]}</span></p>
      <p class="ls-small">План: слова и примеры → правило → упражнения → итоговая проверка.</p></div>`;
  } else if (step === 1) {
    const words = p.themes.flatMap(th => th.words).slice(0, 12);
    const lines = [...p.reads.map(x => x.lines.slice(0, 3)), ...p.dialogs.map(d => d.lines.slice(0, 4).map(l => l.t))].flat();
    const gramEx = p.grams.flatMap(g => g.items.filter(i => i.t === 'gap').slice(0, 2).map(i => i.q.replace('___', i.a[i.c])));
    body = (words.length ? `<h2 class="sub">Слова <span class="uz">So'zlar</span></h2>
        <div class="cards">${words.map(w => `<button class="card" data-w="${w.w}"><span class="emoji">${w.e}</span><b>${w.w}</b><small>${w.uz}</small></button>`).join('')}</div>` : '') +
      ([...lines, ...gramEx].length ? `<h2 class="sub">Примеры <span class="uz">Misollar</span></h2>
        <div class="panel ls-ex">${[...lines, ...gramEx].slice(0, 8).map(l => `<button class="ls-line" data-w="${escapeHtml(l)}">🔊 ${escapeHtml(l)}</button>`).join('')}</div>` : '') ||
      '<p class="note">В этом уроке повторяем изученное — переходи дальше.</p>';
  } else if (step === 2) {
    body = p.grams.length ? p.grams.map(g => {
      const ex = g.items.filter(i => i.t === 'gap').slice(0, 2).map(i => i.q.replace('___', `<b>${i.a[i.c]}</b>`));
      return `<div class="panel ls-rule"><h3>${g.e} ${g.title}</h3><p>${g.rule}<br><span class="uz">${g.ruleUz}</span></p>
        ${ex.length ? `<p class="ls-small">Например:</p>${ex.map(e => `<p class="ls-exl">${e}</p>`).join('')}` : ''}</div>`;
    }).join('') : `<div class="panel"><p>В этом уроке нет нового правила — учим слова и читаем.<br><span class="uz">Bu darsda yangi qoida yo'q.</span></p></div>`;
  } else if (step === 3) {
    const links = t.links.map(l => ({ l, i: linkInfo(l) })).filter(x => x.i);
    body = hint('Выполни упражнения. Сделанные отмечаются галочкой.', "Mashqlarni bajar. Bajarilganlari belgilanadi.") +
      `<div class="hw-list">${links.map(x => `<a class="hw-item ${linkDone(x.l) ? 'done' : ''}" href="${x.i.href}" data-ls="1">
        <b>${x.i.label}</b><i>${linkDone(x.l) ? '✓' : 'Начать →'}</i></a>`).join('')}</div>`;
  } else {
    const sc = (progress.scores || {})['lesson:' + t.id];
    body = `<div class="panel ls-goal"><div class="ls-emoji">✅</div><h2>Итоговая проверка</h2>
      <p>6 вопросов по уроку «${t.title}».<br><span class="uz">Dars bo'yicha 6 ta savol.</span></p>
      ${sc ? `<p class="test-score">Лучший результат: <b>${Math.round(sc.best * 100)}%</b></p>` : ''}
      <a class="btn" href="#/lessonquiz/${t.id}">${sc ? '🔁 Пройти ещё раз' : '▶️ Начать проверку'}</a></div>`;
  }
  app.innerHTML = header(t.e + ' ' + t.title, '#/lessons', 'Dars') + nav + body + `<div class="row ls-next">${next}</div>`;
  app.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { speak(b.dataset.w); if (b.classList.contains('card')) reviewSeen(b.dataset.w); });
  app.querySelectorAll('[data-ls]').forEach(a => a.addEventListener('click', () => { window.__hwReturn = `#/lesson/${t.id}~3`; window.__hwLabel = '📅 Назад к уроку'; }));
}
function pageLessonQuiz(id) {
  const t = lessonById(id);
  if (!t) { location.hash = '#/lessons'; return; }
  window.__hwReturn = null;
  runQuiz({ title: 'Проверка: ' + t.title, uz: 'Yakuniy tekshiruv', back: `#/lesson/${t.id}~4`, again: '#/lessonquiz/' + t.id,
    key: 'lesson:' + t.id, questions: lessonQuiz(t), home: [`#/lesson/${t.id}~4`, 'К уроку'] });
}

Object.assign(EXTRA_ROUTES, { lesson: pageLesson, lessonquiz: pageLessonQuiz });
