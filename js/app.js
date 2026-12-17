const CONFIG = window.AppConfig;
const storage = window.AppStorage;
const { createModal: openModal, addModalButton: addButton } = window.AppModal;
const { createRoom: makeRoom } = window.AppRoom;
const { createPet } = window.AppPet;
const { initAnalytics: startAnalytics, track: trackEvent, whatsAppUrl: getWhatsAppUrl, calendarUrl: getCalendarUrl, loadCmsContent: loadRemoteContent, loadCurrentWeather: loadWeather } = window.AppIntegrations;

const $ = (id) => document.getElementById(id);
const modal = $('modal');
const content = $('content');
const auth = window.AppAuth;
if (auth?.isConfigured() && !auth.getSession()) window.location.replace('pages/login.html');
if (auth?.getRole() === 'admin') window.location.replace('pages/admin.html');
let playing = false;
let audio;
let timer;
let note = 0;
let petTimer;
const pet = createPet(storage, auth);

function getHour() {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: CONFIG.timezone, hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
}

function updateClock() {
  $('clock').textContent = new Intl.DateTimeFormat('en-GB', { timeZone: CONFIG.timezone, weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date()) + ' · Jakarta';
}

function showBubble(message, options = {}) {
  const bubble = $('bubble');
  if (message) bubble.textContent = message;
  bubble.style.display = options.visible === false ? 'none' : 'block';
  if (options.x) bubble.style.left = options.x + '%';
  if (options.y) bubble.style.top = options.y + '%';
}

function openLetters() {
  const panel = openModal(modal, 'Open when…', content);
  const dailyLetters = getDailyLetters();
  const daily = dailyLetters[getDayNumber() % dailyLetters.length];
  const dailyNote = document.createElement('p');
  dailyNote.className = 'daily-letter';
  dailyNote.textContent = 'Today’s note · ' + daily[0] + '\n' + daily[1];
  panel.append(dailyNote);
  dailyLetters.forEach(([title, body]) => addButton(panel, title, () => {
    const notePanel = openModal(modal, title, content);
    notePanel.textContent = body;
    addButton(notePanel, 'Back to letters', openLetters);
  }));
}

function getDailyLetters() {
  const variants = CONFIG.letterVariants || [];
  const day = getDayNumber();
  return currentLetters.map((fallback, index) => {
    const options = variants[index];
    return Array.isArray(options) && options.length ? options[(day + index) % options.length] : fallback;
  });
}

function getDayNumber() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: CONFIG.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return Number(values.year + values.month + values.day);
}

async function refreshWeather() {
  try {
    const weather = await loadWeather();
    room.setWeather(weather.kind);
    showBubble(weather.label + ' · ' + weather.temperature + '°C');
  } catch { room.changeWeather(); }
}

async function openWeather() {
  const panel = openModal(modal, 'Live weather', content);
  panel.textContent = 'Reading the sky over Jakarta…';
  try {
    const weather = await loadWeather();
    room.setWeather(weather.kind);
    panel.replaceChildren();
    const summary = document.createElement('p'); summary.className = 'weather-summary'; summary.textContent = weather.label + ' · ' + weather.temperature + '°C'; panel.append(summary);
    const grid = document.createElement('div'); grid.className = 'weather-grid';
    [['Feels like', weather.feelsLike + '°C'], ['Humidity', weather.humidity + '%'], ['Wind', weather.wind + ' km/h'], ['Rain', weather.precipitation + ' mm'], ['US AQI', weather.aqi], ['PM2.5', weather.pm25 + ' μg/m³'], ['PM10', weather.pm10 + ' μg/m³'], ['Ozone', weather.ozone + ' μg/m³']].forEach(([label, value]) => { const card = document.createElement('div'); card.innerHTML = '<small>' + label + '</small><strong>' + value + '</strong>'; grid.append(card); });
    panel.append(grid);
    const updated = document.createElement('p'); updated.className = 'weather-note'; updated.textContent = (weather.isDeviceLocation ? 'Using this device location' : 'Using Jakarta fallback') + ' · live data'; panel.append(updated);
  } catch { panel.textContent = 'Weather data is taking a quiet moment. Try again soon.'; }
}

