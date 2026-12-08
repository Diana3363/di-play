// ===== Di.Play — переключатель RU / UZ =====
// UZ: рядом с русским текстом видны подсказки на узбекском (для начинающих).
// RU: только русский язык — для тех, кто уже понимает (погружение в язык).
const LANG_KEY = 'diplay-lang';
let uiLang = (() => { try { return localStorage.getItem(LANG_KEY) || 'uz'; } catch (e) { return 'uz'; } })();

// Перевод кнопок и сообщений. Ключ — русский текст без эмодзи, цифр и знаков.
const UZ_UI = {
  'в тетради': 'Daftarda', 'напечатать': 'Klaviaturada yozish', 'проверил а': 'Tekshirdim', 'я пересказал а': 'Aytib berdim',
  'запиши рассказ': 'Hikoyani yozib ol', 'перескажи': 'Qayta hikoya qil', 'послушать': 'Tinglash', 'карта слов': "So'zlar xaritasi",
  'мои слова': "Mening so'zlarim", 'учить слова': "So'zlarni o'rganish", 'другие темы': 'Boshqa mavzular', 'карточки слов': "So'z kartochkalari",
  'повторить слова': "So'zlarni takrorlash", 'к раскраскам': "Bo'yashga", 'к сказкам': 'Ertaklarga', 'к слогам': "Bo'g'inlarga",
  'ещё раз': 'Yana bir bor', 'к играм': "O'yinlarga", 'к словам': "So'zlarga", 'к письму': 'Yozishga',
  'к говорению': 'Gapirishga', 'к урокам': 'Darslarga', 'дальше': 'Keyingisi', 'готово': 'Tayyor',
  'проверить': 'Tekshirish', 'стереть': "O'chirish", 'понятно': 'Tushunarli', 'начать заново': 'Qaytadan boshlash',
  'ответить на вопросы': 'Savollarga javob ber', 'показать текст': "Matnni ko'rsat", 'скрыть текст': 'Matnni yashir',
  'подсказка': 'Yordam', 'подсказка картинка': 'Yordam: rasm', 'послушай': 'Tingla', 'скажи': 'Ayt',
  'послушай себя': "O'zingni tingla", 'стоп': "To'xta", 'да': 'Ha', 'верно': "To'g'ri", 'неверно': "Noto'g'ri",
  'послушать диалог ещё раз': 'Dialogni yana tingla', 'повторять': 'Takrorlash', 'новые слова': "Yangi so'zlar",
  'скачать всё мб': 'Hammasini yuklab olish', 'скачиваю': 'Yuklanmoqda', 'установить': "O'rnatish",
  'установить на телефон': "Telefonga o'rnatish", 'читать': "O'qish", 'слушать': 'Tinglash',
  'попробуй ещё раз': "Yana urinib ko'r", 'не так попробуй ещё': "Unday emas. Yana urinib ko'r!",
  'не тот порядок попробуй ещё': "Tartib noto'g'ri. Yana urinib ko'r!", 'такого слова нет ищи ещё': "Bunday so'z yo'q. Yana qidir!",
  'есть ошибка послушай ещё раз и исправь': "Xato bor. Yana tingla va tuzat.", 'обведи букву полностью': "Harfni oxirigacha ustidan chizib chiq.",
  'старайся не выходить за линию': 'Chiziqdan chiqmaslikka harakat qil.',
  'нет доступа к микрофону разреши его в браузере': 'Mikrofonga ruxsat yo\'q. Brauzerda ruxsat ber.',
  'слишком быстро прочитай весь текст и потом нажми стоп': "Juda tez! Butun matnni o'qi, keyin «To'xta»ni bos.",
  'начать': 'Boshlash', 'копировать': 'Nusxalash', 'отправить': 'Yuborish', 'отправить результат учителю': "Natijani o'qituvchiga yuborish",
  'к домашнему заданию': 'Uy vazifasiga', 'код скопирован': 'Kod nusxalandi!',
  'молодец': 'Barakalla!', 'отлично': "A'lo!", 'супер': 'Zo\'r!', 'умница': 'Qoyil!', 'правильно': "To'g'ri!",
};
const uzKey = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
const UZ_MAP = Object.fromEntries(Object.entries(UZ_UI).map(([k, v]) => [uzKey(k), v]));

function translateUi(root) {
  if (uiLang !== 'uz' || !root) return;
  root.querySelectorAll('button, a.btn, .feedback').forEach(b => {
    // варианты ответов, карточки слов и клавиши не переводим — это задание
    if (b.matches('.opt, .ans, .card, .sent, .key, .wtile, .ltile, .syll, .mcard, .fw-cell, .sw-pic, .vc, .pal, .cw, .rt-card, .rt-tick, .mw-w, .ex-say, .clr-say, .board-btn, .sy-tile, .sy-pic, .sy-slot, .pick-name')) return;
    if (b.querySelector('.tr, .uz')) return;
    const uz = UZ_MAP[uzKey(b.textContent)];
    if (!uz) return;
    const t = document.createElement(b.classList.contains('feedback') ? 'span' : 'small');
    t.className = 'uz tr'; t.textContent = uz;
    b.appendChild(t);
  });
}
let trPending = false;
const trObserver = new MutationObserver(() => {
  if (trPending) return;
  trPending = true;
  requestAnimationFrame(() => { trPending = false; translateUi(document.getElementById('app')); });
});

function applyLang() {
  document.body.classList.toggle('ru-only', uiLang === 'ru');
  document.documentElement.lang = uiLang === 'ru' ? 'ru' : 'ru-UZ';
  document.querySelectorAll('.lang-switch button').forEach(b => {
    b.classList.toggle('on', b.dataset.l === uiLang);
    b.setAttribute('aria-pressed', b.dataset.l === uiLang);
  });
  const app = document.getElementById('app');
  if (uiLang === 'uz') translateUi(app);
  else app.querySelectorAll('.tr').forEach(t => t.remove());
}
function setLang(l) {
  uiLang = l;
  try { localStorage.setItem(LANG_KEY, l); } catch (e) {}
  applyLang();
}

document.querySelectorAll('.lang-switch button').forEach(b => b.onclick = () => setLang(b.dataset.l));
trObserver.observe(document.getElementById('app'), { childList: true, subtree: true, characterData: true });
applyLang();
