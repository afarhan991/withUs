(function () {
  const SESSION_KEY = 'somewhere-with-you:auth-session';
  const form = document.getElementById('login-form');
  const status = document.getElementById('login-status');
  const submit = form?.querySelector('button[type="submit"]');
  const signupForm = document.getElementById('signup-form');
  const signupStatus = document.getElementById('signup-status');
  const signupSubmit = signupForm?.querySelector('button[type="submit"]');

  function config() { return window.AppConfig.integrations; }
  function isConfigured() { return Boolean(config().supabaseUrl && config().supabaseAnonKey); }

  async function findEmailByUsername(username) {
    if (!isConfigured()) throw new Error('Supabase is not configured. Add the URL and anon key in js/config.js.');
    const url = config().supabaseUrl.replace(/\/$/, '') + '/rest/v1/profiles?select=email&username=eq.' + encodeURIComponent(username.toLowerCase()) + '&limit=1';
    const response = await fetch(url, { headers: { apikey: config().supabaseAnonKey } });
    if (response.status === 404) throw new Error('Username login is not set up yet. Run supabase/schema.sql first.');
    if (!response.ok) throw new Error('Unable to find that username.');
    const rows = await response.json();
    if (!rows[0]?.email) throw new Error('Invalid username or password.');
    return rows[0].email;
  }

  async function signIn(username, password) {
    if (!isConfigured()) throw new Error('Supabase is not configured. Add the URL and anon key in js/config.js.');
    const response = await fetch(config().supabaseUrl.replace(/\/$/, '') + '/auth/v1/token?grant_type=password', {
      method: 'POST', headers: { apikey: config().supabaseAnonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: await findEmailByUsername(username), password })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error_description || result.msg || 'Email atau password salah.');
    localStorage.setItem(SESSION_KEY, JSON.stringify(result));
    return result;
  }

  async function signUp(email, password, username) {
    if (!isConfigured()) throw new Error('Supabase is not configured. Add the URL and anon key in js/config.js.');
    const response = await fetch(config().supabaseUrl.replace(/\/$/, '') + '/auth/v1/signup', {
      method: 'POST', headers: { apikey: config().supabaseAnonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, data: { username: username.toLowerCase() } })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.msg || result.error_description || 'Pendaftaran gagal.');
    if (result.access_token) localStorage.setItem(SESSION_KEY, JSON.stringify(result));
    return result;
  }

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; }
  }

  async function refreshSession() {
    const session = getSession();
    if (!session?.refresh_token) return null;
    const response = await fetch(config().supabaseUrl.replace(/\/$/, '') + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { apikey: config().supabaseAnonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    });
    if (!response.ok) return null;
    const next = await response.json();
    localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    return next;
  }

  function getRole(session = getSession()) {
    return session?.user?.app_metadata?.role || session?.user?.user_metadata?.role || 'user';
  }

  function getHome(session = getSession()) {
    return getRole(session) === 'admin' ? 'admin.html' : '../index.html';
  }

  function setStatus(message) { if (status) status.textContent = message; }

  if (form) form.addEventListener('submit', async (event) => {
    event.preventDefault(); setStatus('Checking your key…'); submit.disabled = true;
    const values = new FormData(form);
    try { const session = await signIn(values.get('username').trim(), values.get('password')); window.location.href = getHome(session); }
    catch (error) { setStatus(error.message); submit.disabled = false; }
  });

  if (signupForm) signupForm.addEventListener('submit', async (event) => {
    event.preventDefault(); signupStatus.textContent = 'Creating your key…'; signupSubmit.disabled = true;
    const values = new FormData(signupForm);
    if (values.get('password') !== values.get('confirm-password')) {
      signupStatus.textContent = 'Passwords do not match.'; signupSubmit.disabled = false; return;
    }
    try {
      const result = await signUp(values.get('email').trim(), values.get('password'), values.get('username').trim());
      if (result.access_token) window.location.href = getHome(result);
      else signupStatus.textContent = 'Account created. Check your email to confirm it, then log in.';
    } catch (error) { signupStatus.textContent = error.message; signupSubmit.disabled = false; }
  });

  window.AppAuth = { signIn, signUp, getSession, refreshSession, getRole, getHome, isConfigured, sessionKey: SESSION_KEY };

  const forgotButton = document.getElementById('forgot-password');
  const forgotDialog = document.getElementById('forgot-dialog');
  const closeForgot = document.getElementById('close-forgot');
  const whatsappHelp = document.getElementById('whatsapp-help');
  if (forgotButton && forgotDialog) {
    const phone = config().passwordHelpPhone.replace(/\D/g, '');
    const internationalPhone = phone.startsWith('0') ? '62' + phone.slice(1) : phone;
    whatsappHelp.href = 'https://wa.me/' + internationalPhone + '?text=' + encodeURIComponent('Hi, I forgot my password and need help getting back into Somewhere, With You.');
    forgotButton.addEventListener('click', () => forgotDialog.showModal());
    closeForgot.addEventListener('click', () => forgotDialog.close());
  }
})();
