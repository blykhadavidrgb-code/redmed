import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readdirSync } from 'fs';
import handlebars from 'vite-plugin-handlebars';
import { readFileSync } from 'fs';

/**
 * {{{icon "name"}}} — вбудовує SVG з src/assets/icons/name.svg.
 * Кольори stroke/fill замінюються на currentColor (керуємо через CSS color).
 * {{{icon "name" keep=true}}} — зберегти оригінальні кольори (прапори, лого).
 * {{{icon "name" class="foo"}}} — додати клас.
 */
function iconHelper(name, options) {
  const hash = (options && options.hash) || {};
  let svg = readFileSync(resolve(__dirname, `src/assets/icons/${name}.svg`), 'utf8');
  svg = svg
    .replace(/\s(preserveAspectRatio|overflow|style)="[^"]*"/g, '')
    .replace(/\sid="[^"]*"/g, '');
  if (!hash.keep) {
    svg = svg.replace(/(stroke|fill)="(?!none)(#[0-9a-fA-F]{3,8}|white|black)"/g, '$1="currentColor"');
  }
  const cls = ['icon', `icon--${name}`, hash.class].filter(Boolean).join(' ');
  return svg.replace('<svg', `<svg class="${cls}" aria-hidden="true" focusable="false"`);
}

const pages = Object.fromEntries(
  readdirSync(__dirname)
    .filter((f) => f.endsWith('.html'))
    .map((f) => [f.replace('.html', ''), resolve(__dirname, f)])
);

export default defineConfig({
  base: './',
  plugins: [
    handlebars({
      helpers: { icon: iconHelper, eq: (a, b) => a === b },
      partialDirectory: [
        resolve(__dirname, 'src/partials/layout'),
        resolve(__dirname, 'src/partials/kit'),
        resolve(__dirname, 'src/partials/components'),
        resolve(__dirname, 'src/partials/home'),
        resolve(__dirname, 'src/partials/search'),
        resolve(__dirname, 'src/partials/popup'),
        resolve(__dirname, 'src/partials/menus'),
      ],
    }),
  ],
  build: { rollupOptions: { input: pages } },
  css: { preprocessorOptions: { scss: { api: 'modern-compiler' } } },
});
