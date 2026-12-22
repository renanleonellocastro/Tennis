# Tennis Stats, the web service

Tennis Stats keeps the reports of the matches recorded with the Tennis app. A person signs in with a link sent by email, drops the activity files that Garmin Connect exports, and gets a history with filters and trends, the full report of each match (the same cards as the free web viewer) and a side by side comparison of two to six matches. The code lives in `service/`; the static viewer in `viewer/` keeps working on its own.

## What it does

* **Sign in without a password.** The login page sends a link that works once, for 15 minutes. Opening it shows a button that signs in (so an email scanner that opens links never uses one up). A session lasts 30 days. Unknown addresses get a link too, so the page never tells who has an account. The email has an HTML version in the colors of the site (`service/src/web/email/sign_in_email.js`) beside a plain text one; its banner images, one per language, are served from `service/public/email/` and made by `uv run --frozen --with pillow python scripts/generate_email_banner.py`. The email loads nothing else and has no tracking.
* **First visit.** A name (shown on the reports), the terms and privacy policy (required), and, apart from them, the consent to keep heart rate and GPS (optional, unticked).
* **Upload.** Up to 10 files of up to 5 MB each, `.fit` or the `.zip` of "Export original". Files sent together are read first as the parts of one resumed match; when they are not, each one is read on its own. A file already saved is found again instead of saved twice.
* **History.** Newest first, with filters by date, type, result and opponent, and four trend charts (points won, first serve in, points won on first serve, break points converted).
* **Match page.** The report of the viewer, rendered on the server from the saved snapshot, with the charts drawn in the browser by the viewer's own code. The opponent's name can be changed; the match can be deleted.
* **Comparison.** Two to six matches or practices, one column each, the best value of each row in green.
* **Account.** Change the name, give or withdraw the health consent (withdrawing strips heart rate and GPS from every saved match at once), download everything as JSON, sign out, delete the account with all its data.
* **Privacy policy and terms**, in English and Portuguese, naming the operator from the settings.

## Stack and why

* **Node 24 with built ins only at run time:** `node:http`, `node:sqlite`, `node:crypto`, `node:tls` (a short SMTP client for the emails) and `worker_threads`. No framework and no npm package in production, so there is nothing to patch but Node itself, and the image is the official `node:24-alpine` plus the code.
* **The viewer's own modules on both sides.** The server imports `viewer/js` to read FIT and zip files (`fitInputs`, `exportFiles`, `makeSnapshot`) and to render the report cards (`buildReport`, `makeContext`, `reportHtml`); the browser imports the same files for the charts and tips. The report looks the same as the free viewer because it is the same code.
* **SQLite in one file** (WAL mode). One small server with few writers needs nothing more, and a backup is one consistent copy (`VACUUM INTO`).
* **Server rendered HTML** with a few small scripts (theme, drop zone, charts, tips). Every page works without JavaScript except the charts.
* **Playwright and axe** only in the tests (`service/package.json` dev dependencies).

All of it fits easily in the 1 OCPU, 6 GB VM: the process uses well under 200 MB.

## Layout

| Path | What lives there |
|---|---|
| `service/src/domain/` | Rules with no input or output: summary of a match, trends, comparison, filters, names, health data stripping, terms version |
| `service/src/application/` | `LoginService`, `MatchLibrary` (import, history, compare, remove) and `AccountService` (onboarding, consent, export, deletion) |
| `service/src/adapters/` | SQLite stores and migrations, the FIT reader in a worker thread, upload checks, email senders, tokens, the system clock |
| `service/src/http/` | The request pipeline (`AppServer`), router, cookies, form token, rate limits, security headers, static files, and one controller per area |
| `service/src/web/` | Texts in English and Portuguese, and the views |
| `service/public/` | The stylesheet and the browser scripts |
| `service/deploy/` | Compose file, environment template, backup script and its systemd timer |
| `service/tests/` | `unit/`, `integration/` (the real HTTP server on a free port), `e2e/` (headless Chromium with axe) and synthetic `fixtures/` |

