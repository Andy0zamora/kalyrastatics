const collections = {
  ropa: [
    { id: 'eclipse', name: 'BUZO ECLIPSE LUNAR', price: 129, category: 'buzo', image: 'apparel-1.jpg', description: 'Buzo negro de edición limitada con diseño gráfico lunar.' },
    { id: 'obsidiana', name: 'CAMISETA LÁGRIMA OBSIDIANA', price: 69, category: 'camiseta', image: 'apparel-2.jpg', description: 'Camiseta negra con ilustración de estética alternativa.' },
    { id: 'serpiente', name: 'BUZO SERPIENTE DEL VACÍO', price: 129, category: 'buzo', image: 'apparel-3.jpg', description: 'Buzo negro ilustrado, hecho para quienes viven al margen.' }
  ],
  piedras: [
    { id: 'amatista', name: 'COLLAR PUNTA DE AMATISTA', price: 159, category: 'collar', image: 'stone-main.jpg', description: 'Colgante de amatista para la colección ritual.' },
    { id: 'labradorita', name: 'ANILLO TALISMÁN DE LABRADORITA', price: 129, category: 'anillo', image: 'stone-2.jpg', description: 'Talismán de labradorita inspirado en los adornos rituales.' },
    { id: 'turmalina', name: 'PULSERA DE TURMALINA NEGRA', price: 99, category: 'pulsera', image: 'stone-3.jpg', description: 'Pulsera de turmalina negra para el día a día.' }
  ],
  tributos: [
    { id: 'cure', name: 'THE CURE', price: null, category: 'tributo', image: 'music-1.jpg', description: 'Colección tributo. Los productos individuales y sus precios aún no están definidos.' },
    { id: 'prince', name: 'PRINCE', price: null, category: 'tributo', image: 'music-2.jpg', description: 'Colección tributo. Los productos individuales y sus precios aún no están definidos.' },
    { id: 'bowie', name: 'BOWIE', price: null, category: 'tributo', image: 'music-3.jpg', description: 'Colección tributo. Los productos individuales y sus precios aún no están definidos.' },
    { id: 'iconos', name: 'ICONOS', price: null, category: 'tributo', image: 'music-4.jpg', description: 'Colección tributo. Los productos individuales y sus precios aún no están definidos.' }
  ]
};

const page = document.querySelector('[data-collection]');
const products = collections[page.dataset.collection];
const catalog = document.querySelector('#catalog');
const category = document.querySelector('#category');
const sort = document.querySelector('#sort');
const detail = document.querySelector('#detail');
const detailContent = document.querySelector('#detailContent');
const shopStatus = document.querySelector('#shopStatus');
const MAX_ITEM_QUANTITY = 20;
const formatPrice = price => price === null ? 'Próximamente' : `$${price.toFixed(2)}`;

function renderProducts() {
  let visibleProducts = products.filter(product => category.value === 'all' || product.category === category.value);
  if (sort && sort.value !== 'default') {
    visibleProducts = visibleProducts.sort((first, second) => sort.value === 'asc'
      ? first.price - second.price
      : second.price - first.price);
  }

  document.querySelector('#resultCount').textContent = `${visibleProducts.length} ${visibleProducts.length === 1 ? 'artículo' : 'artículos'}`;
  catalog.innerHTML = visibleProducts.map(product => `
    <article class="product">
      <button class="product-open" type="button" data-id="${product.id}" aria-label="Ver ${product.name}">
        <img src="imagenes/${product.image}" alt="${product.name}" loading="lazy">
        <h2>${product.name}</h2>
        <p>${formatPrice(product.price)}</p>
        <span class="arrow-link">VER DETALLES <span>⟶</span></span>
      </button>
    </article>
  `).join('');
}

function openProduct(product) {
  const isApparel = product.category === 'buzo' || product.category === 'camiseta';
  const canPurchase = product.price !== null;
  detailContent.innerHTML = `
    <div class="detail-grid">
      <img src="imagenes/${product.image}" alt="${product.name}">
      <div>
        <p class="eyebrow lime">${page.dataset.collection === 'piedras' ? 'PIEDRAS RITUALES' : page.dataset.collection === 'tributos' ? 'TRIBUTO MUSICAL' : 'INDUMENTARIA'}</p>
        <h2 id="detailTitle">${product.name}</h2>
        <p>${formatPrice(product.price)}</p>
        <p>${product.description}</p>
        ${canPurchase ? `
          <form id="addForm">
            ${isApparel ? '<label>Talla<select name="size" required><option value="">Elige una talla</option><option>S</option><option>M</option><option>L</option><option>XL</option></select></label>' : ''}
            <label>Cantidad<input name="quantity" type="number" min="1" max="${MAX_ITEM_QUANTITY}" value="1" required></label>
            <button class="button-lime" type="submit">AÑADIR AL CARRITO</button>
          </form>
          <p>Las tallas y especificaciones son orientativas; el inventario no está verificado.</p>
        ` : '<p>Los detalles de compra estarán disponibles cuando se anuncie esta colección.</p>'}
      </div>
    </div>
  `;
  detail.showModal();

  const addForm = document.querySelector('#addForm');
  addForm?.addEventListener('submit', event => {
    event.preventDefault();
    const formData = new FormData(addForm);
    const size = isApparel ? formData.get('size') : 'Estándar';
    const quantity = Number(formData.get('quantity'));

    try {
      const cart = JSON.parse(localStorage.getItem('noctvrnal-cart') || '[]');
      if (!Array.isArray(cart)) throw new TypeError('El carrito guardado no es válido.');
      const existing = cart.find(item => item.id === product.id && item.size === size);
      const currentQuantity = existing ? Number(existing.quantity) : 0;
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY ||
          !Number.isInteger(currentQuantity) || currentQuantity < 0 ||
          currentQuantity + quantity > MAX_ITEM_QUANTITY) {
        shopStatus.textContent = `Cada producto y variante admite hasta ${MAX_ITEM_QUANTITY} unidades. Ajusta la cantidad en el carrito antes de añadir más.`;
        return;
      }
      if (existing) existing.quantity = currentQuantity + quantity;
      else cart.push({ ...product, size, quantity });
      localStorage.setItem('noctvrnal-cart', JSON.stringify(cart));
      window.updateCartCount();
      detail.close();
      shopStatus.textContent = `${product.name} se añadió al carrito.`;
    } catch (error) {
      console.error('No se pudo guardar el carrito.', error);
      shopStatus.textContent = 'No se pudo guardar el carrito en este navegador.';
    }
  });
}

catalog.addEventListener('click', event => {
  const button = event.target.closest('[data-id]');
  const product = products.find(item => item.id === button?.dataset.id);
  if (product) openProduct(product);
});

category.addEventListener('change', renderProducts);
sort?.addEventListener('change', renderProducts);
renderProducts();

const requestedProduct = new URLSearchParams(location.search).get('producto');
const selectedProduct = products.find(product => product.id === requestedProduct);
if (selectedProduct) openProduct(selectedProduct);
