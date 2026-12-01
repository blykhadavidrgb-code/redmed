// Демо-дані каталогу (макет Figma «Каталог» 1239:70515). На бекенді замінюються реальними.
// Товар: id, title, category (підпис у списку), dir (напрям), brand (id виробника), img, href,
//        price (₴, для фільтра/сортування), pop (популярність), date (для «новинок»),
//        params: { container: ['single'|'double'|'triple'|'quad'], port: 'no'|'yes', force (x g), speed (об/хв) }
const img = (name) => new URL(`../../assets/img/catalog/${name}.webp`, import.meta.url).href;

export const IMAGES = {
  thermobag: img('p-thermobag'),
  freezer: img('p-freezer'),
  stabilizer: img('p-stabilizer'),
  logger: img('p-logger'),
  sigma616: img('p-centrifuge-6-16ks'),
  cellsep: img('p-centrifuge-cellsep'),
  sigma8: img('p-centrifuge-8kbs'),
};

// Напрями каталогу (catalog.html). sub — підкатегорії, що відкриваються на catalog.html?dir=<key>
export const DIRECTIONS = [
  { key: 'blood', title: 'Обладнання <b>для системи крові</b>', name: 'Обладнання для системи крові', img: img('dir-blood') },
  { key: 'cold', title: '<b>Холодильне</b> обладнання', name: 'Холодильне обладнання', img: img('dir-cold') },
  {
    key: 'lab',
    title: '<b>Лабораторне</b> обладнання',
    name: 'Лабораторне обладнання та витратні матеріали',
    img: img('dir-lab'),
    sub: [
      { title: 'Портативні <b>венозні сканери</b>', img: img('sub-scanners') },
      { title: 'Лабораторні <b>та медичні автоклави</b>', img: img('sub-autoclaves') },
      { title: '<b>Витяжні ламінарні</b> шафи', img: img('sub-laminar') },
      { title: '<b>Кліматичні камери</b> лабораторні', img: img('sub-climate') },
      { title: '<b>Інкубатори</b> CO2', img: img('sub-incubators') },
      { title: '<b>Аналізатори</b> лабораторні та медичні', img: img('sub-analyzers') },
    ],
  },
  { key: 'steril', title: 'Обладнання <b>для стерилізації</b>', name: 'Обладнання для стерилізації', img: img('dir-steril') },
  { key: 'transplant', title: 'Обладнання <b>для трансплантології</b>', name: 'Обладнання для трансплантології', img: img('dir-transplant') },
  { key: 'dental', title: '<b>Стоматологічне</b> обладнання', name: 'Стоматологічне обладнання', img: img('dir-dental') },
];

export const BRANDS = [
  { id: 'ravimed', name: 'RAVIMED Sp.z.o.o', country: 'Польща' },
  { id: 'tianhe', name: 'Jiaxing Tianhe', country: 'Китай' },
  { id: 'sigma', name: 'SIGMA', country: 'Німеччина' },
  { id: 'elitech', name: 'Elitech', country: 'Велика Британія' },
];

export const CONTAINERS = [
  { id: 'single', name: 'одинарний' },
  { id: 'double', name: 'подвійний' },
  { id: 'triple', name: 'потрійний' },
  { id: 'quad', name: 'четверний' },
];

export const PORTS = [
  { id: 'no', name: 'без порту' },
  { id: 'yes', name: 'з портом' },
];

// Максимальна відцентрова сила (x g): бакети
export const FORCES = [
  { id: 'f1', name: 'до 10,000 x g', min: 0, max: 10000 },
  { id: 'f2', name: 'від 10,001 до 20,000 x g', min: 10001, max: 20000 },
  { id: 'f3', name: 'від 20,001 до 30,000 x g', min: 20001, max: 30000 },
  { id: 'f4', name: 'від 30,001 x g і більше', min: 30001, max: Infinity },
];

export const SPEED_RANGE = { min: 1000, max: 30000, from: 5000, to: 18000 };
export const PRICE_RANGE = { min: 50000, max: 12000000 };

export const SORTS = [
  { id: 'popular', name: 'За популярністю' },
  { id: 'new', name: 'Спочатку новинки' },
  { id: 'price-asc', name: 'Від дешевих до дорогих' },
  { id: 'price-desc', name: 'Від дорогих до дешевих' },
  { id: 'name', name: 'За назвою (А–Я)' },
];

const P = (id, title, category, dir, brand, im, price, pop, date, params) => ({
  id: `cat-${id}`, title, category, dir, brand, img: IMAGES[im], href: './product.html', price, pop, date, params,
});