## Data kept

* **Users:** email, display name, when the account was made, the terms version accepted and when, and when the health consent was given (or nothing).
* **Matches:** the snapshot of each activity (the small set of numbers a report needs, not the FIT file), its summary, the opponent's name the person typed, the start time and where it came from (`source` `upload` and `source_ref` the start time).
* **Sign in links and sessions:** only SHA 256 hashes of their tokens, and their expiry.

Without the health consent, heart rate, GPS track and the heart rate of each point are removed before anything is stored. Nothing is ever sold; the only third parties are the email provider (Google, through Gmail) and, only when the owner turns ads on and the person accepts them, Google AdSense.

## Security

* **Form token on every post:** an HMAC of a random value kept in an HttpOnly cookie, plus a same origin check (`Origin` and `Sec-Fetch-Site`). The upload carries its token in the URL, because the body is read only after the checks.
* **Cookies:** HttpOnly, `SameSite=Lax`, `Secure` when the base URL is https.
* **Rate limits** in memory: 10 link requests per address and 3 per email in 15 minutes, 30 link uses per address in 15 minutes, 30 uploads per person per hour.
* **Uploads:** at most 10 files of 5 MB, names stripped of folders, the bytes must start like a FIT file or a zip whatever the name says, and the body is refused past the limit whatever `Content-Length` claims. Parsing runs in a worker thread with a 256 MB heap and a 15 second deadline, and the zip reader refuses any entry that inflates past 64 MB.
* **Authorization:** every query of a match carries the id of the signed in person; another person's match answers 404.
* **Headers:** a strict Content Security Policy (this site only; the ad network only on a page that loads ads), `nosniff`, no framing, a strict referrer policy and HSTS on https.
* **Secrets** come from the environment only (`service/deploy/env.example` lists them). Errors show a plain page; details go to the log.

## Ads

Ads stay off, with nothing shown, while `TENNIS_STATS_ADSENSE_CLIENT` or `TENNIS_STATS_ADSENSE_SLOT` is empty. With both set, a banner asks once; ads load only after "Accept ads", and only in one slot on the history and match pages, never inside a report card. The choice lasts six months and can be changed from the footer. In the AdSense account, keep "Auto ads" off so Google never places more units.

Before ads go live for visitors from the European Economic Area, the United Kingdom or Switzerland, Google requires a certified consent management platform (CMP). The banner here is enough for Brazil but not for those regions: either use Google's own free CMP ("Privacy and messaging" in AdSense) or restrict ads to other regions.

## Run it locally

```bash
make service-setup      # once: test packages and the headless browser
make service-serve      # http://localhost:8080, emails written to service/data/mail
```

The sign in link is in the newest JSON file of `service/data/mail`. Settings, all read from the environment:

| Variable | Default | Meaning |
|---|---|---|
| `TENNIS_STATS_SECRET` | none, required | At least 32 characters; signs the form tokens |
| `TENNIS_STATS_BASE_URL` | `http://localhost:8080` | The address people open; https turns on `Secure` cookies and HSTS |
| `TENNIS_STATS_HOST`, `TENNIS_STATS_PORT` | `127.0.0.1`, `8080` | Where the server listens |
| `TENNIS_STATS_DATABASE` | `data/tennis-stats.sqlite` | The database file |
| `TENNIS_STATS_TRUST_PROXY` | off | `true` behind Tailscale Funnel, to read the client address from `X-Forwarded-For` |
| `TENNIS_STATS_MAILER` | `console` | `console`, `file` (with `TENNIS_STATS_MAIL_DIRECTORY`), `gmail` or `smtp` (with `SMTP_USER`, `SMTP_PASSWORD` and `TENNIS_STATS_MAIL_FROM`) or `brevo` (with `BREVO_API_KEY` and `TENNIS_STATS_MAIL_FROM`) |
| `SMTP_HOST`, `SMTP_PORT` | `smtp.gmail.com`, `465` | The SMTP server, always over implicit TLS; `gmail` and `smtp` only differ in name |
| `TENNIS_STATS_OPERATOR_NAME`, `TENNIS_STATS_CONTACT_EMAIL` | empty | Named in the privacy policy and terms |
| `TENNIS_STATS_ADSENSE_CLIENT`, `TENNIS_STATS_ADSENSE_SLOT` | empty | Ads, see above |

