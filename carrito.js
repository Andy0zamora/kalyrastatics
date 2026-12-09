(() => {
  const CART_KEY = 'noctvrnal-cart';
  const MAX_ITEM_QUANTITY = 20;
  const list = document.getElementById('cartItems');
  const empty = document.getElementById('cartEmpty');
  const summary = document.getElementById('cartSummary');
  const subtotalNode = document.getElementById('cartSubtotal');
  const totalNode = document.getElementById('cartTotal');
  const clearButton = document.getElementById('clearCart');
  const checkoutButton = document.querySelector('.cart-checkout');

  if (!list) return;

  const money = value => '$' + Number(value || 0).toFixed(2);
  const hasInvalidQuantities = cart => cart.some(item => {
    const quantity = Number(item.quantity);
    return !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY;
  });
  const quantityWarning = document.createElement('p');
  quantityWarning.className = 'cart-later';
  quantityWarning.setAttribute('role', 'status');
  quantityWarning.textContent = `Cada artículo debe tener entre 1 y ${MAX_ITEM_QUANTITY} unidades. Reduce o elimina las cantidades inválidas antes de enviar la solicitud.`;
  summary.append(quantityWarning);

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
    const invalidQuantities = hasInvalidQuantities(cart);
    quantityWarning.hidden = !invalidQuantities;
    if (checkoutButton) checkoutButton.disabled = cart.length === 0 || invalidQuantities;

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
      plus.disabled = quantity >= MAX_ITEM_QUANTITY || !Number.isInteger(quantity);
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
    cart[index].quantity = Math.min(MAX_ITEM_QUANTITY, Math.max(1, Math.trunc(quantity)));
    saveCart(cart);
  }

  function createCheckoutDialog() {
    let dialog = document.getElementById('checkoutDialog');
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.id = 'checkoutDialog';
    dialog.className = 'checkout-dialog';
    dialog.innerHTML = `
      <form id="checkoutForm" class="checkout-form">
        <button class="close-detail" type="button" id="closeCheckout" aria-label="Cerrar">×</button>
        <p class="kicker">SOLICITUD DE PEDIDO</p>
        <h2>¿A DÓNDE LO ENVIAMOS?</h2>
        <p class="checkout-intro">Déjanos tus datos para registrar la solicitud. No se realizará ningún cobro. Confirmaremos disponibilidad, precio final y envío antes de coordinar el pago.</p>
        <div class="checkout-fields">
          <label>Nombre completo<input name="name" autocomplete="name" maxlength="120" required></label>
          <label>Correo electrónico<input name="email" type="email" autocomplete="email" maxlength="180" required></label>
          <label>Teléfono / WhatsApp<input name="phone" type="tel" autocomplete="tel" maxlength="40" required></label>
          <label>País<input name="country" autocomplete="country-name" value="Colombia" required></label>
          <label>Departamento<input name="department" autocomplete="address-level1"></label>
          <label>Ciudad / municipio<input name="city" autocomplete="address-level2" required></label>
          <label class="checkout-wide">Dirección de entrega<input name="address" autocomplete="street-address" maxlength="220" required></label>
          <label class="checkout-wide">Complemento (apto, interior, barrio)<input name="addressExtra" maxlength="180"></label>
          <label>Código postal<input name="postalCode" autocomplete="postal-code" maxlength="20"></label>
          <label class="checkout-wide">Indicaciones de entrega<textarea name="deliveryNotes" rows="2" maxlength="300"></textarea></label>
          <label class="checkout-wide">Nota adicional (opcional)<textarea name="note" rows="2" maxlength="500"></textarea></label>
        </div>
        <p id="checkoutMessage" class="account-message" role="status" hidden></p>
        <button class="button-lime checkout-submit" type="submit">ENVIAR SOLICITUD</button>
        <p class="checkout-footnote">Al enviar, autorizas el uso de estos datos únicamente para gestionar esta solicitud de pedido.</p>
      </form>`;
    document.body.append(dialog);
    dialog.querySelector('#closeCheckout').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.querySelector('#checkoutForm').addEventListener('submit', submitOrder);
    return dialog;
  }

  async function submitOrder(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('[type="submit"]');
    const message = form.querySelector('#checkoutMessage');
    const formData = new FormData(form);
    const customer = Object.fromEntries(formData.entries());
    const cart = readCart();
    const items = cart.map(item => ({
      id: item.id, quantity: Number(item.quantity), variant: item.size || 'Estándar'
    }));
    if (hasInvalidQuantities(cart)) {
      message.hidden = false;
      message.dataset.type = 'error';
      message.textContent = `Cada artículo debe tener entre 1 y ${MAX_ITEM_QUANTITY} unidades. Ajusta el carrito antes de enviar la solicitud.`;
      return;
    }
    button.disabled = true;
    button.textContent = 'ENVIANDO…';
    message.hidden = true;
    try {
      let accessToken = null;
      if (window.supabase?.createClient) {
        const authClient = window.__kalyraSupabaseClient || (window.__kalyraSupabaseClient = window.supabase.createClient(
          'https://gmhuftkrmlmkounqaefh.supabase.co',
          'sb_publishable_6QBq2rz8I8DMOUCi9qMFQ0_ANKZ8m5d'
        ));
        const { data: sessionData } = await authClient.auth.getSession();
        accessToken = sessionData?.session?.access_token || null;
      }
      const headers = { 'content-type': 'application/json' };
      if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...customer, items })
      });
      const result = await response.json();
      if (!response.ok) throw new Error((result.error || 'No pudimos registrar la solicitud.') + (result.stage ? ' Etapa detectada: ' + result.stage + '.' : ''));
      saveCart([]);
      form.reset();
      message.hidden = false;
      message.dataset.type = 'success';
      message.textContent = result.notificationSent
        ? '¡Solicitud recibida! Tu número de pedido es #' + result.orderNumber + '. Enviamos el resumen al correo de KALYRA STATICS. Te contactaremos para confirmar disponibilidad, precio y envío.'
        : result.privateUrl
          ? '¡Solicitud recibida y guardada! Tu número de pedido es #' + result.orderNumber + '. No se pudo enviar el correo; conserva el enlace privado para consultar tu pedido:'
          : '¡Solicitud recibida y guardada! Tu número de pedido es #' + result.orderNumber + '. No se pudo enviar el correo ni generar el enlace de consulta. Contacta con KALYRA STATICS para consultar tu pedido.';
      if (!result.notificationSent && result.privateUrl) {
        const link = document.createElement('a');
        link.href = result.privateUrl;
        link.textContent = 'Consultar pedido #' + result.orderNumber;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        message.append(document.createElement('br'), link);
      }
      button.hidden = true;
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'button-lime checkout-submit';
      close.textContent = 'CERRAR';
      close.addEventListener('click', () => {
        const dialog = document.getElementById('checkoutDialog');
        dialog.close();
        button.hidden = false;
        button.disabled = false;
        button.textContent = 'ENVIAR SOLICITUD';
        message.hidden = true;
      });
      button.after(close);
    } catch (error) {
      message.hidden = false;
      message.dataset.type = 'error';
      message.textContent = error.message;
      button.disabled = false;
      button.textContent = 'INTENTAR DE NUEVO';
    }
  }

  checkoutButton?.addEventListener('click', () => {
    if (!readCart().length) return;
    createCheckoutDialog().showModal();
  });

  clearButton.addEventListener('click', () => {
    if (window.confirm('¿Quieres eliminar todos los artículos del carrito?')) saveCart([]);
  });

  window.addEventListener('storage', render);
  render();
})();