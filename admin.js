(() => {
  'use strict';

  const SUPABASE_URL = 'https://gmhuftkrmlmkounqaefh.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_6QBq2rz8I8DMOUCi9qMF0Q_ANKZ8m5d';
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  const $ = selector => document.querySelector(selector);
  const loginPanel = $('#loginPanel');
  const dashboard = $('#dashboard');
  const loginForm = $('#loginForm');
  const loginMessage = $('#loginMessage');
  const dashboardMessage = $('#dashboardMessage');
  const orderList = $('#orderList');
  let session = null;
  let orders = [];

  const statusLabels = {
    received: 'Recibido',
    preparing: 'En preparación',
    shipped: 'Enviado',
    delivered: 'Entregado',
    cancelled: 'Cancelado'
  };
  const statusOptions = Object.keys(statusLabels);
  const money = value => '$' + Number(value || 0).toLocaleString('es-CO', { maximumFractionDigits: 0 }) + ' COP';
  const dateText = value => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Fecha no disponible' : date.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
  };

  function showMessage(element, text, type = 'info') {
    element.textContent = text;
    element.dataset.type = type;
    element.hidden = !text;
  }

  function showLogin() {
    loginPanel.hidden = false;
    dashboard.hidden = true;
    session = null;
  }

  function showDashboard(activeSession) {
    session = activeSession;
    loginPanel.hidden = true;
    dashboard.hidden = false;
    $('#adminIdentity').textContent = 'Sesión iniciada como ' + (session.user.email || 'administrador');
    loadOrders();
  }

  async function adminRequest(method = 'GET', body = null) {
    if (!session?.access_token) throw new Error('Tu sesión terminó. Inicia sesión nuevamente.');
    const response = await fetch('/api/admin/orders', {
      method,
      headers: {
        Authorization: 'Bearer ' + session.access_token,
        ...(body ? { 'content-type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'No fue posible consultar los pedidos.');
    return result;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function addLine(parent, label, value) {
    const p = element('p');
    const strong = element('b', '', label + ': ');
    p.append(strong, document.createTextNode(value || 'No indicado'));
    parent.append(p);
  }

  function renderStats() {
    $('#statTotal').textContent = String(orders.length);
    $('#statPending').textContent = String(orders.filter(order => order.status === 'received').length);
    $('#statPreparing').textContent = String(orders.filter(order => order.status === 'preparing').length);
  }

  function renderOrders() {
    orderList.replaceChildren();
    const search = $('#searchOrders').value.trim().toLowerCase();
    const filter = $('#filterStatus').value;
    const visible = orders.filter(order => {
      const matchesStatus = filter === 'all' || order.status === filter;
      const haystack = [order.order_number, order.customer_name, order.customer_email, order.customer_phone].join(' ').toLowerCase();
      return matchesStatus && haystack.includes(search);
    });

    if (!visible.length) {
      orderList.append(element('div', 'empty-state', orders.length ? 'No hay pedidos que coincidan con la búsqueda.' : 'Todavía no hay solicitudes registradas.'));
      return;
    }

    visible.forEach(order => {
      const card = element('article', 'order-card');
      const top = element('div', 'order-top');
      const heading = element('div');
      heading.append(
        element('h3', '', 'Pedido #' + order.order_number),
        element('p', 'order-meta', dateText(order.created_at) + ' · ' + (statusLabels[order.status] || order.status))
      );
      const total = element('div');
      total.append(element('p', 'order-total', money(order.total)), element('p', 'order-meta', 'Total provisional'));
      top.append(heading, total);
      card.append(top);

      const body = element('div', 'order-body');
      const customer = element('section');
      customer.append(element('h4', '', 'DATOS DEL CLIENTE'));
      addLine(customer, 'Nombre', order.customer_name);
      addLine(customer, 'Correo', order.customer_email);
      addLine(customer, 'Teléfono', order.customer_phone);
      addLine(customer, 'País', order.country);
      addLine(customer, 'Departamento', order.department);
      addLine(customer, 'Ciudad', order.city);
      addLine(customer, 'Dirección', [order.address_line, order.address_extra, order.postal_code].filter(Boolean).join(', '));
      if (order.delivery_notes) addLine(customer, 'Indicaciones de entrega', order.delivery_notes);
      if (order.customer_note) addLine(customer, 'Nota del cliente', order.customer_note);

      const products = element('section');
      products.append(element('h4', '', 'ARTÍCULOS SOLICITADOS'));
      const list = element('ul');
      (order.order_items || []).forEach(item => {
        const variant = item.variant ? ' / ' + item.variant : '';
        list.append(element('li', '', item.product_name + variant + ' × ' + item.quantity + ' — ' + money(item.line_total)));
      });
      products.append(list);
      addLine(products, 'Subtotal provisional', money(order.subtotal));
      addLine(products, 'Envío', order.shipping_cost ? money(order.shipping_cost) : 'Por confirmar');
      addLine(products, 'Total provisional', money(order.total));
      body.append(customer, products);
      card.append(body);

      const actions = element('div', 'order-actions');
      const label = element('label', 'admin-muted', 'Estado del pedido');
      const select = element('select');
      select.setAttribute('aria-label', 'Cambiar estado del pedido ' + order.order_number);
      statusOptions.forEach(status => {
        const option = element('option', '', statusLabels[status]);
        option.value = status;
        option.selected = status === order.status;
        select.append(option);
      });
      label.append(select);
      const save = element('button', 'admin-button primary', 'GUARDAR ESTADO');
      save.type = 'button';
      save.addEventListener('click', async () => {
        save.disabled = true;
        save.textContent = 'GUARDANDO…';
        try {
          const result = await adminRequest('PATCH', { id: order.id, status: select.value });
          order.status = result.order.status;
          renderStats();
          renderOrders();
          showMessage(dashboardMessage, 'Se actualizó el estado del pedido #' + order.order_number + '.', 'success');
        } catch (error) {
          showMessage(dashboardMessage, error.message, 'error');
          save.disabled = false;
          save.textContent = 'GUARDAR ESTADO';
        }
      });
      actions.append(label, save);
      card.append(actions);
      orderList.append(card);
    });
  }

  async function loadOrders() {
    const refresh = $('#refreshButton');
    refresh.disabled = true;
    showMessage(dashboardMessage, 'Cargando solicitudes…');
    try {
      const result = await adminRequest();
      orders = result.orders || [];
      renderStats();
      renderOrders();
      showMessage(dashboardMessage, 'Información actualizada. Se muestran las solicitudes más recientes.', 'success');
    } catch (error) {
      showMessage(dashboardMessage, error.message, 'error');
      if (/sesión|inicia sesión/i.test(error.message)) {
        await client.auth.signOut();
        showLogin();
      }
    } finally {
      refresh.disabled = false;
    }
  }

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(loginForm);
    const button = $('#loginButton');
    button.disabled = true;
    showMessage(loginMessage, 'Verificando acceso…');
    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: String(form.get('email')).trim(),
        password: String(form.get('password'))
      });
      if (error) throw error;
      session = data.session;
      const result = await adminRequest();
      orders = result.orders || [];
      showDashboard(session);
      renderStats();
      renderOrders();
      showMessage(dashboardMessage, 'Bienvenido/a. Se cargaron las solicitudes.', 'success');
    } catch (error) {
      showMessage(loginMessage, error.message || 'No fue posible iniciar sesión.', 'error');
    } finally {
      button.disabled = false;
    }
  });

  $('#refreshButton').addEventListener('click', loadOrders);
  $('#searchOrders').addEventListener('input', renderOrders);
  $('#filterStatus').addEventListener('change', renderOrders);
  $('#logoutButton').addEventListener('click', async () => {
    await client.auth.signOut();
    orders = [];
    showLogin();
    loginForm.reset();
    showMessage(loginMessage, 'Has cerrado la sesión de administración.', 'success');
  });

  client.auth.getSession().then(({ data, error }) => {
    if (error) showMessage(loginMessage, error.message, 'error');
    if (data.session) showDashboard(data.session);
    else showLogin();
  });
})();

