import '../styles/main.scss';
import buttons from './kit/buttons.js';
import forms from './kit/forms.js';
import cards from './kit/cards.js';
import navigation from './kit/navigation.js';
import modals from './kit/modals.js';
import solutions from './kit/solutions.js';

document.addEventListener('DOMContentLoaded', () => {
  [buttons, forms, cards, navigation, modals, solutions].forEach((init) => {
    try { init(); } catch (e) { console.error(e); }
  });
});
