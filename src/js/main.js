import '../styles/main.scss';
import buttons from './kit/buttons.js';
import forms from './kit/forms.js';
import cards from './kit/cards.js';
import navigation from './kit/navigation.js';
import modals from './kit/modals.js';
import solutions from './kit/solutions.js';
import homeA from './pages/home-a.js';
import homeB from './pages/home-b.js';
import homeC from './pages/home-c.js';
import menus from './pages/menus.js';
import search from './pages/search.js';
import popup from './pages/popup.js';

document.addEventListener('DOMContentLoaded', () => {
  [buttons, forms, cards, navigation, modals, solutions, homeA, homeB, homeC, menus, search, popup].forEach((init) => {
    try { init(); } catch (e) { console.error(e); }
  });
});
