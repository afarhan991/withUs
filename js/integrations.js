function isConfigured(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function track(eventName, properties = {}) {
  const analytics = window.AppConfig.integrations.analytics;
  if (window.plausible) window.plausible(eventName, { props: properties });
  if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event: eventName, ...properties });
  if (analytics.provider && window.localStorage) {
    try { localStorage.setItem('somewhere-with-you:last-event', JSON.stringify({ eventName, properties, at: new Date().toISOString() })); } catch {}
  }
}

function initAnalytics() {
  const { provider, id } = window.AppConfig.integrations.analytics;
  if (!isConfigured(provider) || !isConfigured(id)) return;
  const script = document.createElement('script');
  if (provider === 'plausible') {
    script.defer = true; script.src = 'https://plausible.io/js/script.js'; script.dataset.domain = id;
    document.head.append(script);
  } else if (provider === 'gtag') {
    script.async = true; script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id); document.head.append(script);
    window.dataLayer = window.dataLayer || []; window.gtag = (...args) => window.dataLayer.push(args); window.gtag('js', new Date()); window.gtag('config', id);
  }
}

function whatsAppUrl(message) {
  const { whatsappPhone, whatsappMessage } = window.AppConfig.integrations;
  if (!isConfigured(whatsappPhone)) return '';
  return 'https://wa.me/' + whatsappPhone.replace(/\D/g, '') + '?text=' + encodeURIComponent(message || whatsappMessage);
}

function calendarUrl(plan, timezone) {
  const start = plan.date.replaceAll('-', '') + 'T090000';
  const end = plan.date.replaceAll('-', '') + 'T110000';
  const params = new URLSearchParams({ action: 'TEMPLATE', text: plan.text, dates: start + '/' + end, ctz: timezone, details: 'Planned in Somewhere, With You.' });
  return 'https://calendar.google.com/calendar/render?' + params;
}

async function loadCmsContent() {
  const { supabaseUrl, supabaseAnonKey } = window.AppConfig.integrations;
  if (!isConfigured(supabaseUrl) || !isConfigured(supabaseAnonKey)) return {};
  const response = await fetch(supabaseUrl.replace(/\/$/, '') + '/rest/v1/site_content?select=key,value', { headers: { apikey: supabaseAnonKey, Authorization: 'Bearer ' + supabaseAnonKey } });
  if (!response.ok) throw new Error('CMS request failed');
  const rows = await response.json();
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

let deviceWeatherLocation;

function getWeatherLocation() {
  const fallback = window.AppConfig.weather;
  if (deviceWeatherLocation) return Promise.resolve(deviceWeatherLocation);
  if (!fallback.useDeviceLocation || !navigator.geolocation) return Promise.resolve(fallback);
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        deviceWeatherLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          label: 'Your location',
          isDeviceLocation: true
        };
        resolve(deviceWeatherLocation);
      },
      () => resolve(fallback),
      { enableHighAccuracy: false, maximumAge: 900000, timeout: 6000 }
    );
  });
}

async function loadCurrentWeather() {
  const location = await getWeatherLocation();
  const forecastUrl = 'https://api.open-meteo.com/v1/forecast?latitude=' + location.latitude + '&longitude=' + location.longitude + '&current=weather_code,temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation&timezone=auto';
  const airUrl = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + location.latitude + '&longitude=' + location.longitude + '&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide&timezone=auto';
  const [forecastResponse, airResponse] = await Promise.all([fetch(forecastUrl), fetch(airUrl)]);
  if (!forecastResponse.ok || !airResponse.ok) throw new Error('Weather request failed');
  const current = (await forecastResponse.json()).current;
  const air = (await airResponse.json()).current;
  const code = current.weather_code;
  const kind = code >= 70 && code <= 86 ? 2 : (code >= 50 || code >= 95 ? 1 : 0);
  return { kind, temperature: Math.round(current.temperature_2m), feelsLike: Math.round(current.apparent_temperature), humidity: current.relative_humidity_2m, wind: Math.round(current.wind_speed_10m), precipitation: current.precipitation, aqi: Math.round(air.us_aqi), pm25: Number(air.pm2_5).toFixed(1), pm10: Number(air.pm10).toFixed(1), ozone: Number(air.ozone).toFixed(1), no2: Number(air.nitrogen_dioxide).toFixed(1), label: location.label, isDeviceLocation: Boolean(location.isDeviceLocation), code };
}

window.AppIntegrations = { initAnalytics, track, whatsAppUrl, calendarUrl, loadCmsContent, loadCurrentWeather };
