(() => {
  'use strict';

  // La clave publishable es pública por diseño. La seguridad depende de RLS en Supabase.
  const SUPABASE_URL = 'https://gmhuftkrmlmkounqaefh.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_6QBq2rz8I8DMOUCi9qMF0Q_ANKZ8m5d';
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

  const $ = selector => document.querySelector(selector);
  const message = $('#accountMessage');
  const authPanel = $('#authPanel');
  const profilePanel = $('#profilePanel');
  const resetPanel = $('#resetPanel');
  const authForm = $('#authForm');
  let mode = 'login';

  function showMessage(text, type = 'info') {
    message.textContent = text;
    message.dataset.type = type;
    message.hidden = !text;
  }

  function setMode(nextMode) {
    mode = nextMode;
    document.querySelectorAll('.account-tab').forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    $('#nameField').hidden = mode !== 'signup';
    authForm.elements.full_name.required = mode === 'signup';
    authForm.elements.password.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    $('#authSubmit').textContent = mode === 'signup' ? 'CREAR MI CUENTA' : 'ENTRAR';
    $('#forgotPassword').hidden = mode === 'signup';
    showMessage('');
  }

  function showAuth() {
    authPanel.hidden = false;
    profilePanel.hidden = true;
    resetPanel.hidden = true;
  }

  async function loadCustomerOrders() {
    const list = $('#customerOrders');
    const summary = $('#ordersSummary');
    if (!list || !summary) return;
    list.replaceChildren();
    summary.textContent = 'Cargando tus pedidos…';
    const { data: sessionData } = await client.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) { summary.textContent = 'Inicia sesión para consultar tus pedidos.'; return; }
    try {
      const response = await fetch('/api/orders', { headers: { Authorization: 'Bearer ' + token } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No pudimos cargar tus pedidos.');
      const orders = Array.isArray(result.orders) ? result.orders : [];
      summary.textContent = 'Tienes ' + orders.length + ' pedido(s) registrado(s).';
      if (!orders.length) {
        const empty = document.createElement('p');
        empty.className = 'account-note';
        empty.textContent = 'Todavía no tienes pedidos asociados a esta cuenta.';
        list.append(empty);
        return;
      }
      orders.forEach(order => {
        const article = document.createElement('article');
        article.className = 'customer-order';
        const heading = document.createElement('h3');
        heading.textContent = 'Pedido #' + order.order_number;
        const status = document.createElement('p');
        status.textContent = 'Estado: ' + String(order.status || 'recibido').replace(/[_-]/g, ' ');
        const date = document.createElement('p');
        date.textContent = order.created_at ? new Date(order.created_at).toLocaleDateString('es-CO') : '';
        const total = document.createElement('p');
        total.textContent = 'Total provisional: 
    authPanel.hidden = true;
    profilePanel.hidden = false;
    resetPanel.hidden = true;
    $('#profileEmail').textContent = user.email || 'Tu cuenta';
    const { data, error } = await client.from('profiles')
      .select('full_name, phone').eq('id', user.id).maybeSingle();
    if (error) {
      showMessage('Iniciaste sesión, pero no pudimos cargar tu perfil. ' + error.message, 'error');
      return;
    }
    $('#profileForm').elements.full_name.value = data?.full_name || user.user_metadata?.full_name || '';
    $('#profileForm').elements.phone.value = data?.phone || user.user_metadata?.phone || '';
    await loadCustomerOrders();
  }

  document.querySelectorAll('.account-tab').forEach(button =>
    button.addEventListener('click', () => setMode(button.dataset.mode)));

  authForm.addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(authForm);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    const submit = $('#authSubmit');
    submit.disabled = true;
    showMessage(mode === 'signup' ? 'Creando tu cuenta…' : 'Verificando tus datos…');
    try {
      if (mode === 'signup') {
        const fullName = String(form.get('full_name')).trim();
        const { data, error } = await client.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: window.location.origin + '/cuenta.html',
            data: { full_name: fullName }
          }
        });
        if (error) throw error;
        if (data.session) await showProfile(data.user);
        else showMessage('Cuenta creada. Revisa tu correo para confirmar la dirección y después inicia sesión.', 'success');
      } else {
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await showProfile(data.user);
        showMessage('Sesión iniciada correctamente.', 'success');
      }
    } catch (error) {
      showMessage(error.message || 'No fue posible completar la solicitud.', 'error');
    } finally {
      submit.disabled = false;
    }
  });

  $('#forgotPassword').addEventListener('click', async () => {
    const email = authForm.elements.email.value.trim();
    if (!email) {
      showMessage('Escribe tu correo electrónico para enviarte el enlace de recuperación.', 'error');
      authForm.elements.email.focus();
      return;
    }
    showMessage('Enviando enlace de recuperación…');
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/cuenta.html?modo=restablecer'
    });
    showMessage(error ? error.message : 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.', error ? 'error' : 'success');
  });

  $('#profileForm').addEventListener('submit', async event => {
    event.preventDefault();
    const { data: { user } } = await client.auth.getUser();
    if (!user) return showAuth();
    const form = new FormData(event.currentTarget);
    const { error } = await client.from('profiles').upsert({
      id: user.id,
      full_name: String(form.get('full_name')).trim(),
      phone: String(form.get('phone')).trim(),
      updated_at: new Date().toISOString()
    });
    showMessage(error ? 'No se pudo guardar el perfil: ' + error.message : 'Tus datos se guardaron correctamente.', error ? 'error' : 'success');
  });

  $('#signOut').addEventListener('click', async () => {
    const { error } = await client.auth.signOut();
    if (error) return showMessage(error.message, 'error');
    showAuth();
    setMode('login');
    authForm.reset();
    showMessage('Has cerrado sesión.', 'success');
  });

  $('#resetForm').addEventListener('submit', async event => {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    const { error } = await client.auth.updateUser({ password: String(password) });
    if (error) return showMessage(error.message, 'error');
    showMessage('Contraseña actualizada. Ya puedes seguir usando tu cuenta.', 'success');
    const { data: { user } } = await client.auth.getUser();
    if (user) await showProfile(user);
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get('modo') === 'restablecer' || window.location.hash.includes('type=recovery')) {
    authPanel.hidden = true;
    profilePanel.hidden = true;
    resetPanel.hidden = false;
  } else {
    client.auth.getSession().then(({ data, error }) => {
      if (error) showMessage(error.message, 'error');
      if (data.session) showProfile(data.session.user);
      else showAuth();
    });
  }

  client.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session?.user) showProfile(session.user);
    if (event === 'SIGNED_OUT') showAuth();
  });
  setMode('login');
})(); + Number(order.total || 0).toLocaleString('es-CO') + ' COP';
        article.append(heading, status, date, total);
        (order.order_items || []).forEach(item => {
          const line = document.createElement('p');
          line.textContent = (item.product_name || 'Artículo') + ' × ' + Number(item.quantity || 0) + (item.variant ? ' · ' + item.variant : '');
          article.append(line);
        });
        list.append(article);
      });
    } catch (error) {
      summary.textContent = error.message || 'No pudimos cargar tus pedidos.';
    }
  }

  async function showProfile(user) {
    authPanel.hidden = true;
    profilePanel.hidden = false;
    resetPanel.hidden = true;
    $('#profileEmail').textContent = user.email || 'Tu cuenta';
    const { data, error } = await client.from('profiles')
      .select('full_name, phone').eq('id', user.id).maybeSingle();
    if (error) {
      showMessage('Iniciaste sesión, pero no pudimos cargar tu perfil. ' + error.message, 'error');
      return;
    }
    $('#profileForm').elements.full_name.value = data?.full_name || user.user_metadata?.full_name || '';
    $('#profileForm').elements.phone.value = data?.phone || user.user_metadata?.phone || '';
  }

  document.querySelectorAll('.account-tab').forEach(button =>
    button.addEventListener('click', () => setMode(button.dataset.mode)));

  authForm.addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(authForm);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    const submit = $('#authSubmit');
    submit.disabled = true;
    showMessage(mode === 'signup' ? 'Creando tu cuenta…' : 'Verificando tus datos…');
    try {
      if (mode === 'signup') {
        const fullName = String(form.get('full_name')).trim();
        const { data, error } = await client.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: window.location.origin + '/cuenta.html',
            data: { full_name: fullName }
          }
        });
        if (error) throw error;
        if (data.session) await showProfile(data.user);
        else showMessage('Cuenta creada. Revisa tu correo para confirmar la dirección y después inicia sesión.', 'success');
      } else {
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await showProfile(data.user);
        showMessage('Sesión iniciada correctamente.', 'success');
      }
    } catch (error) {
      showMessage(error.message || 'No fue posible completar la solicitud.', 'error');
    } finally {
      submit.disabled = false;
    }
  });

  $('#forgotPassword').addEventListener('click', async () => {
    const email = authForm.elements.email.value.trim();
    if (!email) {
      showMessage('Escribe tu correo electrónico para enviarte el enlace de recuperación.', 'error');
      authForm.elements.email.focus();
      return;
    }
    showMessage('Enviando enlace de recuperación…');
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/cuenta.html?modo=restablecer'
    });
    showMessage(error ? error.message : 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.', error ? 'error' : 'success');
  });

  $('#profileForm').addEventListener('submit', async event => {
    event.preventDefault();
    const { data: { user } } = await client.auth.getUser();
    if (!user) return showAuth();
    const form = new FormData(event.currentTarget);
    const { error } = await client.from('profiles').upsert({
      id: user.id,
      full_name: String(form.get('full_name')).trim(),
      phone: String(form.get('phone')).trim(),
      updated_at: new Date().toISOString()
    });
    showMessage(error ? 'No se pudo guardar el perfil: ' + error.message : 'Tus datos se guardaron correctamente.', error ? 'error' : 'success');
  });

  $('#signOut').addEventListener('click', async () => {
    const { error } = await client.auth.signOut();
    if (error) return showMessage(error.message, 'error');
    showAuth();
    setMode('login');
    authForm.reset();
    showMessage('Has cerrado sesión.', 'success');
  });

  $('#resetForm').addEventListener('submit', async event => {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    const { error } = await client.auth.updateUser({ password: String(password) });
    if (error) return showMessage(error.message, 'error');
    showMessage('Contraseña actualizada. Ya puedes seguir usando tu cuenta.', 'success');
    const { data: { user } } = await client.auth.getUser();
    if (user) await showProfile(user);
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get('modo') === 'restablecer' || window.location.hash.includes('type=recovery')) {
    authPanel.hidden = true;
    profilePanel.hidden = true;
    resetPanel.hidden = false;
  } else {
    client.auth.getSession().then(({ data, error }) => {
      if (error) showMessage(error.message, 'error');
      if (data.session) showProfile(data.session.user);
      else showAuth();
    });
  }

  client.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session?.user) showProfile(session.user);
    if (event === 'SIGNED_OUT') showAuth();
  });
  setMode('login');
})();