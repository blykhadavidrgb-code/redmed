// Мок-дані для мультипошуку (header dropdown, мобільний пошук, search.html).
// Назви/зображення — з макетів Figma (секція «Мультипошук» 661:23200) і каталогу.
// На бекенді замінюється відповіддю API з тією ж формою об'єктів.

const img = (p) => new URL(`../../assets/img/${p}`, import.meta.url).href;

const IMG = {
  sigma: img('products/centrifuge-sigma-6-16ks.png'),
  sigmaAlt: img('products/centrifuge-sigma.png'),
  ld6: img('search/centrifuge-ld6.webp'),
  cellsep: img('search/centrifuge-cellsep.webp'),
  dd5g: img('search/centrifuge-dd5g.webp'),
  rotor: img('products/rotor-11805.png'),
  thermobag: img('products/thermobag-10l.png'),
  autoclave: img('search/autoclave.png'),
  galleryCentrifuge1: img('menu/gallery-centrifuge-1.png'),
  galleryCentrifuge2: img('menu/gallery-centrifuge-2.png'),
  containers: img('cards/equipment-containers.png'),
  fridges: img('cards/hero-fridges.png'),
  dirSterilization: img('menu/dir-sterilization.png'),
  dirBlood: img('menu/dir-blood-service.png'),
  dirLab: img('menu/dir-laboratory.png'),
  dirRefrigeration: img('menu/dir-refrigeration.png'),
  dirTransplant: img('menu/dir-transplant.png'),
  dirReanimation: img('menu/dir-reanimation.png'),
};

const P = './product.html';
const C = './category.html';
const A = './article.html';

/** Категорії каталогу */
export const categories = [
  { id: 'c1', title: 'Медичні автоклави', image: IMG.autoclave, href: C, keywords: 'автоклав стерилізатор стерилізація парові' },
  { id: 'c2', title: 'Центрифуги для банків крові', image: IMG.sigma, href: C, keywords: 'центрифуга кров банк' },
  { id: 'c3', title: 'Лабораторні центрифуги', image: IMG.ld6, href: C, keywords: 'центрифуга лабораторія' },
  { id: 'c4', title: 'Ротори та стакани до центрифуг', image: IMG.rotor, href: C, keywords: 'ротор стакан аксесуари центрифуга' },
  { id: 'c5', title: 'Холодильники для зберігання крові', image: IMG.fridges, href: C, keywords: 'холодильник кров зберігання' },
  { id: 'c6', title: 'Медичне холодильне обладнання', image: IMG.dirRefrigeration, href: C, keywords: 'холодильник морозильник холод' },
  { id: 'c7', title: 'Термоконтейнери та термосумки', image: IMG.thermobag, href: C, keywords: 'термосумка термоконтейнер транспортування' },
  { id: 'c8', title: 'Стерилізаційне обладнання', image: IMG.dirSterilization, href: C, keywords: 'стерилізація мийка дезінфекція автоклав' },
  { id: 'c9', title: 'Обладнання для служби крові', image: IMG.dirBlood, href: C, keywords: 'кров донор служба' },
  { id: 'c10', title: 'Лабораторне обладнання та витратні матеріали', image: IMG.dirLab, href: C, keywords: 'лабораторія витратні' },
  { id: 'c11', title: 'Обладнання для трансплантації органів', image: IMG.dirTransplant, href: C, keywords: 'трансплантація органи перфузія' },
  { id: 'c12', title: 'Реанімаційне обладнання', image: IMG.dirReanimation, href: C, keywords: 'реанімація' },
];

