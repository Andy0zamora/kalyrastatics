(() => {
  'use strict';

  const client = window.__kalyraSupabaseClient || (window.__kalyraSupabaseClient =
    window.supabase.createClient(
      'https://gmhuftkrmlmkounqaefh.supabase.co',
      'sb_publishable_6QBq2rz8I8DMOUCi9qMFQ0_ANKZ8m5d'
    ));
  const $ = id => document.getElementById(id);
  let renderVersion = 0;

  async function renderAccount(session) {
    const version = ++renderVersion;
    const signedIn = Boolean(session?.user);

    $('homeAccountTitle').textContent = signedIn ? 'ÁREA DEL CLIENTE' : 'INICIAR SESIÓN';
    $('homeAccountIntro').hidden = signedIn;
    $('homeAccountLink').hidden = signedIn;
    $('homeCustomerArea').hidden = !signedIn;
    $('customerGreeting').hidden = !signedIn;

    if (!signedIn) return;

    const user = session.user;
    const { data: profile } = await client.from('profiles')
      .select('full_name').eq('id', user.id).maybeSingle();
    if (version !== renderVersion) return;

    const name = profile?.full_name || user.user_metadata?.full_name || user.email || 'Cliente';
    $('homeCustomerName').textContent = 'Hola, ' + name;
    $('customerGreeting').textContent = name;

    const summary = $('homeOrdersSummary');
    const list = $('homeCustomerOrders');
    list.replaceChildren();
    summary.textContent = 'Cargando tus pedidos…';

    try {
      const response = await fetch('/api/orders', {
        headers: { Authorization: 'Bearer ' + session.access_token }
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudieron cargar los pedidos.');
      if (version !== renderVersion) return;

      const orders = Array.isArray(result.orders) ? result.orders : [];
      const counts = orders.reduce((acc, order) => {
        const status = String(order.status || 'received').toLowerCase();
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {});
      const countText = Object.entries(counts)
        .map(([status, count]) => status.replace(/[_-]/g, ' ') + ': ' + count)
        .join(' · ');
      summary.textContent = orders.length
        ? 'Pedidos: ' + orders.length + (countText ? ' · ' + countText : '')
        : 'Aún no tienes pedidos asociados a esta cuenta.';

      orders.slice(0, 3).forEach(order => {
        const line = document.createElement('p');
        line.textContent = 'Pedido #' + order.order_number + ' · ' +
          String(order.status || 'received').replace(/[_-]/g, ' ') + ' · ' +
          Number(order.total || 0).toLocaleString('es-CO') + ' COP';
        list.append(line);
      });
    } catch (error) {
      summary.textContent = error.message || 'No se pudieron cargar tus pedidos.';
    }
  }

  client.auth.getSession().then(({ data }) => renderAccount(data.session));
  client.auth.onAuthStateChange((_event, session) => renderAccount(session));
})();