<div align="center">

<img src="resources/drawables/launcher_icon.png" alt="Tennis logo" width="96"/>

# 🎾 Tennis

**Score, point endings and match stats for your tennis, on Garmin devices.**

Keep the score on your wrist with one press per point, note how every point
ended, record heart rate and GPS, then open a full visual report of the
match in your browser and share it with your opponent.

[![CI](https://github.com/renanleonellocastro/Tennis/actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/renanleonellocastro/Tennis?include_prereleases&color=ff5500)](../../releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-ffaa00.svg)](LICENSE)
[![Connect IQ](https://img.shields.io/badge/Connect%20IQ-%E2%89%A53.2-ff8800)](https://developer.garmin.com/connect-iq/)
[![Connect IQ Store](https://img.shields.io/badge/Connect%20IQ%20Store-get%20it-007cc3)](https://apps.garmin.com/apps/ecf5c416-2c1e-49a4-9061-9f7decd8a20e)
[![Devices](https://img.shields.io/badge/devices-80-ffaa00)](#-supported-devices)
[![Languages](https://img.shields.io/badge/languages-6-ff5500)](#-languages)
[![Web report](https://img.shields.io/badge/web%20report-open-aaff00)](https://renanleonellocastro.github.io/Tennis/)

<img src="docs/images/store-hero.png" alt="Tennis: score and match stats on Garmin devices" width="820"/>

**[⌚ Get Tennis on the Connect IQ Store](https://apps.garmin.com/apps/ecf5c416-2c1e-49a4-9061-9f7decd8a20e)**

[Screenshots](#-screenshots) •
[Features](#-features) •
[Your stats](#-get-your-stats) •
[Devices](#-supported-devices) •
[Build](#-build-from-source) •
[Data and privacy](#-data-and-privacy)

</div>

---

## 📷 Screenshots

### On the watch

<div align="center">

| Live score | Break point | How it ended | Where it went | You won |
|:---:|:---:|:---:|:---:|:---:|
| <img src="docs/images/screenshots/match.png" width="150"/> | <img src="docs/images/screenshots/break-point.png" width="150"/> | <img src="docs/images/screenshots/ending.png" width="150"/> | <img src="docs/images/screenshots/out-side.png" width="150"/> | <img src="docs/images/screenshots/final.png" width="150"/> |

| Serve stats | Point stats | Practice | Touch watch | Square watch |
|:---:|:---:|:---:|:---:|:---:|
| <img src="docs/images/screenshots/report.png" width="150"/> | <img src="docs/images/screenshots/report-points.png" width="150"/> | <img src="docs/images/screenshots/practice.png" width="150"/> | <img src="docs/images/screenshots/touch.png" width="150"/> | <img src="docs/images/screenshots/square.png" width="150"/> |

<sub>Forerunner 55, Venu 2 and Venu Sq 2 simulators, in English, with a made up match. The simulator has no heart rate sensor, so the clock stands alone.</sub>

</div>

### In the web report

<div align="center">

| The score | Points won | How the points ended | Court map |
|:---:|:---:|:---:|:---:|
| <img src="docs/images/report/score.png" width="190"/> | <img src="docs/images/report/points-won.png" width="190"/> | <img src="docs/images/report/endings.png" width="190"/> | <img src="docs/images/report/court.png" width="190"/> |

<sub>A phone view of the report of a made up match between Ana and Bia.</sub>

</div>

## ✨ Features

- 🎾 **Live scoring**: UP for your point, DOWN for the opponent's. Game
  points in large digits, the sets above, a ball next to the server and a
  mini court with the side to serve from.
- ⚡ **Endings in one press**: in detailed mode the next key says how the
  point ended. **OUT** and **NET** sit on their own keys, **WINNER** on
  START, and **ACE** one step away when the winner served.
- 📍 **Where the ball went**: after **OUT**, one more press says long,
  wide left, wide right or own side, seen by the player who hit it.
- 🎯 **Serve faults with one key**: the first press marks a second serve,
  the second one is a double fault and the point goes to the receiver.
- 🏆 **Five formats**: best of 3 sets, 2 sets plus a 10 point match tie
  break, 1 set, pro set to 8 games, or a tie break only. No advantage is a
  switch.
- 🔔 **Big moments**: **BREAK POINT**, **SET POINT** and **MATCH POINT**
  labels, a vibration at each change of ends, and a different buzz for a
  point, a fault, an undo and a game.
- ↩️ **Undo and fix**: BACK takes back the last entry; the menu can undo
  a game or give one to either player. A match cut short by the app closing
  can be resumed.
- 📊 **Stats on the watch**: score, serve, point endings, pressure, time and
  body pages for both players, right after the match.
- 🏋️ **Practice mode**: count hits and misses in blocks, with the success
  rate of each block.
- ❤️ **A real Tennis activity**: heart rate, calories, steps, distance,
  optional GPS and one lap per set in Garmin Connect, tagged with surface
  and type of match.
- 🗺️ **Web report**: a free page that turns the activity file into a phone
  first report with more than 20 cards, from points won and the second serve
  to big points, runs, errors by set, heart rate on key points and a heat
  map of where you stood. Share it with one link.
- 🌍 **6 languages** following the watch: English, Português, Español,
  Français, Deutsch, Italiano.

## 📈 Get your stats

The watch stores every point inside the activity file. To see the full
report:

1. Save the match on the watch and let it sync to Garmin Connect.
2. On a computer, open the activity on
   [connect.garmin.com](https://connect.garmin.com), click the gear icon and
   choose **Export original**. You get a `.zip` file.
3. Open the [web report](https://renanleonellocastro.github.io/Tennis/) and
   drop the `.zip` (or the `.fit` inside it) on the page.
4. Type the names of the players, if you like, and press **Create the
   link** to send the report to your opponent. It opens in any browser, with
   no app and no file.

A match that was closed and resumed is saved as two activities: drop both
files together. More in [docs/VIEWER.md](docs/VIEWER.md).

Prefer spreadsheets? The `tennis-export` converter turns the same file into
`points.csv`, `match.json` and a heat map on your own computer (see
[docs/DATA_FORMAT.md](docs/DATA_FORMAT.md)):

```bash
uv run tennis-export activity.fit --out my-match
uv run tennis-export first-half.fit second-half.fit --out my-match   # a resumed match
```

## 🎮 Controls

| What you want | Five buttons | Two buttons and touch |
|---|---|---|
| Point for me | UP | Tap the left half |
| Point for the opponent | DOWN | Tap the right half |
| Serve fault | START | Tap **FAULT** |
| Undo | BACK | BACK or a back swipe |
| Match menu | Hold UP | Tap **MENU** |

On round watches with buttons, a small word next to each key says what it
does. Watches with buttons and touch accept both. The full guide is in
[docs/USER_GUIDE.md](docs/USER_GUIDE.md).

## ⌚ Supported devices

Forerunner 55 (the reference device) and the Forerunner 70, 165, 170, 245,
255, 265, 570, 745, 945, 955, 965 and 970 series, fenix 6, 7, 7 Pro, 8, E
and 9 series, Epix 2 and Epix Pro, Enduro 3, Venu, Venu 2, Venu 3, Venu 4,
Venu X1 and Venu Sq series, vivoactive 4, 5 and 6, Instinct 3 AMOLED and
Instinct Crossover AMOLED, MARQ 2, Descent Mk3 and D2 Mach 1 and 2. That is
80 models, all on Connect IQ API 3.2 or newer. GPS is offered only on
watches that have it. Version 1 is for singles.

<details>
<summary>Full device list</summary>

`fr55` `fr70` `fr165` `fr165m` `fr170` `fr170m` `fr245` `fr245m` `fr255`
`fr255m` `fr255s` `fr255sm` `fr265` `fr265s` `fr745` `fr945` `fr945lte`
`fr955` `fr965` `fr970` `fr57042mm` `fr57047mm` `enduro3` `epix2`
`epix2pro42mm` `epix2pro47mm` `epix2pro51mm` `fenix6` `fenix6pro` `fenix6s`
`fenix6spro` `fenix6xpro` `fenix7` `fenix7pro` `fenix7pronowifi` `fenix7s`
`fenix7spro` `fenix7x` `fenix7xpro` `fenix7xpronowifi` `fenix8pro47mm`
`fenix8solar47mm` `fenix8solar51mm` `fenix9pro43mm` `fenix9pro47mm`
`fenix9pro51mm` `fenix9prosolar47mm` `fenix9prosolar51mm` `fenix843mm`
`fenix847mm` `fenix943mm` `fenix947mm` `fenixe` `venu` `venu2` `venu2plus`
`venu2s` `venu3` `venu3s` `venu441mm` `venu445mm` `venusq` `venusq2`
`venusq2m` `venusqm` `venux1` `vivoactive4` `vivoactive4s` `vivoactive5`
`vivoactive6` `instinct3amoled45mm` `instinct3amoled50mm`
`instinctcrossoveramoled` `d2mach1` `d2mach2` `d2mach2pro` `descentmk343mm`
`descentmk351mm` `marq2` `marq2aviator`

</details>

## 🌍 Languages

| | Language | |
|---|---|---|
| 🇺🇸 | English | default |
| 🇧🇷 | Português | |
| 🇪🇸 | Español | |
| 🇫🇷 | Français | |
| 🇩🇪 | Deutsch | |
| 🇮🇹 | Italiano | |

The app follows the watch language. The web report speaks English and
Brazilian Portuguese.

## 🔒 Data and privacy

- **No accounts, no ads, no tracking.** The app has no internet permission.
- **Your data stays yours.** The match in progress lives on the watch;
  saved matches are activities in your own Garmin account.
- **Open format.** Every point, fault, ending, out side, score and time is
  written into the FIT activity file. The fields are documented in
  [docs/DATA_FORMAT.md](docs/DATA_FORMAT.md).
- **The web report runs in your browser.** The file is never uploaded. A
  share link carries the report inside the link itself, after the `#`,
  which browsers never send to a server. Court positions in a link are in
  meters relative to the court, never GPS coordinates.
- **GPS is approximate.** A watch GPS is off by 3 to 5 meters, so the heat
  map shows regions, not exact spots.

## 📖 Documentation

* [User guide](docs/USER_GUIDE.md): recording a match, the controls on each
  kind of watch, the report and the export.
* [Web report](docs/VIEWER.md): every card of the report, privacy and how
  the page works.
* [Data format](docs/DATA_FORMAT.md): the fields of the activity file and
  the converter output.
* [Store listing](docs/STORE_LISTING.md) and
  [release checklist](docs/RELEASE_CHECKLIST.md): the store texts and the
  publishing steps.
* [Plan](docs/PLAN.md): the agreed requirements, decisions and milestones.
* [Tennis Stats](docs/STATS_SERVICE.md): the web service that keeps your
  match history, trends and comparisons (sign in by email link).

## 🛠 Build from source

You need the Connect IQ SDK, a signing key and
[`uv`](https://docs.astral.sh/uv/). The one time setup is in
[CONTRIBUTING.md](CONTRIBUTING.md).

```bash
make build      # compile for the Forerunner 55 (DEVICE=venu2 picks another watch)
make sim        # start the simulator
make test       # run the unit tests on the simulator
make check      # every local quality gate
make package    # the store ready dist/Tennis.iq for all 80 watches
```

To try it on a real watch, run `make build DEVICE=<watch> BUILD_OPTIONS=-r`
and copy `bin/Tennis-<watch>.prg` into the `GARMIN/APPS` folder over USB.

Project layout:

* `source/`: the app (entry point, `model/`, `engine/`, `match/`,
  `recording/`, `ui/`, `i18n/` and the generated string table)
* `tests/`: the unit and simulator tests, read only by the test build
  (`tests.jungle`), so no test code reaches the watch
* `resources*/`: launcher icon and the strings of the six languages
* `keylabels/`: the images of the key names for the watches that cannot
  turn text, one sheet per screen size, screen and language, made by
  `make key-labels` from the strings
* `scripts/`: string table, icon and store image generators, resources
  check and device API audit
* `tools/`: function length checker, key name image generator, the
  `tennis_export` converter and their tests
* `viewer/`: the static web viewer and its tests
  ([docs/VIEWER.md](docs/VIEWER.md))
* `docs/`: [plan](docs/PLAN.md), [user guide](docs/USER_GUIDE.md),
  [store listing](docs/STORE_LISTING.md), [quality bar](docs/QUALITY.md),
  [testing strategy](docs/TESTING.md), [recording](docs/RECORDING.md),
  [data format](docs/DATA_FORMAT.md) and [web viewer](docs/VIEWER.md)

## 🤝 Contributing

Ideas and feedback are welcome: open an
[issue](https://github.com/renanleonellocastro/Tennis/issues) to suggest a
statistic, a scoring format or a device. To change the code, read
[CONTRIBUTING.md](CONTRIBUTING.md) first. Every change passes `make check`
and the simulator tests; the bar is in [docs/QUALITY.md](docs/QUALITY.md).

## 📦 Releasing

Tag `v*` and CI builds every device and attaches the store ready
`Tennis.iq` to a GitHub release, ready for the
[Connect IQ developer dashboard](https://apps.garmin.com/developer/dashboard).
The store texts are in [docs/STORE_LISTING.md](docs/STORE_LISTING.md), the
store images come from `scripts/generate_store_assets.py`, and the owner
steps are in [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md).

## 👨‍👩‍👧 Same family as Stretches

Tennis comes from the developer of
[Stretches](https://github.com/renanleonellocastro/Stretches) and shares its
look: black background, one warm accent, large readable numbers and simple
button controls that work on every supported watch.

## 📄 License

[MIT](LICENSE). Free to use, modify and distribute. If it helps your game,
a ⭐ on the repo is a nice way to say thanks.

<sub>Garmin, Connect IQ and the watch names are trademarks of Garmin Ltd. or its subsidiaries. This project is not affiliated with Garmin.</sub>