export const PRODUCTS = [
  P(1, 'Термосумка на 10 л для перевезення вакцин', 'Холодильне обладнання', 'cold', 'ravimed', 'thermobag', 62000, 100, '2026-03-02', { container: ['single'], port: 'no', force: 0, speed: 0 }),
  P(2, 'Морозильник для плазми крові −40°C', 'Холодильне обладнання', 'cold', 'tianhe', 'freezer', 480000, 99, '2026-05-14', { container: ['double', 'triple'], port: 'no', force: 0, speed: 0 }),
  P(3, 'Стабілізатор напруги LP-W-8500RD (5100 Вт / 7 ступ.)', 'Супутнє обладнання', 'lab', 'tianhe', 'stabilizer', 54000, 98, '2025-11-20', { container: ['single'], port: 'yes', force: 0, speed: 0 }),
  P(4, 'Логер температури та вологості з Bluetooth', 'Температурний моніторинг', 'cold', 'elitech', 'logger', 58000, 97, '2026-06-01', { container: ['single'], port: 'yes', force: 0, speed: 0 }),
  P(5, 'Центрифуга для банків крові SIGMA 6-16KS на 4 стакани по 1000 мл для четверних контейнерів з кров’ю', 'Центрифуги', 'lab', 'sigma', 'sigma616', 2450000, 97, '2026-02-10', { container: ['triple', 'quad'], port: 'no', force: 6870, speed: 5500 }),
  P(6, 'Центрифуга для банків крові CELLSEP 6/720R на 6 стаканів для потрійних контейнерів', 'Центрифуги', 'lab', 'ravimed', 'cellsep', 2980000, 88, '2026-04-22', { container: ['double', 'triple'], port: 'no', force: 5900, speed: 4600 }),
  P(7, 'Центрифуга для банків крові SIGMA 8KBS на 6 стаканів для 12-ти потрійних/четверних контейнерів з кров’ю', 'Центрифуги', 'lab', 'sigma', 'sigma8', 3100000, 99, '2026-07-08', { container: ['triple', 'quad'], port: 'yes', force: 7100, speed: 4700 }),
  P(8, 'Холодильник фармацевтичний засклений на 500 літрів', 'Холодильне обладнання', 'cold', 'tianhe', 'freezer', 210000, 84, '2025-12-12', { container: ['single'], port: 'no', force: 0, speed: 0 }),
  P(9, 'Система дистанційного моніторингу температури (Wi-Fi датчик)', 'Температурний моніторинг', 'cold', 'elitech', 'logger', 96000, 80, '2026-08-19', { container: ['single'], port: 'yes', force: 0, speed: 0 }),
  P(10, 'Морозильник для ультранизьких температур ТМ MELING на 50 л. з вбудованим моніторингом температури (−10…−86°C)', 'Холодильне обладнання', 'cold', 'tianhe', 'freezer', 690000, 79, '2026-09-03', { container: ['single'], port: 'no', force: 0, speed: 0 }),
  P(11, 'Центрифуга лабораторна SIGMA 3-16KL з охолодженням', 'Центрифуги', 'lab', 'sigma', 'sigma616', 1250000, 86, '2026-01-15', { container: ['single', 'double'], port: 'yes', force: 24000, speed: 15300 }),
  P(12, 'Центрифуга високошвидкісна CELLSEP 4/720R', 'Центрифуги', 'lab', 'ravimed', 'cellsep', 1890000, 74, '2025-10-02', { container: ['double'], port: 'no', force: 18500, speed: 13800 }),
  P(13, 'Центрифуга для банків крові SIGMA 8KS на 6 стаканів', 'Центрифуги', 'lab', 'sigma', 'sigma8', 2750000, 83, '2026-03-28', { container: ['quad'], port: 'no', force: 8300, speed: 4900 }),
  P(14, 'Термоконтейнер на 25 л для транспортування компонентів крові', 'Холодильне обладнання', 'blood', 'ravimed', 'thermobag', 85000, 77, '2026-05-30', { container: ['single', 'double'], port: 'no', force: 0, speed: 0 }),
  P(15, 'Морозильник для плазми крові −30°C на 278 л', 'Холодильне обладнання', 'blood', 'tianhe', 'freezer', 395000, 72, '2025-09-18', { container: ['triple'], port: 'no', force: 0, speed: 0 }),
  P(16, 'Стабілізатор напруги LP-W-5000RD (3500 Вт / 7 ступ.)', 'Супутнє обладнання', 'lab', 'tianhe', 'stabilizer', 50000, 70, '2025-08-11', { container: ['single'], port: 'yes', force: 0, speed: 0 }),
  P(17, 'Логер температури з USB-інтерфейсом і дисплеєм', 'Температурний моніторинг', 'cold', 'elitech', 'logger', 52000, 69, '2026-10-05', { container: ['single'], port: 'yes', force: 0, speed: 0 }),
  P(18, 'Центрифуга мікролабораторна SIGMA 1-16K', 'Центрифуги', 'lab', 'sigma', 'sigma616', 640000, 76, '2026-06-21', { container: ['single'], port: 'yes', force: 32000, speed: 17500 }),
  P(19, 'Центрифуга для банків крові CELLSEP 6/1000R на 6 стаканів по 1000 мл', 'Центрифуги', 'lab', 'ravimed', 'cellsep', 3450000, 81, '2026-11-02', { container: ['triple', 'quad'], port: 'no', force: 6200, speed: 4400 }),
  P(20, 'Центрифуга рефрижераторна SIGMA 4-16KS', 'Центрифуги', 'lab', 'sigma', 'sigma8', 1680000, 78, '2025-12-30', { container: ['double', 'triple'], port: 'yes', force: 21000, speed: 15000 }),
  P(21, 'Термосумка на 5 л для перевезення вакцин', 'Холодильне обладнання', 'cold', 'ravimed', 'thermobag', 51000, 66, '2025-07-07', { container: ['single'], port: 'no', force: 0, speed: 0 }),
  P(22, 'Холодильник для зберігання крові на 300 л', 'Холодильне обладнання', 'blood', 'tianhe', 'freezer', 330000, 73, '2026-02-26', { container: ['double', 'triple', 'quad'], port: 'no', force: 0, speed: 0 }),
  P(23, 'Система моніторингу температури з GSM-модулем', 'Температурний моніторинг', 'transplant', 'elitech', 'logger', 128000, 64, '2026-04-09', { container: ['single'], port: 'yes', force: 0, speed: 0 }),
  P(24, 'Центрифуга для банків крові SIGMA 6-16KHS на 4 стакани', 'Центрифуги', 'lab', 'sigma', 'sigma616', 2290000, 71, '2026-08-01', { container: ['quad'], port: 'no', force: 6700, speed: 5200 }),
];