function openDates() {
  const panel = openModal(modal, 'Little plans for us', content);
  const date = document.createElement('input');
  date.type = 'date';
  const plan = document.createElement('input');
  plan.placeholder = 'Coffee, a movie, a little adventure…';
  panel.append(date, plan);
  addButton(panel, 'Save a plan', () => {
    if (!date.value || !plan.value.trim()) return;
    const dates = storage.get('dates', []);
    dates.push({ date: date.value, text: plan.value.trim() });
    storage.set('dates', dates);
    trackEvent('date_plan_saved', { date: date.value });
    openDates();
  });
  storage.get('dates', []).forEach((saved, index) => {
    const line = document.createElement('p');
    line.textContent = saved.date + ' — ' + saved.text;
    panel.append(line);
    addButton(panel, 'Add to Google Calendar', () => window.open(getCalendarUrl(saved, CONFIG.timezone), '_blank', 'noopener'));
    addButton(panel, 'Remove this plan', () => {
      const dates = storage.get('dates', []);
      dates.splice(index, 1);
      storage.set('dates', dates);
      openDates();
    });
  });
}

function toggleMusic() {
  if (playing) {
    clearInterval(timer);
    playing = false;
    $('music').innerHTML = '<span>♫</span> Music';
    showBubble('A little quiet.');
    return;
  }
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    playing = true;
    const melody = [60, 64, 67, 72, 69, 67, 64, 62, 60, 65, 69, 72, 67, 65, 64, 62];
    const tick = () => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;
      oscillator.type = 'sine';
      oscillator.frequency.value = 440 * 2 ** ((melody[note++ % melody.length] - 69) / 12);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(.07, now + .03);
      gain.gain.exponentialRampToValueAtTime(.001, now + .65);
      oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.start(); oscillator.stop(now + .7);
    };
    tick(); timer = setInterval(tick, 430);
    $('music').innerHTML = '<span>Ⅱ</span> Pause';
    showBubble('Our little melody.');
  } catch { showBubble('Audio is unavailable.'); }
}

function showMissYou() {
  const whatsapp = getWhatsAppUrl();
  if (whatsapp) {
    trackEvent('whatsapp_opened');
    window.location.href = whatsapp;
    return;
  }
  const panel = openModal(modal, 'A little heart for you', content);
  const hearts = storage.get('hearts', 0) + 1;
  storage.set('hearts', hearts);
  panel.textContent = '♡ ' + hearts + ' little hearts saved on this device.';
  if (CONFIG.missLink) {
    const link = document.createElement('a');
    link.href = CONFIG.missLink; link.textContent = 'Send a message';
    panel.append(document.createElement('br'), link);
  } else {
    const hint = document.createElement('p');
    hint.textContent = 'Keep this heart here, or copy a message to send yourself.';
    panel.append(hint);
    addButton(panel, 'Copy “I miss you”', async () => {
      try { await navigator.clipboard.writeText('I miss you ♡'); hint.textContent = 'Copied!'; }
      catch { hint.textContent = 'I miss you ♡'; }
    });
  }
}

function listen() {
  const panel = openModal(modal, 'A soundtrack for us', content);
  const profiles = CONFIG.integrations.spotifyProfiles || [];
  if (!profiles.length) { panel.textContent = 'No playlists connected yet.'; return; }
  const label = document.createElement('label'); label.textContent = 'Choose a soundtrack'; label.htmlFor = 'playlist-profile';
  const select = document.createElement('select'); select.id = 'playlist-profile'; select.setAttribute('aria-label', 'Choose a soundtrack profile');
  profiles.forEach((profile) => { const option = document.createElement('option'); option.value = profile.key; option.textContent = profile.label; select.append(option); });
  const player = document.createElement('div'); player.className = 'playlist-player';
  panel.append(label, select, player);
  function renderProfile() {
    const profile = profiles.find((item) => item.key === select.value) || profiles[0];
    player.replaceChildren();
    if (!profile.embedUrl) {
      player.textContent = '';
      player.className = 'playlist-player playlist-empty';
      if (profile.profileUrl) addButton(player, 'Open Spotify profile', () => window.open(profile.profileUrl, '_blank', 'noopener')).classList.add('spotify-profile-button');
      return;
    }
    player.className = 'playlist-player';
    const frame = document.createElement('iframe');
    frame.src = profile.embedUrl; frame.title = profile.label; frame.width = '100%'; frame.height = '152'; frame.frameBorder = '0'; frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    player.append(frame);
    if (profile.profileUrl) addButton(player, 'Open Spotify profile', () => window.open(profile.profileUrl, '_blank', 'noopener')).classList.add('spotify-profile-button');
    trackEvent('spotify_opened', { profile: profile.key });
  }
  select.addEventListener('change', renderProfile);
  renderProfile();
}

