const PREFIX = 'somewhere-with-you:';

window.AppStorage = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); }
    catch { /* Storage may be unavailable in private or restricted contexts. */ }
  }
};
