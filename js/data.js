// Учебные данные Di.Play (2 класс). t: v — гласная, c — согласная, s — знак
const ALPHABET = [
  { l: 'А', w: 'арбуз', e: '🍉', t: 'v' },
  { l: 'Б', w: 'банан', e: '🍌', t: 'c' },
  { l: 'В', w: 'волк', e: '🐺', t: 'c' },
  { l: 'Г', w: 'гриб', e: '🍄', t: 'c' },
  { l: 'Д', w: 'дом', e: '🏠', t: 'c' },
  { l: 'Е', w: 'ель', e: '🌲', t: 'v' },
  { l: 'Ё', w: 'ёжик', e: '🦔', t: 'v' },
  { l: 'Ж', w: 'жук', e: '🪲', t: 'c' },
  { l: 'З', w: 'зебра', e: '🦓', t: 'c' },
  { l: 'И', w: 'игрушка', e: '🧸', t: 'v' },
  { l: 'Й', w: 'йога', e: '🧘', t: 'c' },
  { l: 'К', w: 'кот', e: '🐱', t: 'c' },
  { l: 'Л', w: 'лиса', e: '🦊', t: 'c' },
  { l: 'М', w: 'мяч', e: '⚽', t: 'c' },
  { l: 'Н', w: 'нос', e: '👃', t: 'c' },
  { l: 'О', w: 'окно', e: '🪟', t: 'v' },
  { l: 'П', w: 'птица', e: '🐦', t: 'c' },
  { l: 'Р', w: 'рыба', e: '🐟', t: 'c' },
  { l: 'С', w: 'солнце', e: '☀️', t: 'c' },
  { l: 'Т', w: 'торт', e: '🎂', t: 'c' },
  { l: 'У', w: 'утка', e: '🦆', t: 'v' },
  { l: 'Ф', w: 'флаг', e: '🚩', t: 'c' },
  { l: 'Х', w: 'хлеб', e: '🍞', t: 'c' },
  { l: 'Ц', w: 'цветок', e: '🌸', t: 'c' },
  { l: 'Ч', w: 'чай', e: '🍵', t: 'c' },
  { l: 'Ш', w: 'шар', e: '🎈', t: 'c' },
  { l: 'Щ', w: 'щётка', e: '🪥', t: 'c' },
  { l: 'Ъ', w: 'подъезд', e: '🏢', t: 's', say: 'твёрдый знак' },
  { l: 'Ы', w: 'сыр', e: '🧀', t: 'v' },
  { l: 'Ь', w: 'конь', e: '🐴', t: 's', say: 'мягкий знак' },
  { l: 'Э', w: 'эскимо', e: '🍦', t: 'v' },
  { l: 'Ю', w: 'юбка', e: '👗', t: 'v' },
  { l: 'Я', w: 'яблоко', e: '🍎', t: 'v' },
];

const SYLL_CONS = ['М', 'Н', 'Л', 'Р', 'С', 'Т', 'П', 'К', 'Б', 'Д', 'В', 'Г'];
const SYLL_VOWELS = ['А', 'О', 'У', 'Ы', 'И'];

// Слова по слогам
const SYLL_WORDS = [
  { s: ['ма', 'ма'], e: '👩' },
  { s: ['па', 'па'], e: '👨' },
  { s: ['ры', 'ба'], e: '🐟' },
  { s: ['ли', 'са'], e: '🦊' },
  { s: ['лу', 'на'], e: '🌙' },
  { s: ['ру', 'ка'], e: '✋' },
  { s: ['но', 'га'], e: '🦵' },
  { s: ['ко', 'за'], e: '🐐' },
  { s: ['со', 'ва'], e: '🦉' },
  { s: ['ут', 'ка'], e: '🦆' },
  { s: ['ко', 'ро', 'ва'], e: '🐄' },
  { s: ['со', 'ба', 'ка'], e: '🐶' },
];