/** Товари */
export const products = [
  { id: 'p1', title: 'Центрифуга для банків крові SIGMA 6-16КS на 4 стакани по 1000 мл. для четверних контейнерів з кров’ю', category: 'Центрифуги для банків крові', brand: 'Sigma', image: IMG.sigma, href: P },
  { id: 'p2', title: 'Центрифуга підлогова з охолодженням та ротором на 4 стакани модель LD-6', category: 'Лабораторні центрифуги', brand: 'Dong Duong', image: IMG.ld6, href: P },
  { id: 'p3', title: 'Центрифуга для банків крові CELLSEP 6/720R на 6 стаканів для 12-ти потрійних/четверних контейнерів з кров’ю', category: 'Центрифуги для банків крові', brand: 'Alcor', image: IMG.cellsep, href: P },
  { id: 'p4', title: 'Центрифуга підлогова низькошвидкісна з охолодженням DD-5G', category: 'Лабораторні центрифуги', brand: 'Dong Duong', image: IMG.dd5g, href: P },
  { id: 'p5', title: 'Центрифуга настільна SIGMA 4-16KS з охолодженням', category: 'Лабораторні центрифуги', brand: 'Sigma', image: IMG.sigmaAlt, href: P },
  { id: 'p6', title: 'Ротор кутовий 11805 для центрифуг SIGMA', category: 'Ротори та стакани до центрифуг', brand: 'Sigma', image: IMG.rotor, href: P },
  { id: 'p7', title: 'Центрифуга SIGMA 8KS для банків крові на 6 стаканів', category: 'Центрифуги для банків крові', brand: 'Sigma', image: IMG.galleryCentrifuge1, href: P },
  { id: 'p8', title: 'Центрифуга SIGMA 8KBS з охолодженням для контейнерів з кров’ю', category: 'Центрифуги для банків крові', brand: 'Sigma', image: IMG.galleryCentrifuge2, href: P },
  { id: 'p9', title: 'Термосумка медична на 10 л для транспортування компонентів крові', category: 'Термоконтейнери та термосумки', brand: 'Kaltek', image: IMG.thermobag, href: P },
  { id: 'p10', title: 'Термоконтейнер для транспортування органів і тканин', category: 'Термоконтейнери та термосумки', brand: 'Kaltek', image: IMG.containers, href: P },
  { id: 'p11', title: 'Холодильник для зберігання крові на 370 л зі скляними дверима', category: 'Холодильники для зберігання крові', brand: 'Haier', image: IMG.fridges, href: P },
  { id: 'p12', title: 'Холодильник для банку крові на 700 л з реєстратором температури', category: 'Холодильники для зберігання крові', brand: 'Haier', image: IMG.fridges, href: P },
  { id: 'p13', title: 'Морозильник для плазми −40 °C на 400 л', category: 'Медичне холодильне обладнання', brand: 'Haier', image: IMG.dirRefrigeration, href: P },
  { id: 'p14', title: 'Фармацевтичний холодильник +2…+8 °C на 300 л', category: 'Медичне холодильне обладнання', brand: 'Coolermed', image: IMG.dirRefrigeration, href: P },
  { id: 'p15', title: 'Автоклав паровий настільний клас B на 18 л', category: 'Медичні автоклави', brand: 'SMEG Instruments', image: IMG.autoclave, href: P },
  { id: 'p16', title: 'Автоклав паровий настільний клас B на 24 л з принтером', category: 'Медичні автоклави', brand: 'SMEG Instruments', image: IMG.autoclave, href: P },
  { id: 'p17', title: 'Автоклав вертикальний на 75 л для лабораторій', category: 'Медичні автоклави', brand: 'Strub', image: IMG.autoclave, href: P },
  { id: 'p18', title: 'Автоклав прохідний великої місткості для ЦСВ', category: 'Медичні автоклави', brand: 'Gilardoni', image: IMG.dirSterilization, href: P },
  { id: 'p19', title: 'Мийно-дезінфекційна машина для інструментів WD 290', category: 'Стерилізаційне обладнання', brand: 'SMEG Instruments', image: IMG.dirSterilization, href: P },
  { id: 'p20', title: 'Стерилізатор низькотемпературний плазмовий на 100 л', category: 'Стерилізаційне обладнання', brand: 'SMEG Instruments', image: IMG.dirSterilization, href: P },
  { id: 'p21', title: 'Запаювач трубок контейнерів з кров’ю портативний', category: 'Обладнання для служби крові', brand: 'Deko', image: IMG.dirBlood, href: P },
  { id: 'p22', title: 'Ваги-змішувач для забору донорської крові', category: 'Обладнання для служби крові', brand: 'Deko', image: IMG.dirBlood, href: P },
  { id: 'p23', title: 'Плазмаекстрактор автоматичний для розділення компонентів крові', category: 'Обладнання для служби крові', brand: 'Diesse', image: IMG.dirBlood, href: P },
  { id: 'p24', title: 'Розморожувач плазми на 8 контейнерів', category: 'Обладнання для служби крові', brand: 'Ebers', image: IMG.dirBlood, href: P },
  { id: 'p25', title: 'Аналізатор ШОЕ автоматичний VES-MATIC', category: 'Лабораторне обладнання та витратні матеріали', brand: 'Diesse', image: IMG.dirLab, href: P },
  { id: 'p26', title: 'Термостат лабораторний суховоздушний на 50 л', category: 'Лабораторне обладнання та витратні матеріали', brand: 'Alcor', image: IMG.dirLab, href: P },
  { id: 'p27', title: 'Система перфузії нирок для трансплантації', category: 'Обладнання для трансплантації органів', brand: 'Sensacore', image: IMG.dirTransplant, href: P },
  { id: 'p28', title: 'Контейнер для транспортування донорських органів з охолодженням', category: 'Обладнання для трансплантації органів', brand: 'Kaltek', image: IMG.containers, href: P },
  { id: 'p29', title: 'Монітор пацієнта реанімаційний 12 дюймів', category: 'Реанімаційне обладнання', brand: 'Ebers', image: IMG.dirReanimation, href: P },
  { id: 'p30', title: 'Стакани до центрифуги SIGMA на 1000 мл (комплект 4 шт.)', category: 'Ротори та стакани до центрифуг', brand: 'Sigma', image: IMG.rotor, href: P },
];

