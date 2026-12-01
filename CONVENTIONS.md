# RedMed — правила верстки

Стек: **Vite 5 + Handlebars partials (vite-plugin-handlebars) + SCSS + vanilla JS (ES modules)**. Без фреймворків і без Tailwind.

Figma: файл `iN57Q0ZSoKyby23zGHC8kR`, сторінка «🎨 Design». UI-кіт: фрейм `1662:24849` («Ui-kit — RedMed»).

## Структура

```
index.html, ui-kit.html, …           сторінки (кожен *.html у корені = окрема сторінка)
src/partials/layout/                 head, header, footer (глобальні шматки)
src/partials/components/             перевикористовувані HTML-компоненти (партіали)
src/partials/kit/kit-<group>.html    демо компонентів групи на сторінці ui-kit.html
src/styles/base/                     _tokens.scss (CSS-змінні), reset, typography, layout
src/styles/components/<group>/       один файл = один компонент: _btn.scss, _input.scss …
src/styles/kit/_<group>.scss         індекс групи: @use '../components/<group>/btn';
src/js/kit/<group>.js                JS групи: export default function init() {…}
src/assets/icons/                    SVG-іконки (вбудовуються helper-ом {{{icon}}})
src/assets/img/                      растрові зображення, логотипи
```

## Правила

1. **Тільки CSS-змінні з `src/styles/base/_tokens.scss`**: кольори `var(--color-*)`, відступи `var(--sp-*)`, радіуси `var(--r-*)`, шрифти `var(--fs-*)` / `var(--fw-*)`, тіні `var(--shadow-*)`. Хардкод кольорів заборонений. Якщо потрібного токена немає, але він є в UI-кіті, додайте його в `_tokens.scss` (лише додавати, не перейменовувати).
2. **BEM**: `.btn`, `.btn--outline`, `.btn__icon`. Стани: `:hover`, `:active`, `:disabled` / `.is-disabled`, `.is-active`, `.is-open`. Для демо станів на сторінці UI-кіту використовуйте модифікатори `.is-hover`, `.is-active`, `.is-disabled`, які дублюють стилі `:hover` / `:active` / `:disabled`.
3. **Іконки**: SVG з Figma в `src/assets/icons/<name>.svg`, вставка `{{{icon "name"}}}`. Helper замінює колір на `currentColor`, тож колір задається через CSS `color`. Для багатоколірних іконок пишіть `{{{icon "name" keep=true}}}`. Перед завантаженням перевірте, чи немає вже такої іконки (`ls src/assets/icons`). Назви іконок мають бути описові: `arrow-up-right`, `close`, `chevron-down`.
4. **Зображення**: тільки локальні файли. Тимчасові URL Figma у коді заборонені.
5. **Адаптив**: desktop-first. Брейкпоінти: `max-width: 1279px`, `1023px`, `767px`. Мобільні значення беруться з мобільних макетів або мобільних варіантів у UI-кіті.
6. **Компонент = партіал + SCSS (+ JS)**. Партіал у `src/partials/components/<name>.html` приймає параметри Handlebars (`{{> btn label="Кнопка" variant="fill"}}`) там, де це доречно.
7. JS без залежностей, ініціалізація через `data-*` атрибути (`data-modal-open="consult"`, `data-accordion`, `data-slider`…).