## Tests

* `make test-service`: unit and integration tests at 100% line, branch and function coverage. A test loads every module so no file can hide from the report, and the server and the backup command are started in their own processes.
* `make test-service-e2e`: the real server in its own process and headless Chromium on a 390 px screen: sign up, upload, history, comparison, report, rename, delete, export, account deletion, theme, language and the ad consent, with an axe check (WCAG 2.1 A and AA) of each page in light and dark.
* `make service-fixtures` regenerates the synthetic FIT files of `service/tests/fixtures` (no real match file is ever committed).
* `make service-screens SCREENS_DIR=<folder>` saves screenshots of the main pages at 390 px, light and dark.

## Deploy

The service runs on its own VM in the owner's Oracle account, described in `infra_pessoal` (`contas/renan/tennis`), public through Tailscale Funnel at `https://tennis.<tailnet>.ts.net`. Steps, in order:

1. **Tailscale:** apply the tailnet policy with `tag:tennis` (`scripts/aplicar_politica_tailscale.sh` in `infra_pessoal`).
2. **VM:** `scripts/tf.sh contas/renan/tennis init`, then `apply`. Cloud init installs Docker, Compose and restic, joins the tailnet and starts Funnel on port 8080 with a placeholder page.
3. **Email:** in the Google account that sends the links, turn on 2 Step Verification and create an app password (Security, App passwords). The service signs in to `smtp.gmail.com:465` with it and sends from that address, and the log shows the reply of Gmail for each email (`Email accepted by smtp.gmail.com: 250 ...`). Brevo stays available (`TENNIS_STATS_MAILER=brevo`), but its new free accounts took 17 to 42 minutes to deliver, longer than the 15 minutes a link lasts.
4. **Code and settings,** over Tailscale (`ssh ubuntu@tennis`):

   ```bash
   git clone https://github.com/renanleonellocastro/Tennis.git /opt/tennis
   cp /opt/tennis/service/deploy/env.example /opt/tennis/service/deploy/.env
   chmod 600 /opt/tennis/service/deploy/.env    # then fill it in
   docker rm -f placeholder
   docker compose -f /opt/tennis/service/deploy/compose.yaml up -d --build
   ```

5. **Backup:** create the R2 bucket `tennis-stats-backup` with a key that only sees it and a 30 day retention lock, write `/etc/tennis-stats/backup.env` (`RESTIC_REPOSITORY`, `RESTIC_PASSWORD`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, mode 600), run `restic init`, then install and start the timer:

   ```bash
   sudo cp /opt/tennis/service/deploy/tennis-stats-backup.* /etc/systemd/system/
   sudo systemctl daemon-reload && sudo systemctl enable --now tennis-stats-backup.timer
   sudo systemctl start tennis-stats-backup.service    # first run, then check restic snapshots
   ```

6. **Check:** open the public address, sign in with a real email, upload a match, download the export, and restore the latest snapshot once on another machine.

**Updating:** `git -C /opt/tennis pull` and the same `docker compose ... up -d --build`. The database migrates itself on start.

## Phase 2: Garmin Connect import

Only through the official Garmin Connect Developer Program (no password, no unofficial libraries). The service is ready for it: `MatchLibrary.importFiles(user, files, opponent, source)` takes the files an importer fetched, and each match records its `source` and `source_ref`, so the activity id of Garmin can mark what was already imported.
