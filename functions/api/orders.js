const SUPABASE_URL = 'https://gmhuftkrmlmkounqaefh.supabase.co';
const CATALOG = {
  eclipse: { name: 'BUZO ECLIPSE LUNAR', price: 129, image: 'apparel-1.jpg', category: 'ropa' },
  obsidiana: { name: 'CAMISETA LÁGRIMA OBSIDIANA', price: 69, image: 'apparel-2.jpg', category: 'ropa' },
  serpiente: { name: 'BUZO SERPIENTE DEL VACÍO', price: 129, image: 'apparel-3.jpg', category: 'ropa' },
  amatista: { name: 'COLLAR PUNTA DE AMATISTA', price: 159, image: 'stone-main.jpg', category: 'piedras' },
  labradorita: { name: 'ANILLO TALISMÁN DE LABRADORITA', price: 129, image: 'stone-2.jpg', category: 'piedras' },
  turmalina: { name: 'PULSERA DE TURMALINA NEGRA', price: 99, image: 'stone-3.jpg', category: 'piedras' }
};

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});
const clean = value => String(value ?? '').trim();
const escapeHtml = value => clean(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

async function sha256(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
async function supabaseRequest(env, path, options = {}) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('Falta configurar SUPABASE_SERVICE_ROLE_KEY en Cloudflare Pages.');
  const response = await fetch(SUPABASE_URL + '/rest/v1/' + path, {
    ...options,
    headers: {
      apikey: key,
      Authorization: 'Bearer ' + key,
      'content-type': 'application/json',
      ...(options.headers || {})
    }
  });
  const body = await response.text();
  if (!response.ok) throw new Error('Supabase respondió ' + response.status + ': ' + body.slice(0, 300));
  return body ? JSON.parse(body) : null;
}
async function getAuthenticatedUser(request) {
  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return null;
  const accessToken = authorization.slice(7).trim();
  if (!accessToken) throw new Error('Sesión no válida.');
  const response = await fetch(SUPABASE_URL + '/auth/v1/user', {
    headers: {
      apikey: 'sb_publishable_6QBq2rz8I8DMOUCi9qMFQ0_ANKZ8m5d',
      Authorization: 'Bearer ' + accessToken
    }
  });
  if (!response.ok) throw new Error('No se pudo verificar la sesión.');
  const user = await response.json();
  if (!user?.id) throw new Error('Usuario no válido.');
  return user;
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === 'GET') {

    const url = new URL(request.url);
    const privateToken = url.searchParams.get('token');
    const authorization = request.headers.get('Authorization');

    if (authorization?.startsWith('Bearer ') && !privateToken) {
      try {
        const user = await getAuthenticatedUser(request);
        if (!user) return json({ error: 'Inicia sesión para consultar tus pedidos.' }, 401);
        const orders = await supabaseRequest(env,
          'orders?select=id,order_number,status,currency,subtotal,shipping_cost,total,customer_name,created_at,order_items(product_name,variant,quantity,unit_price,line_total)&user_id=eq.' + encodeURIComponent(user.id) + '&order=created_at.desc');
        return json({ orders: orders || [] });
      } catch (error) {
        return json({ error: 'No fue posible consultar tus pedidos.' }, 401);
      }
    }

    const token = url.searchParams.get('token');
    if (!token || token.length !== 64) return json({ error: 'Enlace no válido.' }, 400);
    try {
      const hash = await sha256(token);
      const rows = await supabaseRequest(env,
        'orders?select=order_number,status,currency,subtotal,shipping_cost,total,customer_name,created_at,order_items(product_name,variant,quantity,unit_price,line_total)&access_token_hash=eq.' + hash + '&limit=1');
      if (!rows?.length) return json({ error: 'No encontramos este pedido. Verifica el enlace.' }, 404);
      const order = rows[0];
      return json({ order: {
        number: order.order_number, status: order.status, currency: order.currency,
        subtotal: order.subtotal, shipping: order.shipping_cost, total: order.total,
        name: order.customer_name, createdAt: order.created_at, items: order.order_items || []
      }});
    } catch (error) {
      return json({ error: 'No fue posible consultar el pedido.' }, 500);
    }
  }
  if (request.method !== 'POST') return json({ error: 'Método no permitido.' }, 405);

  let stage = 'lectura del formulario';
  try {
    const data = await request.json();

    let authenticatedUser = null;
    const authorization = request.headers.get('Authorization');
    if (authorization) {
      try {
        authenticatedUser = await getAuthenticatedUser(request);
        if (!authenticatedUser) {
          return json({ error: 'La sesión enviada no es válida.' }, 401);
        }
      } catch (error) {
        return json({ error: 'Tu sesión no es válida. Inicia sesión nuevamente.' }, 401);
      }
    }

    const customer = {
      customer_name: clean(data.name),
      customer_email: clean(data.email).toLowerCase(),
      customer_phone: clean(data.phone),
      country: clean(data.country),
      department: clean(data.department),
      city: clean(data.city),
      address_line: clean(data.address),
      address_extra: clean(data.addressExtra),
      postal_code: clean(data.postalCode),
      delivery_notes: clean(data.deliveryNotes),
      customer_note: clean(data.note)
    };
    if (!customer.customer_name || customer.customer_name.length > 120) return json({ error: 'Escribe un nombre válido.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.customer_email) || customer.customer_email.length > 180) return json({ error: 'Escribe un correo válido.' }, 400);
    if (!customer.customer_phone || customer.customer_phone.length > 40 || !customer.country || !customer.city || !customer.address_line) return json({ error: 'Completa teléfono, país, ciudad y dirección.' }, 400);
    if (!Array.isArray(data.items) || !data.items.length || data.items.length > 20) return json({ error: 'El carrito no contiene artículos válidos.' }, 400);

    const items = [];
    for (const entry of data.items) {
      const product = CATALOG[clean(entry.id)];
      const quantity = Number(entry.quantity);
      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) return json({ error: 'Uno de los productos o cantidades no es válido.' }, 400);
      const variant = clean(entry.variant).slice(0, 30);
      if (product.category === 'ropa' && !['S','M','L','XL'].includes(variant)) return json({ error: 'Selecciona una talla válida para cada prenda.' }, 400);
      items.push({
        product_id: clean(entry.id), product_name: product.name, product_image: product.image,
        variant: variant || null, quantity, unit_price: product.price, line_total: product.price * quantity
      });
    }
    const subtotal = items.reduce((sum, item) => sum + item.line_total, 0);
    const token = randomToken();
    const hash = await sha256(token);
    stage = 'registro del pedido en Supabase';
    const inserted = await supabaseRequest(env, 'orders?select=id,order_number,status,total,customer_name,customer_email,customer_phone', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify([{
        ...customer,
        user_id: authenticatedUser?.id || null,
        address_id: null,
        access_token_hash: hash,
        status: 'received', currency: 'COP', subtotal, shipping_cost: 0, total: subtotal
      }])
    });
    const order = inserted?.[0];
    if (!order) throw new Error('No se pudo crear el pedido.');
    stage = 'registro de los productos del pedido';
    await supabaseRequest(env, 'order_items', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(items.map(item => ({ ...item, order_id: order.id })))
    });
    const privateUrl = new URL('/consulta-pedido.html?token=' + encodeURIComponent(token), request.url).toString();
    const whatsappNumber = clean(env.KALYRA_WHATSAPP_NUMBER).replace(/\\D/g, '');
    const whatsappText = [
      'Hola, KALYRA STATICS. Recibimos una nueva solicitud de pedido.',
      'Pedido: #' + order.order_number,
      'Cliente: ' + customer.customer_name,
      'Total provisional: 
  } catch (error) {
    console.error('[KALYRA STATICS] Error al procesar pedido en etapa:', stage, error);
    return json({
      error: 'No pudimos registrar la solicitud. Inténtalo de nuevo más tarde.',
      stage
    }, 500);
  }
}
 + subtotal.toLocaleString('es-CO') + ' COP',
      'Consulta privada: ' + privateUrl
    ].join('\\n');
    const whatsappUrl = whatsappNumber
      ? 'https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(whatsappText)
      : null;
    return json({ ok: true, orderNumber: order.order_number, privateUrl, whatsappUrl, notificationSent: false });
  } catch (error) {
    console.error('[KALYRA STATICS] Error al procesar pedido en etapa:', stage, error);
    return json({
      error: 'No pudimos registrar la solicitud. Inténtalo de nuevo más tarde.',
      stage
    }, 500);
  }
}
