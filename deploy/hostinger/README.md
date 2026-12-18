# Linky on Hostinger

Live site: https://linky.waqaranwar.me

The whole app (API, editor, public pages and landing site) runs as one
Node.js website on Hostinger shared hosting, deployed from the
`hostinger-build` branch of this repository.

## How it runs

- `start.js` is the entry file. It runs the API inside its own process and
  starts two small Next.js servers (editor and landing site) as child processes.
- It sends `/_api/*` and `/api/auth/*` to the API, `/` and `/i/*` to the
  landing site, and everything else (editor and public pages) to the editor.
- Hostinger refuses TCP connections to 127.0.0.1, so the internal servers
  talk over Unix socket files in `~/linky-data/run/` (`local-sockets.js`).
- Shared hosting allows only about 100 processes and threads per account, so
  each server runs with small thread pools. `child-guard.js` makes the child
  servers exit when the main process goes away.
- Hostinger stops the app after 5 idle minutes. The next visit starts it again,
  so that first page takes a few extra seconds.

## Where things live on the server

All data is outside the website folder, so a redeploy never touches it:

| Path | What it is |
| --- | --- |
| `~/linky-data/linky.db` | SQLite database (users, pages, blocks) |
| `~/linky-data/backups/` | A copy of the database taken at each start, before migrations |
| `~/linky-data/uploads/` | Uploaded images |
| `~/linky-data/secrets.env` | Login and encryption secrets (chmod 600, generated on the server, never committed) |
| `~/linky-data/run/` | Socket files used while the app runs |

Admin access: hPanel > Websites > linky.waqaranwar.me. Environment variables are
under the Node.js app settings. There is no separate Linky admin account; every
user signs up on the site.

Environment variables set in hPanel (no secrets in them):

- `APP_FRONTEND_URL`, `AUTH_BASE_URL` = `https://linky.waqaranwar.me`
- `NEXT_PUBLIC_API_URL` = `https://linky.waqaranwar.me/_api`
- `LINKY_DATA_DIR` = `/home/u613942860/linky-data`

Optional ones you can add later: `RESEND_API_KEY` and `EMAIL_FROM` for emails
(password reset, welcome), and the Google/GitHub keys for social login.

## Redeploying

1. Change code on the `hostinger-selfhost` branch.
2. Build the bundle:
   `DATABASE_URL=file:/tmp/build.db APP_DOMAIN=linky.waqaranwar.me bash deploy/hostinger/build-bundle.sh /tmp/bundle`
3. Copy the bundle into a checkout of the `hostinger-build` branch (replace its
   contents), commit and push. Hostinger deploys each push to that branch on its
   own in under a minute. You can also start a build from hPanel.
4. New database migrations run automatically at start-up, after a backup.

The domain is baked into the build, so moving to a new domain needs
`APP_DOMAIN` changed, a rebuild, and the hPanel variables updated.

## Database choice

The app uses SQLite in a file, which suits one shared-hosting account well. A
Hostinger MySQL database is possible later, but creating one needs your OK.

## Features added on top of upstream Linky

- New blocks: Embed (TikTok, Vimeo, SoundCloud, Apple Music, Twitch, Loom,
  Calendly, Cal.com), Tip Jar, Countdown, FAQ, Contact Card (with vCard download)
- Page settings: description for search and link previews, Google Analytics,
  Meta Pixel and TikTok Pixel IDs, and a sensitive-content warning
- QR code download in the share dialog
- Icons, link previews and email images are served by this site itself, not
  from lin.ky