// Тематический словарь: w — русское слово, uz — перевод на узбекский
const THEMES = [
  {
    id: 'pets', name: 'Домашние животные', uz: 'Uy hayvonlari', e: '🐄',
    words: [
      { w: 'кошка', uz: 'mushuk', e: '🐱' }, { w: 'собака', uz: 'it', e: '🐶' },
      { w: 'корова', uz: 'sigir', e: '🐄' }, { w: 'лошадь', uz: 'ot', e: '🐴' },
      { w: 'курица', uz: 'tovuq', e: '🐔' }, { w: 'овца', uz: "qo'y", e: '🐑' },
      { w: 'коза', uz: 'echki', e: '🐐' }, { w: 'утка', uz: "o'rdak", e: '🦆' },
    ],
  },
  {
    id: 'wild', name: 'Дикие животные', uz: 'Yovvoyi hayvonlar', e: '🐻',
    words: [
      { w: 'волк', uz: "bo'ri", e: '🐺' }, { w: 'лиса', uz: 'tulki', e: '🦊' },
      { w: 'медведь', uz: 'ayiq', e: '🐻' }, { w: 'заяц', uz: 'quyon', e: '🐰' },
      { w: 'белка', uz: 'olmaxon', e: '🐿️' }, { w: 'тигр', uz: "yo'lbars", e: '🐯' },
      { w: 'слон', uz: 'fil', e: '🐘' }, { w: 'птица', uz: 'qush', e: '🐦' },
      { w: 'рыба', uz: 'baliq', e: '🐟' },
    ],
  },
  {
    id: 'food', name: 'Еда', uz: 'Ovqat', e: '🍎',
    words: [
      { w: 'хлеб', uz: 'non', e: '🍞' }, { w: 'молоко', uz: 'sut', e: '🥛' },
      { w: 'яблоко', uz: 'olma', e: '🍎' }, { w: 'вода', uz: 'suv', e: '💧' },
      { w: 'чай', uz: 'choy', e: '🍵' }, { w: 'сыр', uz: 'pishloq', e: '🧀' },
      { w: 'яйцо', uz: 'tuxum', e: '🥚' }, { w: 'морковь', uz: 'sabzi', e: '🥕' },
      { w: 'арбуз', uz: 'tarvuz', e: '🍉' }, { w: 'виноград', uz: 'uzum', e: '🍇' },
    ],
  },
  {
    id: 'school', name: 'Школа', uz: 'Maktab', e: '🎒',
    words: [
      { w: 'книга', uz: 'kitob', e: '📖' }, { w: 'ручка', uz: 'ruchka', e: '🖊️' },
      { w: 'карандаш', uz: 'qalam', e: '✏️' }, { w: 'тетрадь', uz: 'daftar', e: '📓' },
      { w: 'портфель', uz: 'portfel', e: '🎒' }, { w: 'учитель', uz: "o'qituvchi", e: '🧑‍🏫' },
      { w: 'ножницы', uz: 'qaychi', e: '✂️' }, { w: 'линейка', uz: "chizg'ich", e: '📏' },
      { w: 'часы', uz: 'soat', e: '⏰' }, { w: 'звонок', uz: "qo'ng'iroq", e: '🔔' },
    ],
  },
  {
    id: 'family', name: 'Семья', uz: 'Oila', e: '👨‍👩‍👧',
    words: [
      { w: 'мама', uz: 'ona', e: '👩' }, { w: 'папа', uz: 'ota', e: '👨' },
      { w: 'бабушка', uz: 'buvi', e: '👵' }, { w: 'дедушка', uz: 'bobo', e: '👴' },
      { w: 'брат', uz: 'aka / uka', e: '👦' }, { w: 'сестра', uz: 'opa / singil', e: '👧' },
      { w: 'малыш', uz: 'chaqaloq', e: '👶' }, { w: 'семья', uz: 'oila', e: '👨‍👩‍👧' },
    ],
  },
  {
    id: 'home', name: 'Дом', uz: 'Uy', e: '🏠',
    words: [
      { w: 'дом', uz: 'uy', e: '🏠' }, { w: 'дверь', uz: 'eshik', e: '🚪' },
      { w: 'окно', uz: 'deraza', e: '🪟' }, { w: 'кровать', uz: 'karavot', e: '🛏️' },
      { w: 'лампа', uz: 'chiroq', e: '💡' }, { w: 'ключ', uz: 'kalit', e: '🔑' },
      { w: 'стул', uz: 'stul', e: '🪑' }, { w: 'чашка', uz: 'piyola', e: '☕' },
    ],
  },
  {
    id: 'nature', name: 'Природа', uz: 'Tabiat', e: '🌳',
    words: [
      { w: 'солнце', uz: 'quyosh', e: '☀️' }, { w: 'луна', uz: 'oy', e: '🌙' },
      { w: 'дерево', uz: 'daraxt', e: '🌳' }, { w: 'цветок', uz: 'gul', e: '🌸' },
      { w: 'дождь', uz: "yomg'ir", e: '🌧️' }, { w: 'снег', uz: 'qor', e: '❄️' },
      { w: 'звезда', uz: 'yulduz', e: '⭐' }, { w: 'гора', uz: "tog'", e: '⛰️' },
    ],
  },
  {
    id: 'body', name: 'Части тела', uz: "Tana a'zolari", e: '🧍',
    words: [
      { w: 'голова', uz: 'bosh', e: '🙂' }, { w: 'глаз', uz: "ko'z", e: '👁️' },
      { w: 'ухо', uz: 'quloq', e: '👂' }, { w: 'нос', uz: 'burun', e: '👃' },
      { w: 'рот', uz: "og'iz", e: '👄' }, { w: 'зуб', uz: 'tish', e: '🦷' },
      { w: 'рука', uz: "qo'l", e: '✋' }, { w: 'нога', uz: 'oyoq', e: '🦵' },
    ],
  },
  {
    id: 'colors', name: 'Цвета', uz: 'Ranglar', e: '🎨',
    words: [
      { w: 'красный', uz: 'qizil', e: '🟥' }, { w: 'синий', uz: "ko'k", e: '🟦' },
      { w: 'зелёный', uz: 'yashil', e: '🟩' }, { w: 'жёлтый', uz: 'sariq', e: '🟨' },
      { w: 'оранжевый', uz: "to'q sariq", e: '🟧' }, { w: 'коричневый', uz: 'jigarrang', e: '🟫' },
      { w: 'белый', uz: 'oq', e: '⬜' }, { w: 'чёрный', uz: 'qora', e: '⬛' },
    ],
  },
  {
    id: 'clothes', name: 'Одежда и обувь', uz: 'Kiyim va poyabzal', e: '👕',
    words: [
      { w: 'футболка', uz: 'futbolka', e: '👕' }, { w: 'платье', uz: "ko'ylak", e: '👗' },
      { w: 'брюки', uz: 'shim', e: '👖' }, { w: 'куртка', uz: 'kurtka', e: '🧥' },
      { w: 'кепка', uz: 'kepka', e: '🧢' }, { w: 'носки', uz: 'paypoq', e: '🧦' },
      { w: 'туфли', uz: 'tufli', e: '👞' }, { w: 'сапоги', uz: 'etik', e: '👢' },
    ],
  },
  {
    id: 'veg', name: 'Овощи и фрукты', uz: 'Sabzavot va mevalar', e: '🥕',
    words: [
      { w: 'помидор', uz: 'pomidor', e: '🍅' }, { w: 'огурец', uz: 'bodring', e: '🥒' },
      { w: 'картошка', uz: 'kartoshka', e: '🥔' }, { w: 'лук', uz: 'piyoz', e: '🧅' },
      { w: 'морковь', uz: 'sabzi', e: '🥕' }, { w: 'груша', uz: 'nok', e: '🍐' },
      { w: 'банан', uz: 'banan', e: '🍌' }, { w: 'лимон', uz: 'limon', e: '🍋' },
    ],
  },
  {
    id: 'numbers', name: 'Числа', uz: 'Sonlar', e: '🔢',
    words: [
      { w: 'один', uz: 'bir', e: '1️⃣' }, { w: 'два', uz: 'ikki', e: '2️⃣' }, { w: 'три', uz: 'uch', e: '3️⃣' },
      { w: 'четыре', uz: "to'rt", e: '4️⃣' }, { w: 'пять', uz: 'besh', e: '5️⃣' }, { w: 'шесть', uz: 'olti', e: '6️⃣' },
      { w: 'семь', uz: 'yetti', e: '7️⃣' }, { w: 'восемь', uz: 'sakkiz', e: '8️⃣' }, { w: 'девять', uz: "to'qqiz", e: '9️⃣' },
      { w: 'десять', uz: "o'n", e: '🔟' },
    ],
  },
  {
    id: 'room', name: 'В комнате', uz: 'Xonada', e: '🛋️',
    words: [
      { w: 'диван', uz: 'divan', e: '🛋️' }, { w: 'ваза', uz: 'vaza', e: '🏺' },
      { w: 'кресло', uz: 'kreslo', e: '💺' }, { w: 'телевизор', uz: 'televizor', e: '📺' },
      { w: 'шкаф', uz: 'shkaf', e: '🗄️' }, { w: 'картина', uz: 'rasm', e: '🖼️' },
      { w: 'игрушка', uz: "o'yinchoq", e: '🧸' }, { w: 'зеркало', uz: "ko'zgu", e: '🪞' },
    ],
  },
  {
    id: 'hygiene', name: 'Умываемся', uz: 'Yuvinamiz', e: '🧼',
    words: [
      { w: 'мыло', uz: 'sovun', e: '🧼' }, { w: 'щётка', uz: "cho'tka", e: '🪥' },
      { w: 'губка', uz: 'gubka', e: '🧽' }, { w: 'душ', uz: 'dush', e: '🚿' },
      { w: 'ванна', uz: 'vanna', e: '🛁' }, { w: 'вода', uz: 'suv', e: '💧' },
    ],
  },
  {
    id: 'jobs', name: 'Профессии', uz: 'Kasblar', e: '👩‍⚕️',
    words: [
      { w: 'врач', uz: 'shifokor', e: '🧑‍⚕️' }, { w: 'пилот', uz: 'uchuvchi', e: '🧑‍✈️' },
      { w: 'повар', uz: 'oshpaz', e: '🧑‍🍳' }, { w: 'строитель', uz: 'quruvchi', e: '👷' },
      { w: 'полицейский', uz: 'politsiyachi', e: '👮' }, { w: 'фермер', uz: 'fermer', e: '🧑‍🌾' },
      { w: 'пожарный', uz: "o't o'chiruvchi", e: '🧑‍🚒' }, { w: 'художник', uz: 'rassom', e: '🧑‍🎨' },
    ],
  },
  {
    id: 'space', name: 'Космос', uz: 'Koinot', e: '🚀',
    words: [
      { w: 'ракета', uz: 'raketa', e: '🚀' }, { w: 'космонавт', uz: 'kosmonavt', e: '🧑‍🚀' },
      { w: 'планета', uz: 'sayyora', e: '🪐' }, { w: 'земля', uz: 'Yer', e: '🌍' },
      { w: 'звезда', uz: 'yulduz', e: '⭐' }, { w: 'луна', uz: 'oy', e: '🌙' },
    ],
  },
];

const ALL_WORDS = THEMES.flatMap(t => t.words).filter((w, i, a) => a.findIndex(x => x.e === w.e) === i && a.findIndex(x => x.w === w.w) === i);
