(() => {
  const message = document.getElementById('orderMessage');
  const panel = document.getElementById('orderDetails');
  const token = new URLSearchParams(location.search).get('token');
  const money = value => '$' + Number(value || 0).toLocaleString('es-CO') + ' COP';
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  if (!token) { message.textContent = 'El enlace no contiene un código de consulta.'; return; }
  fetch('/api/orders?token=' + encodeURIComponent(token), { cache: 'no-store' })
    .then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No fue posible consultar el pedido.');
      return data.order;
    })
    .then(order => {
      message.textContent = 'Solicitud recibida. El pedido aún no está confirmado ni pagado.';
      message.dataset.type = 'success';
      const status = { received: 'Recibido — pendiente de confirmación', preparing: 'En preparación', shipped: 'Enviado', delivered: 'Entregado', cancelled: 'Cancelado' }[order.status] || 'En revisión';
      panel.hidden = false;
      panel.innerHTML = `
        <h2>Pedido #${safe(order.number)}</h2>
        <p>Hola, ${safe(order.name)}.</p>
        <p><b>Estado:</b> ${safe(status)}</p>
        <h3>Artículos</h3>
        <ul>${order.items.map(item => '<li>' + safe(item.product_name) + (item.variant ? ' / ' + safe(item.variant) : '') + ' × ' + safe(item.quantity) + ' — ' + money(item.line_total) + '</li>').join('')}</ul>
        <p>Subtotal provisional: <b>${money(order.subtotal)}</b></p>
        <p>Envío: por confirmar</p>
        <p>Total provisional: <b>${money(order.total)}</b></p>
        <p class="account-note">KALYRA STATICS confirmará disponibilidad, precio final y envío por correo. No realices ningún pago hasta recibir esa confirmación.</p>`;
    })
    .catch(error => { message.textContent = error.message; message.dataset.type = 'error'; });
})();