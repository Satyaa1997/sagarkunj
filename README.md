# Sagar Kunj Infra Private Limited: website

React and Three.js website with an Express and MongoDB API and an administration panel.

| Folder | Contents |
| --- | --- |
| `client/` | Public site and `/admin` (React, Vite, TypeScript, Tailwind, React Three Fiber, GSAP) |
| `server/` | API (Express, TypeScript, Mongoose) |
| `deployment/` | Nginx and PM2 configuration |
| `e2e/` | End-to-end browser tests |

## Run it locally

Needs Node.js 20.19 or newer. MongoDB is not required for development.

```bash
npm install
cp server/.env.example server/.env    # then fill JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD
cp client/.env.example client/.env
npm run dev                           # site on :5173, API on :5000
npm run seed:admin                    # in a second terminal, once
npm run seed:content                  # adds the illustrative gallery items, once
```

Admin panel: http://localhost:5173/admin, with the email and password from `server/.env`.
`seed:admin` never changes an existing account. Remove `ADMIN_PASSWORD` from the file afterwards.

With an empty `MONGODB_URI` the server downloads MongoDB (about 600 MB, first run only) and keeps its data in `server/.data`. With no Cloudinary keys, uploads go to `server/uploads`. Both shortcuts are switched off in production.

If ports 5000 or 5173 are taken: set `PORT` and `CLIENT_URL` in `server/.env`, and `WEB_PORT` and `API_PROXY` in `client/.env`. On this computer they are set to 5180 (site) and 5050 (API).

| Command | Purpose |
| --- | --- |
| `npm run build` | Type-check and build both parts, and prerender the public pages |
| `npm test` | API tests (real MongoDB) and component tests |
| `npm run test:e2e` | Browser tests against the built site. Run `npm run build` and `npx playwright install chromium` first, or set `BROWSER_CHANNEL=msedge` or `chrome` |
| `npm run lint`, `npm run typecheck` | Static checks |

## Before going live

1. **Contact details.** Enter verified details under Website Settings. Empty fields stay hidden on the site.
2. **Legal pages.** Privacy Policy, Terms and Conditions and Disclaimer are drafts. A lawyer must review them for this company. They are marked `noindex` until then (`client/scripts/prerender.mjs`, `client/src/pages/Legal.tsx`).
3. **Imagery.** The gallery holds licensed reference photographs and renders of a fictional building. All carry an illustrative or reference label. The "Harika Paradise" gallery item was only a sample: it is unpublished, and its files are in `../hidden-videos`, so do not publish it again. Untick "Conceptual imagery" only for a real photograph of a verified project.
4. **Accounts** below.

### Services to connect

| Service | Settings in `server/.env` | Needed |
| --- | --- | --- |
| MongoDB Atlas | `MONGODB_URI`. Create a database user limited to this database and allow only the server's IP address | Yes |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Yes |
| Email (SMTP) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `NOTIFICATION_EMAIL` | Optional. Enquiries are saved either way |
| CRM | `CRM_WEBHOOK_URL`, `CRM_WEBHOOK_TOKEN` | Optional |
| Google Maps, GA4, GTM, Meta Pixel | Entered in the admin panel. Trackers load only after a visitor agrees | Optional |

**Not yet tested against the real service**, because no credentials were available: MongoDB Atlas, Cloudinary, SMTP delivery, CRM webhook, Google Maps, GA4, GTM and Meta Pixel. The Nginx, PM2 and TLS setup has not been run on a server.

## Deploy to a Linux server

```bash
sudo mkdir -p /var/www/sagar-kunj-infra       # copy or clone the project here
cd /var/www/sagar-kunj-infra
npm ci
# create server/.env with NODE_ENV=production, CLIENT_URL=https://example.com and the services above
# create client/.env with VITE_SITE_URL=https://example.com
npm run build
npm run seed:admin && npm run seed:content
pm2 start deployment/ecosystem.config.cjs && pm2 save && pm2 startup

sudo cp deployment/nginx.conf /etc/nginx/sites-available/sagar-kunj    # replace example.com inside
sudo ln -s /etc/nginx/sites-available/sagar-kunj /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d example.com -d www.example.com
```

Keep port 5000 closed in the firewall; only Nginx should reach it.

**Updating:** pull the changes, then `npm ci && npm run build && pm2 reload sagar-kunj-api`.

**Search engines and admin edits.** Text and SEO edits made in the admin panel appear for visitors at once. To put them into the prerendered HTML as well, rebuild with the live API:

```bash
PRERENDER_API_URL=https://example.com npm run build -w client
```

### Database backup

Atlas paid tiers have automatic backups. Otherwise schedule this daily, and copy the archive to another machine:

```bash
mongodump --uri="$MONGODB_URI" --gzip --archive=/var/backups/sagar-kunj/$(date +%F).gz
mongorestore --uri="$MONGODB_URI" --gzip --archive=/var/backups/sagar-kunj/2026-01-31.gz    # restore
```

Test a restore into a separate database before relying on it. The archives contain customer details, so restrict access to them.

## Replace the 3D building

The building is generated in code (`client/src/components/three/residence.ts`), so there are no third-party model licences. To use your architect's model:

1. Export GLB from Blender or 3ds Max: metres, Y up, front facing +Z, centred on the origin, ground at zero. Keep it under about 5 MB, with Meshopt compression and textures of 2048 px or less.
2. Name the top-level objects by layer: landscape, foundation, infrastructure, structure, facade.
3. Put the file in `client/public/models/` and edit `client/src/config/models.ts`. An example is in that file.
4. Render the still images again. These are what phones without 3D, and visitors who prefer reduced motion, see:

```bash
npm run dev -w client
node client/scripts/capture.mjs        # needs ffmpeg. Add names such as "entrance dusk" to render only some
node client/scripts/sequences.mjs      # the scroll-driven walks on all four pages; name one (arrival, arrival-tall, hall, hall-tall) to draw only that
```

Add `?3d=off` or `?3d=on` to any address to compare the still and live versions.

## Security notes

- The session is a signed token in an HttpOnly, SameSite=Strict cookie. Changes also need a CSRF token and a known origin. Logout invalidates earlier tokens.
- Passwords are hashed with bcrypt. There is no public registration.
- Two roles: `admin`, and `editor`, who cannot change settings, export or delete enquiries.
- Sign-in and enquiry endpoints are rate limited. The counters live in memory, so run one API process or add a shared store.
- Uploads are identified by their content, not their file name.
- Only `VITE_` variables reach the browser. Never put a secret in `client/.env`.