async function openPet() {
  if (petTimer) clearInterval(petTimer);
  const panel = openModal(modal, 'A little life to care for', content);
  panel.textContent = 'Loading Toha’s little room…';
  await pet.ready;
  if (pet.error()) { panel.textContent = 'Toha could not be reached right now. Please sign in again.'; return; }
  panel.replaceChildren();
  const wrap = document.createElement('div');
  wrap.className = 'pet-panel';
  const avatar = document.createElement('div'); avatar.className = 'pet-avatar';
  const cat = document.createElement('img'); cat.src = 'assets/cat.svg'; cat.alt = 'Toha, a pixel cat'; avatar.append(cat);
  const face = document.createElement('div'); face.className = 'pet-face'; avatar.append(face);
  const name = document.createElement('h3');
  const stage = document.createElement('p'); stage.className = 'pet-stage';
  const care = document.createElement('p'); care.className = 'pet-care';
  const stats = document.createElement('div'); stats.className = 'pet-stats';
  const hunger = document.createElement('p'); const thirst = document.createElement('p');
  const feed = document.createElement('button'); feed.type = 'button'; feed.textContent = 'Feed Toha';
  const water = document.createElement('button'); water.type = 'button'; water.textContent = 'Give water';
  const noteText = document.createElement('p'); noteText.className = 'pet-note'; noteText.textContent = 'Toha grows slowly. A little care every day is enough.';
  stats.append(hunger, thirst); wrap.append(avatar, name, stage, care, stats, feed, water, noteText); panel.append(wrap);
  function render() {
    const state = pet.current();
    avatar.dataset.stage = state.stage.name.toLowerCase().replace(' ', '-');
    const critical = 20;
    const low = 30;
    const mood = state.hunger <= critical && state.thirst <= critical ? 'sad' : state.thirst <= low && state.thirst <= state.hunger ? 'thirsty' : state.hunger <= low ? 'hungry' : 'fresh';
    avatar.dataset.mood = mood;
    name.textContent = state.name;
    stage.textContent = state.stage.name + ' · ' + formatPetAge(state.ageMs);
    care.textContent = mood === 'sad' ? 'Toha feels very weak.' : mood === 'thirsty' ? 'Toha is really thirsty.' : mood === 'hungry' ? 'Toha is asking for food.' : 'Toha feels happy and refreshed.';
    hunger.textContent = 'Hunger  ' + state.hunger + '%';
    thirst.textContent = 'Thirst  ' + state.thirst + '%';
  }
  function formatPetAge(ageMs) { const days = Math.floor(ageMs / 86400000); const hours = Math.floor(ageMs / 3600000) % 24; return days ? days + 'd ' + hours + 'h old' : hours + 'h old'; }
  feed.addEventListener('click', async () => { feed.disabled = true; await pet.feed(); feed.disabled = false; render(); });
  water.addEventListener('click', async () => { water.disabled = true; await pet.giveWater(); water.disabled = false; render(); });
  render(); petTimer = setInterval(render, 1000);
  modal.addEventListener('close', () => clearInterval(petTimer), { once: true });
}

const room = makeRoom($('scene'), showBubble, getHour);
startAnalytics();
const logout = $('logout');
if (auth?.getSession()) {
  logout.hidden = false;
  logout.addEventListener('click', () => { localStorage.removeItem(auth.sessionKey); window.location.href = 'pages/login.html'; });
}
let currentLetters = CONFIG.letters;
const actions = { weather: openWeather, talk: room.talk, music: toggleMusic, listen, pet: openPet, letters: openLetters, date: openDates, miss: showMissYou };
document.querySelectorAll('[data-act]').forEach((button) => button.addEventListener('click', () => actions[button.dataset.act]?.()));
$('close').addEventListener('click', () => modal.close());
modal.addEventListener('close', () => content.replaceChildren());

const visits = storage.get('visits', 0) + 1;
storage.set('visits', visits);
$('visits').textContent = 'Visit ' + visits;
updateClock();
setInterval(updateClock, 1000);

loadRemoteContent().then((content) => {
  if (Array.isArray(content.letters)) currentLetters = content.letters;
}).catch(() => showBubble('The room is using its offline notes.'));
refreshWeather();