(() => {
  'use strict';

  const SUPABASE_URL = 'https://gmhuftkrmlmkounqaefh.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_6QBq2rz8I8DMOUCi9qMF0Q_ANKZ8m5d';

  const client = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  const $ = selector => document.querySelector(selector);

  const loginPanel = $('#loginPanel');
  const resetPanel = $('#resetPanel');
  const dashboard = $('#dashboard');
  const loginForm = $('#loginForm');
  const loginMessage = $('#loginMessage');
  const resetMessage = $('#resetMessage');
  const dashboardMessage = $('#dashboardMessage');
  const orderList = $('#orderList');

  let session = null;
  let orders = [];

  const statusLabels = {
    received: 'Recibido',
    preparing: 'En preparación',
    shipped: 'Enviado',
    delivered: 'Entregado',
    cancelled: 'Cancelado'
  };

  const statusOptions = Object.keys(statusLabels);

  const money = value =>
    '$' + Number(value || 0).toLocaleString('es-CO', {
      maximumFractionDigits: 0
    }) + ' COP';

  const dateText = value => {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Fecha no disponible'
      : date.toLocaleString('es-CO', {
          dateStyle: 'medium',
          timeStyle: 'short'
        });
  };

  function showMessage(element, text, type = 'info') {
    element.textContent = text;
    element.dataset.type = type;
    element.hidden = !text;
  }

  function showLogin() {
    loginPanel.hidden = false;
    resetPanel.hidden = true;
    dashboard.hidden = true;
    session = null;
  }

  function showResetPanel() {
    loginPanel.hidden = true;
    resetPanel.hidden = false;
    dashboard.hidden = true;

    showMessage(
      resetMessage,
      'Enlace verificado. Ahora puedes crear tu nueva contraseña.',
      'success'
    );
  }

  function showDashboard(activeSession) {
    session = activeSession;
    loginPanel.hidden = true;
    resetPanel.hidden = true;
    dashboard.hidden = false;

    $('#adminIdentity').textContent =
      'Sesión iniciada como ' +
      (session.user.email || 'administrador');

    loadOrders();
  }

  async function adminRequest(method = 'GET', body = null) {
    if (!session?.access_token) {
      throw new Error(
        'Tu sesión terminó. Inicia sesión nuevamente.'
      );
    }

    const response = await fetch('/api/admin/orders', {
      method,
      headers: {
        Authorization: 'Bearer ' + session.access_token,
        ...(body ? { 'content-type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || 'No fue posible consultar los pedidos.'
      );
    }

    return result;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);

    if (className) node.className = className;

    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }

    return node;
  }

  function addLine(parent, label, value) {
    const p = element('p');
    const strong = element('b', '', label + ': ');

    p.append(
      strong,
      document.createTextNode(value || 'No indicado')
    );

    parent.append(p);
  }

  function renderStats() {
    $('#statTotal').textContent = String(orders.length);

    $('#statPending').textContent = String(
      orders.filter(order => order.status === 'received').length
    );

    $('#statPreparing').textContent = String(
      orders.filter(order => order.status === 'preparing').length
    );
  }

  function renderOrders() {
    orderList.replaceChildren();

    const search = $('#searchOrders').value.trim().toLowerCase();
    const filter = $('#filterStatus').value;

    const visible = orders.filter(order => {
      const matchesStatus =
        filter === 'all' || order.status === filter;

      const haystack = [
        order.order_number,
        order.customer_name,
        order.customer_email,
        order.customer_phone
      ].join(' ').toLowerCase();

      return matchesStatus && haystack.includes(search);
    });

    if (!visible.length) {
      orderList.append(
        element(
          'div',
          'empty-state',
          orders.length
            ? 'No hay pedidos que coincidan con la búsqueda.'
            : 'Todavía no hay solicitudes registradas.'
        )
      );

      return;
    }

    visible.forEach(order => {
      const card = element('article', 'order-card');
      const top = element('div', 'order-top');
      const heading = element('div');

      heading.append(
        element('h3', '', 'Pedido #' + order.order_number),
        element(
          'p',
          'order-meta',
          dateText(order.created_at) +
          ' · ' +
          (statusLabels[order.status] || order.status)
        )
      );

      const total = element('div');

      total.append(
        element('p', 'order-total', money(order.total)),
        element('p', 'order-meta', 'Total provisional')
      );

      top.append(heading, total);
      card.append(top);

      const body = element('div', 'order-body');
      const customer = element('section');

      customer.append(
        element('h4', '', 'DATOS DEL CLIENTE')
      );

      addLine(customer, 'Nombre', order.customer_name);
      addLine(customer, 'Correo', order.customer_email);
      addLine(customer, 'Teléfono', order.customer_phone);
      addLine(customer, 'País', order.country);
      addLine(customer, 'Departamento', order.department);
      addLine(customer, 'Ciudad', order.city);

      addLine(
        customer,
        'Dirección',
        [
          order.address_line,
          order.address_extra,
          order.postal_code
        ].filter(Boolean).join(', ')
      );

      if (order.delivery_notes) {
        addLine(
          customer,
          'Indicaciones de entrega',
          order.delivery_notes
        );
      }

      if (order.customer_note) {
        addLine(
          customer,
          'Nota del cliente',
          order.customer_note
        );
      }

      const products = element('section');

      products.append(
        element('h4', '', 'ARTÍCULOS SOLICITADOS')
      );

      const list = element('ul');

      (order.order_items || []).forEach(item => {
        const variant = item.variant
          ? ' / ' + item.variant
          : '';

        list.append(
          element(
            'li',
            '',
            item.product_name +
            variant +
            ' × ' +
            item.quantity +
            ' — ' +
            money(item.line_total)
          )
        );
      });

      products.append(list);

      addLine(
        products,
        'Subtotal provisional',
        money(order.subtotal)
      );

      addLine(
        products,
        'Envío',
        order.shipping_cost
          ? money(order.shipping_cost)
          : 'Por confirmar'
      );

      addLine(
        products,
        'Total provisional',
        money(order.total)
      );

      body.append(customer, products);
      card.append(body);

      const actions = element('div', 'order-actions');

      const label = element(
        'label',
        'admin-muted',
        'Estado del pedido'
      );

      const select = element('select');

      select.setAttribute(
        'aria-label',
        'Cambiar estado del pedido ' + order.order_number
      );

      statusOptions.forEach(status => {
        const option = element(
          'option',
          '',
          statusLabels[status]
        );

        option.value = status;
        option.selected = status === order.status;

        select.append(option);
      });

      label.append(select);

      const save = element(
        'button',
        'admin-button primary',
        'GUARDAR ESTADO'
      );

      save.type = 'button';

      save.addEventListener('click', async () => {
        save.disabled = true;
        save.textContent = 'GUARDANDO…';

        try {
          const result = await adminRequest(
            'PATCH',
            {
              id: order.id,
              status: select.value
            }
          );

          order.status = result.order.status;

          renderStats();
          renderOrders();

          showMessage(
            dashboardMessage,
            'Se actualizó el estado del pedido #' +
              order.order_number + '.',
            'success'
          );

        } catch (error) {
          showMessage(
            dashboardMessage,
            error.message,
            'error'
          );

          save.disabled = false;
          save.textContent = 'GUARDAR ESTADO';
        }
      });

      actions.append(label, save);
      card.append(actions);
      orderList.append(card);
    });
  }

  async function loadOrders() {
    const refresh = $('#refreshButton');

    refresh.disabled = true;

    showMessage(
      dashboardMessage,
      'Cargando solicitudes…'
    );

    try {
      const result = await adminRequest();

      orders = result.orders || [];

      renderStats();
      renderOrders();

      showMessage(
        dashboardMessage,
        'Información actualizada. Se muestran las solicitudes más recientes.',
        'success'
      );

    } catch (error) {
      showMessage(
        dashboardMessage,
        error.message,
        'error'
      );

      if (/sesión|inicia sesión/i.test(error.message)) {
        await client.auth.signOut();
        showLogin();
      }

    } finally {
      refresh.disabled = false;
    }
  }


  // INICIAR SESIÓN
  loginForm.addEventListener('submit', async event => {
    event.preventDefault();

    const form = new FormData(loginForm);
    const button = $('#loginButton');

    button.disabled = true;

    showMessage(
      loginMessage,
      'Verificando acceso…'
    );

    try {
      const { data, error } =
        await client.auth.signInWithPassword({
          email: String(form.get('email')).trim(),
          password: String(form.get('password'))
        });

      if (error) throw error;

      session = data.session;

      const result = await adminRequest();

      orders = result.orders || [];

      showDashboard(session);
      renderStats();
      renderOrders();

      showMessage(
        dashboardMessage,
        'Bienvenido/a. Se cargaron las solicitudes.',
        'success'
      );

    } catch (error) {
      showMessage(
        loginMessage,
        error.message || 'No fue posible iniciar sesión.',
        'error'
      );

    } finally {
      button.disabled = false;
    }
  });


  // SOLICITAR CORREO DE RECUPERACIÓN
  $('#forgotPasswordButton').addEventListener(
    'click',
    async () => {
      const emailInput = loginForm.elements.email;
      const email = emailInput.value.trim();
      const button = $('#forgotPasswordButton');

      if (!email || !emailInput.checkValidity()) {
        emailInput.reportValidity();

        showMessage(
          loginMessage,
          'Escribe primero el correo de tu cuenta de administrador.',
          'error'
        );

        return;
      }

      button.disabled = true;

      showMessage(
        loginMessage,
        'Enviando solicitud de recuperación…'
      );

      try {
        const { error } =
          await client.auth.resetPasswordForEmail(email, {
            redirectTo:
              window.location.origin +
              window.location.pathname
          });

        if (error) throw error;

        showMessage(
          loginMessage,
          'Si el correo corresponde a una cuenta registrada, recibirás un enlace para crear una nueva contraseña. Revisa también la carpeta de spam.',
          'success'
        );

      } catch (error) {
        showMessage(
          loginMessage,
          error.message ||
            'No fue posible enviar el correo de recuperación.',
          'error'
        );

      } finally {
        button.disabled = false;
      }
    }
  );


  // GUARDAR LA NUEVA CONTRASEÑA
  $('#resetPasswordForm').addEventListener(
    'submit',
    async event => {
      event.preventDefault();

      const newPassword = $('#newPassword').value;
      const confirmPassword = $('#confirmPassword').value;
      const button = $('#resetPasswordButton');

      if (newPassword.length < 8) {
        showMessage(
          resetMessage,
          'La contraseña debe tener al menos 8 caracteres.',
          'error'
        );

        return;
      }

      if (newPassword !== confirmPassword) {
        showMessage(
          resetMessage,
          'Las contraseñas no coinciden. Inténtalo nuevamente.',
          'error'
        );

        return;
      }

      button.disabled = true;
      button.textContent = 'GUARDANDO…';

      try {
        const { error } = await client.auth.updateUser({
          password: newPassword
        });

        if (error) throw error;

        await client.auth.signOut();

        session = null;
        $('#resetPasswordForm').reset();

        showLogin();

        showMessage(
          loginMessage,
          '¡Contraseña actualizada correctamente! Ya puedes iniciar sesión con tu nueva contraseña.',
          'success'
        );

      } catch (error) {
        showMessage(
          resetMessage,
          error.message ||
            'No fue posible actualizar la contraseña. Solicita un nuevo enlace.',
          'error'
        );

      } finally {
        button.disabled = false;
        button.textContent = 'GUARDAR NUEVA CONTRASEÑA ↗';
      }
    }
  );


  // EVENTOS DEL PANEL
  $('#refreshButton').addEventListener(
    'click',
    loadOrders
  );

  $('#searchOrders').addEventListener(
    'input',
    renderOrders
  );

  $('#filterStatus').addEventListener(
    'change',
    renderOrders
  );

  $('#logoutButton').addEventListener(
    'click',
    async () => {
      await client.auth.signOut();

      orders = [];

      showLogin();
      loginForm.reset();

      showMessage(
        loginMessage,
        'Has cerrado la sesión de administración.',
        'success'
      );
    }
  );


  // DETECTAR EL ENLACE DE RECUPERACIÓN DE SUPABASE
  client.auth.onAuthStateChange((event, activeSession) => {
    if (event === 'PASSWORD_RECOVERY') {
      session = activeSession;
      showResetPanel();
    }
  });


  // COMPROBAR SESIÓN EXISTENTE
  client.auth.getSession().then(({ data, error }) => {
    if (error) {
      showMessage(
        loginMessage,
        error.message,
        'error'
      );
    }

    if (data.session) {
      showDashboard(data.session);
    } else {
      showLogin();
    }
  });

})();
