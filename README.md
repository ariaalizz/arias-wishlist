# aria's wishlist ✦

a small enhypen wishlist + binder collection for photocards, albums and merch. anyone with the link can browse and filter. only i can add, edit, scan or delete, and on my iphone that's a face id tap.

## the stack, and why

- **cloudflare pages** for the frontend (preact + vite, ~23kb gzipped js on first load).
- **pages functions** for the api. they run on workers, so there are no cold starts and nothing goes to sleep on the free plan.
- **d1** (cloudflare's sqlite) for items, binders, sessions and passkeys. free tier: 5gb, 5m reads/day.
- **r2** for images. free tier: 10gb storage, and egress is always free, which is the part that matters for an image-heavy gallery. images go through a function with year-long immutable caching plus the edge cache, so most views never reach r2. (cloudinary's free tier is nice but credit-based; firebase storage now needs the paid plan. kv works but caps writes at 1k/day.)
- **card mode** (the default for photocards) finds the card's edges in your photo, straightens it if it was shot at an angle and rounds the corners, all with plain canvas math, so it's instant and needs no download. if it misses, drag the corner dots.
- **@imgly/background-removal** is the "cutout" mode, for merch and albums. it cuts things out in the browser, so no paid api keys. the model (a few dozen mb) loads from imgly's cdn the first time you add a photo and is cached after that. heads up: it's agpl-3.0, which is fine for a personal site but worth knowing if you ever fork this into something commercial.

no supabase, nothing that sleeps.

## auth, and why

i compared three options:

| option | security | day to day |
| --- | --- | --- |
| password + httponly session cookie | ok if the password is long, phishable | type it every time |
| passkeys (webauthn) | phishing-proof, nothing secret on the server | face id, one tap |
| cloudflare access | strong, but it guards whole paths | extra login page, awkward for a public-read site on one url |

what's built: **passkeys as the main way in, with a long password as the fallback** for a device without your passkey. this setup:

- keeps the password only as a pbkdf2-sha256 hash (100k iterations, the max workers allows) in a pages secret. it's never in the frontend or in localstorage.
- puts a random session token in an `HttpOnly; Secure; SameSite=Strict` `__Host-` cookie. d1 stores only its sha-256 hash, and sessions last 14 days.
- runs every non-GET request under `/api` through one middleware. it checks the origin header (csrf), then requires a valid session, and anything else gets `401`. only login/logout and the passkey login endpoints skip the session check.
- rate-limits logins to 5 failures per ip per 15 min, plus 30 failures total across all ips, since a single-owner app never has a legit reason for more.
- makes webauthn challenges single use (deleted on read) and expire after 5 minutes. registering a new passkey needs an existing session.
- whitelists and length-checks every field on upload, and checks each image's actual bytes (webp/png/jpeg only, max 1.5mb). svg isn't allowed at all, and images are served with `nosniff` and their own locked-down csp.
- sends a strict csp, `X-Frame-Options: DENY`, hsts and friends from [public/_headers](public/_headers). the one compromise is `'unsafe-eval'` in script-src, which the background removal library needs (comment in the file).

if you want a second lock you can still put cloudflare access in front of `/api/auth/*` later, or add a waf rate-limit rule on it from the dashboard.

### face id setup

1. deploy (below) and open the site on your iphone in safari, on the final domain. passkeys are tied to the domain, so setting one up on `*.pages.dev` and moving to a custom domain later means registering again.
2. tap `✦ admin` in the footer, log in with the password.
3. tap `✦ admin on` → **set up passkey on this device** → face id.
4. from then on the login modal shows **unlock with face id / passkey**. it syncs through icloud keychain, so your ipad/mac work too.
5. lost a device? log in with the password and remove its passkey from the same modal.

preview deployments (`<hash>.arias-wishlist.pages.dev`) are a different domain, so passkeys won't work there. the password still does.

## run it locally

```sh
npm install
npm run dev
```

with no backend running, that's **demo mode**: sample data lives in indexeddb in your browser and you can poke at admin mode locally. nothing leaves the browser and nothing in it is trusted by the server.

for the real thing (functions + local d1 + local r2):

```sh
cp .dev.vars.example .dev.vars
npm run hash-password            # paste the output into .dev.vars
npm run db:migrate:local
npm run preview                  # builds, then serves on http://localhost:8788
```

`npm run dev` at the same time gives you hot reload on :5173, with `/api` proxied to :8788.

## deploy to cloudflare pages

one-time setup:

```sh
npx wrangler login

npx wrangler d1 create arias-wishlist
# copy the database_id it prints into wrangler.toml

npx wrangler r2 bucket create arias-wishlist-images
# r2 has to be switched on once in the dashboard first (it asks for a card, the free tier stays $0)

npm run db:migrate

npx wrangler pages project create arias-wishlist --production-branch main

npm run hash-password
npx wrangler pages secret put ADMIN_PASSWORD_HASH --project-name arias-wishlist
# paste the hash when asked
```

then deploy:

```sh
npm run build
npx wrangler pages deploy dist
```

or connect the github repo in the dashboard (workers & pages → create → pages → connect to git):

- build command: `npm run build`
- build output directory: `dist`
- root directory: `/`
- environment variable: `NODE_VERSION=22`

the d1 and r2 bindings come from `wrangler.toml`, so there's nothing to click for those. `ADMIN_PASSWORD_HASH` is the only secret. `RP_ID` is optional and only needed if you want passkeys to work across subdomains (set it to the parent domain).

to change the password later, run `npm run hash-password` again and `wrangler pages secret put` the new hash. existing sessions stay valid until they expire, so wipe them with `npx wrangler d1 execute arias-wishlist --remote --command "delete from sessions"` if that matters.

## how it's laid out

```
functions/api/      pages functions, one file per route
  _middleware.ts    origin check + auth gate for every write
  auth/             password login, logout, session, passkeys
  items/ binders/   crud, plus binders/:id/place for moving cards between pockets
  images/           upload to r2 and serve from it
server/             helpers the functions share (auth, validation, db mapping)
shared/constants.ts members, categories, types used on both sides
migrations/         d1 schema
src/
  lib/api.ts        fetch wrapper, remote + demo backends, passkey calls
  lib/store.ts      signals for data, admin state, toasts
  lib/image.ts      bg removal, alpha trim, 2:3 crop, webp encode
  lib/card.ts       finds a photocard's corners and flattens it
  components/       gallery, filters, binder view, scanner, modals
```

## small notes

- marking something "on the way" or "collected" moves it into the collection. the wishlist only keeps what you still want.
- collected albums live on the library shelf instead of the grid. each spine is sized from the album's real width, height and thickness (mm) and coloured from its cover. the size presets are rough, so measure with a ruler if you want the shelf exact.

- members, eras and pc types are plain arrays in [shared/constants.ts](shared/constants.ts) and [src/lib/labels.ts](src/lib/labels.ts). add to them whenever.
- binders store a card's position as one `slot` number, and the page is `slot / pockets per page`. switching a binder between 4 and 9 pockets just reflows the pages.
- older iphones can't encode webp from a canvas and hand back a png instead. the server takes either and transparency survives both ways.
- deleting an item or swapping its photo also deletes the old image from r2.