/** Статті (Медіа) */
export const articles = [
  { id: 'a1', title: 'Стандарти стерилізації: роль сучасних автоклавів у медичній практиці', meta: 'Спеціалісту', href: A },
  { id: 'a2', title: 'Еволюція автоклавування: від перших систем до інтелектуальних медичних стерилізаторів', meta: 'Стаття', href: A },
  { id: 'a3', title: 'Як обрати автоклав для стоматологічного кабінету: класи N, S та B', meta: 'Стаття', href: A },
  { id: 'a4', title: 'Валідація автоклавів: що потрібно знати медичному закладу', meta: 'Спеціалісту', href: A },
  { id: 'a5', title: 'Центрифугування компонентів крові: режими та типові помилки', meta: 'Спеціалісту', href: A },
  { id: 'a6', title: 'Холодовий ланцюг: як правильно зберігати компоненти крові', meta: 'Стаття', href: A },
  { id: 'a7', title: 'Що варто знати донору перед першою здачею крові', meta: 'Донору', href: A },
  { id: 'a8', title: 'Догляд за автоклавом: щоденне обслуговування та контроль циклів', meta: 'Спеціалісту', href: A },
  { id: 'a9', title: 'Транспортування органів для трансплантації: сучасні рішення', meta: 'Новини', href: A },
  { id: 'a10', title: 'Стерилізаційне відділення під ключ: досвід обласної лікарні', meta: 'Новини', href: A },
];

/** Популярні запити — підказки для порожнього результату */
export const popularQueries = ['Автоклав', 'Центрифуга', 'Холодильник для крові', 'Термосумка', 'SIGMA'];

/** Кириличні написання брендів — щоб «сигма» знаходила SIGMA */
const BRAND_ALIASES = {
  Sigma: 'сигма сігма', Haier: 'хаєр хаер', Kaltek: 'калтек', Alcor: 'алкор', Deko: 'деко', Diesse: 'діессе дієссе',
  Ebers: 'еберс', Strub: 'штруб', Gilardoni: 'джилардоні', Coolermed: 'кулермед', Sensacore: 'сенсакор',
  'SMEG Instruments': 'смег', 'Dong Duong': 'донг дуонг',
};

const norm = (s) => String(s || '').toLowerCase().replace(/[’'`ʼ]/g, '’').replace(/ё/g, 'е').trim();

/** Пошук по всіх типах. Повертає { categories, products, articles, total } */
export function searchAll(query) {
  const q = norm(query);
  if (q.length < 2) return { categories: [], products: [], articles: [], total: 0 };
  const words = q.split(/\s+/).filter(Boolean);
  const hit = (text) => { const t = norm(text); return words.every((w) => t.includes(w)); };
  const res = {
    categories: categories.filter((c) => hit(`${c.title} ${c.keywords}`)),
    products: products.filter((p) => hit(`${p.title} ${p.category} ${p.brand} ${BRAND_ALIASES[p.brand] || ''}`)),
    articles: articles.filter((a) => hit(`${a.title} ${a.meta}`)),
  };
  // Товари, де збіг у назві, — першими
  res.products.sort((a, b) => Number(!hit(a.title)) - Number(!hit(b.title)));
  res.total = res.categories.length + res.products.length + res.articles.length;
  return res;
}
