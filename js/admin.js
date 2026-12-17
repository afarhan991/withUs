(function () {
  const auth = window.AppAuth;
  const session = auth?.getSession();
  if (!auth?.isConfigured() || !session) { window.location.replace('login.html'); return; }
  if (auth.getRole(session) !== 'admin') { window.location.replace('../index.html'); return; }
  document.getElementById('admin-logout').addEventListener('click', () => {
    localStorage.removeItem(auth.sessionKey);
    window.location.href = 'login.html';
  });
})();
