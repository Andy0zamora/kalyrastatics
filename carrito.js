(() => {
  const CART_KEY = 'noctvrnal-cart';
  const list = document.getElementById('cartItems');
  const empty = document.getElementById('cartEmpty');
  const summary = document.getElementById('cartSummary');
  const subtotalNode = document.getElementById('cartSubtotal');
  const totalNode = document.getElementById('cartTotal');
  const clearButton = document.getElementById('clearCart');

  if (!list) return;

  const money = value => '$' + Number(value || 0).toFixed(2);
  const readCart = () => {
    try {
      const value = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(value) ? value.filter(item => item && item.id && Number(item.price) >= 0 && Number(item.quantity) > 0) : [];
    } catch {
      return [];
    }
  };
  const saveCart = cart => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    window.updateCartCount?.();
    render();
  };

  function render() {
    const cart = readCart();
    list.replaceChildren();
    empty.hidden = cart.length > 0;
    summary.hidden = cart.length === 0;
    clearButton.hidden = cart.length === 0;

    let subtotal = 0;
    cart.forEach((item, index) => {
      const quantity = Math.max(1, Number(item.quantity) || 1);
      const price = Number(item.price) || 0;
      const lineTotal = price * quantity;
      subtotal += lineTotal;

      const article = document.createElement('article');
      article.className = 'cart-item';

      const image = document.createElement('img');
      image.className = 'cart-item-image';
      image.src = 'imagenes/' + String(item.image || '');
      image.alt = String(item.name || 'Producto');
      image.loading = 'lazy';

      const details = document.createElement('div');
      details.className = 'cart-item-details';
      const name = document.createElement('h3');
      name.textContent = String(item.name || 'Producto');
      const variant = document.createElement('p');
      variant.className = 'cart-item-variant';
      variant.textContent = item.size && item.size !== 'Estándar' ? 'Talla: ' + item.size : 'Tamaño estándar';
      const unit = document.createElement('p');
      unit.className = 'cart-item-unit';
      unit.textContent = money(price) + ' c/u';
      details.append(name, variant, unit);

      const controls = document.createElement('div');
      controls.className = 'cart-item-controls';
      const quantityLabel = document.createElement('label');
      quantityLabel.textContent = 'CANT.';
      const quantityBox = document.createElement('div');
      quantityBox.className = 'quantity-control';
      const minus = document.createElement('button');
      minus.type = 'button';
      minus.textContent = '−';
      minus.setAttribute('aria-label', 'Disminuir cantidad');
      const quantityText = document.createElement('span');
      quantityText.textContent = String(quantity);
      const plus = document.createElement('button');
      plus.type = 'button';
      plus.textContent = '+';
      plus.setAttribute('aria-label', 'Aumentar cantidad');
      minus.disabled = quantity <= 1;
      minus.addEventListener('click', () => updateQuantity(index, quantity - 1));
      plus.addEventListener('click', () => updateQuantity(index, quantity + 1));
      quantityBox.append(minus, quantityText, plus);
      quantityLabel.append(quantityBox);

      const line = document.createElement('p');
      line.className = 'cart-item-total';
      line.textContent = money(lineTotal);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'cart-remove';
      remove.textContent = 'ELIMINAR';
      remove.addEventListener('click', () => {
        const next = readCart();
        next.splice(index, 1);
        saveCart(next);
      });
      controls.append(quantityLabel, line, remove);
      article.append(image, details, controls);
      list.append(article);
    });

    subtotalNode.textContent = money(subtotal);
    totalNode.textContent = money(subtotal);
  }

  function updateQuantity(index, quantity) {
    const cart = readCart();
    if (!cart[index]) return;
    cart[index].quantity = Math.min(99, Math.max(1, quantity));
    saveCart(cart);
  }

  clearButton.addEventListener('click', () => {
    if (window.confirm('¿Quieres eliminar todos los artículos del carrito?')) saveCart([]);
  });

  window.addEventListener('storage', render);
  render();
})();