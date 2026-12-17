(function () {
  const TABLE = 'pets';
  const STORAGE_KEY = 'pet-offline-fallback';
  const HUNGER_DECAY_PER_HOUR = 8;
  const THIRST_DECAY_PER_HOUR = 12;
  const STAGES = [
    { name: 'Baby', maxAge: 3 * 24 * 60 * 60 * 1000, emoji: '✦' },
    { name: 'Little one', maxAge: 10 * 24 * 60 * 60 * 1000, emoji: '♡' },
    { name: 'Growing', maxAge: 20 * 24 * 60 * 60 * 1000, emoji: '◆' },
    { name: 'Adult', maxAge: Infinity, emoji: '★' }
  ];

  function clamp(value) { return Math.max(0, Math.min(100, Math.round(value))); }
  function fallbackPet() { const now = new Date().toISOString(); return { name: 'Toha', born_at: now, last_updated: now, hunger: 100, thirst: 100 }; }

  function createPet(storage, auth) {
    let state = null;
    let loadError = null;
    const remote = Boolean(auth?.getSession()?.access_token && window.AppConfig.integrations.supabaseUrl);
    function headers() { const session = auth.getSession(); return { apikey: window.AppConfig.integrations.supabaseAnonKey, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' }; }
    function endpoint() { return window.AppConfig.integrations.supabaseUrl.replace(/\/$/, '') + '/rest/v1/' + TABLE; }
    function decorate(raw) {
      const now = Date.now();
      const hoursPassed = Math.max(0, now - new Date(raw.last_updated).getTime()) / 3600000;
      const hunger = clamp(raw.hunger - hoursPassed * HUNGER_DECAY_PER_HOUR);
      const thirst = clamp(raw.thirst - hoursPassed * THIRST_DECAY_PER_HOUR);
      const ageMs = Math.max(0, now - new Date(raw.born_at).getTime());
      const stage = STAGES.find((item) => ageMs < item.maxAge) || STAGES[STAGES.length - 1];
      return { ...raw, hunger, thirst, ageMs, stage, needsCare: hunger < 25 || thirst < 25 };
    }
    async function save(next) {
      state = { ...state, ...next, name: 'Toha', last_updated: new Date().toISOString() };
      if (remote) {
        const response = await fetch(endpoint() + '?id=eq.' + encodeURIComponent(state.id), { method: 'PATCH', headers: { ...headers(), Prefer: 'return=minimal' }, body: JSON.stringify({ name: 'Toha', hunger: state.hunger, thirst: state.thirst, last_updated: state.last_updated }) });
        if (!response.ok) throw new Error('Pet could not be saved.');
      } else storage.set(STORAGE_KEY, state);
      return decorate(state);
    }
    async function load() {
      if (!remote) { state = storage.get(STORAGE_KEY, fallbackPet()); return decorate(state); }
      let session = auth.getSession();
      let response = await fetch(endpoint() + '?select=*&user_id=eq.' + encodeURIComponent(session.user.id) + '&limit=1', { headers: headers() });
      if (response.status === 401 && auth.refreshSession) {
        session = await auth.refreshSession();
        if (session) response = await fetch(endpoint() + '?select=*&user_id=eq.' + encodeURIComponent(session.user.id) + '&limit=1', { headers: headers() });
      }
      if (!response.ok) throw new Error(response.status === 404 ? 'Pet database is not set up yet. Run the pets section in supabase/schema.sql.' : 'Pet could not be loaded.');
      const rows = await response.json();
      if (rows[0]) { state = rows[0]; return state.name === 'Toha' ? decorate(state) : save({ name: 'Toha' }); }
      const created = await fetch(endpoint(), { method: 'POST', headers: { ...headers(), Prefer: 'return=representation' }, body: JSON.stringify({ user_id: session.user.id, name: 'Toha', born_at: new Date().toISOString(), last_updated: new Date().toISOString(), hunger: 100, thirst: 100 }) });
      if (!created.ok) throw new Error('Pet could not be created.');
      state = (await created.json())[0];
      return decorate(state);
    }
    const ready = load().catch((error) => { loadError = error; state = state || fallbackPet(); return decorate(state); });
    return { ready, error() { return loadError; }, current() { return decorate(state || fallbackPet()); }, async feed() { const current = decorate(state); return save({ hunger: clamp(current.hunger + 35) }); }, async giveWater() { const current = decorate(state); return save({ thirst: clamp(current.thirst + 40) }); }, adultAgeDays: 30 };
  }

  window.AppPet = { createPet };
})();
