# Somewhere, With You
# Somewhere, With You

Open `index.html` in a modern browser, or upload the project to any static host. There are no dependencies, build steps, or external assets.

## Structure

- `index.html` — page structure and interaction targets.
- `styles/style.css` — visual system, responsive layout, and motion.
- `js/config.js` — editable content and timezone settings.
- `js/storage.js` — one small wrapper around `localStorage`.
- `js/modal.js` — reusable modal rendering helpers.
- `js/room.js` — canvas drawing, animation, and room-specific behavior.
- `js/app.js` — application wiring and feature actions.
- `js/integrations.js` — optional WhatsApp, Spotify, Google Calendar, Supabase CMS, and analytics adapters.
- `js/pet.js` — timestamp-based pet hunger, thirst, care, and slow growth state.
- `assets/cat.svg` — the pixel-art cat sprite used by Toha.
- `pages/login.html` / `pages/signup.html` / `styles/login.css` — Supabase email/password authentication screens.
- `js/auth.js` — Supabase Auth REST client and session guard.
- `pages/admin.html` / `styles/admin.css` / `js/admin.js` — separate admin space with role guard.

## Personalization

Edit `js/config.js` to change the letters, timezone, or `missLink`. Weather requests the device location when browser permission is available, then falls back to Jakarta if access is denied or unavailable. Music is an original synthesized melody, started by clicking Music. Date plans, hearts, and visit counts are stored locally in the browser, not synced or sent anywhere. Window lighting follows Jakarta time; click the window to cycle weather. Characters walk together continuously. All art is drawn by canvas.

## Optional integrations

All integrations are disabled when their config value is empty, so the site still works offline.

- **WhatsApp:** set `integrations.whatsappPhone` with an international number.
- **Spotify:** paste a Spotify embed URL into `integrations.spotifyEmbedUrl`.
- **Google Calendar:** saved date plans get an “Add to Google Calendar” action.
- **Analytics:** set `{ provider: 'plausible', id: 'your-domain.com' }` or `{ provider: 'gtag', id: 'G-XXXX' }`.
- **Supabase CMS:** run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor, then set `supabaseUrl` and `supabaseAnonKey`. The `letters` content is loaded remotely and falls back to local content if Supabase is unavailable.

## Login setup

The login page uses a username field. Supabase Auth still validates the underlying email/password securely: the app resolves the username through `profiles`, then signs in with the matching email. Put the project URL and the public anon key in `js/config.js`, run the profile section of [`supabase/schema.sql`](./supabase/schema.sql), and register users through `pages/signup.html`. Passwords are never stored in this project; Supabase handles hashing and validation. When Supabase config is present, `index.html` redirects unauthenticated visitors to `pages/login.html`.

The signup page uses Supabase's `/auth/v1/signup` endpoint. If email confirmation is enabled in Supabase Auth, the user must confirm their email before logging in.

Admins are routed to `pages/admin.html` when their Supabase user has `app_metadata.role = "admin"`. Normal users stay in `index.html`; direct access to the admin page is blocked for non-admin users.

The login page also includes a password-help popup that opens WhatsApp for `6281313805937` with a prefilled support message. Spotify is configured per profile in `js/config.js`; profile URLs can be opened directly, while playlist URLs power the embedded player.

The Pet menu stores Toha's state in Supabase per authenticated user and calculates hunger, thirst, and age from timestamps, so time continues passing while the browser is closed or opened on another device. Toha reaches adulthood after roughly 30 days. Run the `pets` section in [`supabase/schema.sql`](./supabase/schema.sql) before using the Pet menu.
