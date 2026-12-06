const header = document.querySelector('.topbar');
const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.main-nav');
const searchToggle = document.querySelector('#searchToggle');
const searchPanel = document.querySelector('#searchPanel');
const searchInput = document.querySelector('#siteSearch');
const searchResults = document.querySelector('#searchResults');
const clearSearch = document.querySelector('#clearSearch');

menuToggle?.addEventListener('click', () => {
  const opened = header.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(opened));
  menuToggle.setAttribute('aria-label', opened ? 'Cerrar menú' : 'Abrir menú');
  menuToggle.textContent = opened ? '×' : '☰';
});

mainNav?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    header.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  });
});

const searchableItems = [
  ['Buzo Eclipse Lunar', 'tienda.html?producto=eclipse'],
  ['Camiseta Lágrima Obsidiana', 'tienda.html?producto=obsidiana'],
  ['Buzo Serpiente del Vacío', 'tienda.html?producto=serpiente'],
  ['Collar Punta de Amatista', 'piedras.html?producto=amatista'],
  ['Anillo Talismán de Labradorita', 'piedras.html?producto=labradorita'],
  ['Pulsera de Turmalina Negra', 'piedras.html?producto=turmalina'],
  ['The Cure', 'tributos.html?producto=cure'],
  ['Prince', 'tributos.html?producto=prince'],
  ['Bowie', 'tributos.html?producto=bowie'],
  ['Iconos', 'tributos.html?producto=iconos']
];

function renderSearchResults() {
  const query = searchInput.value.trim().toLocaleLowerCase('es');
  searchResults.replaceChildren();

  if (!query) {
    searchResults.textContent = 'Escribe para buscar en la colección.';
    return;
  }

  const matches = searchableItems.filter(([name]) => name.toLocaleLowerCase('es').includes(query));
  if (!matches.length) {
    searchResults.textContent = 'No se encontraron resultados.';
    return;
  }

  matches.forEach(([name, url]) => {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = name;
    searchResults.append(link);
  });
}

searchToggle?.addEventListener('click', () => {
  const opening = searchPanel.hidden;
  searchPanel.hidden = !opening;
  searchToggle.setAttribute('aria-expanded', String(opening));
  if (opening) searchInput.focus();
});

searchInput?.addEventListener('input', renderSearchResults);
clearSearch?.addEventListener('click', () => {
  searchInput.value = '';
  renderSearchResults();
  searchInput.focus();
});

document.addEventListener('click', event => {
  if (searchPanel && !searchPanel.hidden && !searchPanel.contains(event.target) && !searchToggle.contains(event.target)) {
    searchPanel.hidden = true;
    searchToggle.setAttribute('aria-expanded', 'false');
  }
});

window.updateCartCount = () => {
  const count = document.querySelector('#cartCount');
  if (!count) return;

  try {
    const cart = JSON.parse(localStorage.getItem('noctvrnal-cart') || '[]');
    count.textContent = String(cart.reduce((total, item) => total + item.quantity, 0));
  } catch (error) {
    count.textContent = '—';
    console.error('No se pudo leer el carrito guardado.', error);
  }
};

window.updateCartCount();
