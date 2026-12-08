const SUPABASE_URL = 'https://gmhuftkrmlmkounqaefh.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_6QBq2rz8I8DMOUCi9qMF0Q_ANKZ8m5d';
const ALLOWED_STATUSES = ['received', 'preparing', 'shipped', 'delivered', 'cancelled'];

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  }
});

async function authorize(request, env) {
  const adminEmail = String(env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (!adminEmail) {
    return { error: json({ error: 'El administrador aún no está habilitado. Falta configurar ADMIN_EMAIL en Cloudflare Pages.' }, 503) };
  }
  const authorization = request.headers.get('Authorization') || '';
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return { error: json({ error: 'Inicia sesión para continuar.' }, 401) };

  const response = await fetch(SUPABASE_URL + '/auth/v1/user', {
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: 'Bearer ' + token
    }
  });
  if (!response.ok) return { error: json({ error: 'Tu sesión no es válida. Inicia sesión nuevamente.' }, 401) };
  const user = await response.json();
  if (String(user.email || '').toLowerCase() !== adminEmail) {
    return { error: json({ error: 'Esta cuenta no tiene permiso para entrar al administrador.' }, 403) };
  }
  return { user };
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

export async function onRequest({ request, env }) {
  if (!['GET', 'PATCH'].includes(request.method)) {
    return json({ error: 'Método no permitido.' }, 405);
  }

  const access = await authorize(request, env);
  if (access.error) return access.error;

  try {
    if (request.method === 'GET') {
      const fields = 'id,order_number,status,currency,subtotal,shipping_cost,total,customer_name,customer_email,customer_phone,country,department,city,address_line,address_extra,postal_code,delivery_notes,customer_note,created_at,order_items(id,product_name,variant,quantity,unit_price,line_total)';
      const orders = await supabaseRequest(env,
        'orders?select=' + fields + '&order=created_at.desc&limit=100');
      return json({ orders: orders || [] });
    }

    const body = await request.json();
    const id = String(body.id || '');
    const status = String(body.status || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return json({ error: 'Identificador de pedido no válido.' }, 400);
    }
    if (!ALLOWED_STATUSES.includes(status)) {
      return json({ error: 'Estado de pedido no válido.' }, 400);
    }
    const updated = await supabaseRequest(env,
      'orders?id=eq.' + encodeURIComponent(id) + '&select=id,order_number,status', {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ status })
      });
    if (!updated?.length) return json({ error: 'No encontramos el pedido que intentas actualizar.' }, 404);
    return json({ ok: true, order: updated[0] });
  } catch (error) {
    console.error('[KALYRA ADMIN] Error:', error);
    return json({ error: 'No fue posible completar la operación. Revisa la configuración del administrador.' }, 500);
  }
}
