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
import p_catalog from './pages/catalog.js';
import p_product from './pages/product.js';
import p_product2 from './pages/product2.js';
import p_cart from './pages/cart.js';
import p_media from './pages/media.js';
import p_system from './pages/system.js';
import p_contacts from './pages/contacts.js';
import p_about from './pages/about.js';
import p_service from './pages/service.js';
import p_makers from './pages/makers.js';
import p_solution from './pages/solution.js';

document.addEventListener('DOMContentLoaded', () => {
  [buttons, forms, cards, navigation, modals, solutions, homeA, homeB, homeC, menus, search, popup, p_catalog, p_product, p_product2, p_cart, p_media, p_system, p_contacts, p_about, p_service, p_makers, p_solution].forEach((init) => {
    try { init(); } catch (e) { console.error(e); }
  });
});
