# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

* Tennis Stats, a web service (`service/`, docs/STATS_SERVICE.md): sign in
  by email link, save matches from Garmin Connect files, history with
  filters and trends, side by side comparison, export and deletion of all
  data, heart rate and GPS kept only with a separate consent, optional
  ads after consent.
* Tennis Stats: the sign in email has an HTML version with a banner, a
  large sign in button and links to the site, the privacy policy and the
  source code, in light and dark colors, beside the plain text one.
* Tennis Stats: sign in emails go through Gmail with an app password
  (`TENNIS_STATS_MAILER=gmail`, or `smtp` for another server), so a link
  arrives in seconds; Brevo stays available.
* Web report: the zip reader refuses entries that inflate past 64 MB, the
  game tiles read their full description to screen readers, and a few
  labels have more contrast.

## [1.0.0] - 2026-12-20

The first public release: a tennis scorekeeper and match statistics app
for 80 Garmin watch models in six languages, with a free web report.

Highlights:

* Live score in five match formats, with one press point endings and the
  side of every ball out (long, wide left, wide right, own side).
* Statistics on the watch, a Tennis activity in Garmin Connect with one lap
  per set, practice mode and resume after the app closes.
* A visual, phone first web report with more statistics (second serve and
  return cards, big points, runs, errors by set, heart rate on the points,
  court heat map) and share links.
* Test code is left out of the app builds, which frees 24 kB of memory.

### Added

* Watch: after **Out**, a second screen asks where the ball went: long
  (past the baseline), wide left, wide right, or own side (it never crossed
  and did not reach the net), seen by the player who hit it. UP, DOWN and
  START pick the first three, holding UP picks own side, BACK returns to
  the ending. The side travels in free header bits of the point log field;
  files from before read as "not said". The match clock of an entry now
  counts up to about 9 hours.
* Converter and web viewer: the side of each ball out in `points.csv`
  (`out_side`) and `match.json` (`out_sides`, per player), and on the court
  of how the points ended, where each ball out lands past the baseline,
  past a side line or on the hitter's own half, with the count of each side
  under it. Links made before show their balls out past the baseline.

* Web viewer: the second serve and the return, right after the serve. For
  each player, the second serves hit, the share that went in, the points
  won on them and the double faults as a share of them, then the points
  won returning the first and the second serve. The cards show whenever
  anyone hit a second serve; a rate over fewer than five carries a small
  sample tag. Links made before show them too.
* Web viewer: every statistic the recorded points support, on the same
  page and ordered from what decided the match to the details. New cards:
  points won on serve and on return drawn on a court, big points (30-30,
  deuce or the deciding point, game points, set points, tie breaks), errors
  serving and returning, turnarounds (games won from 0-30 or worse, lost
  from 40-15 or better), love games, runs (points and games in a row,
  biggest recovery), errors by set, the pace of the match and, from the
  watch, the position serving and returning on a half court, steps and
  meters by set and the heart rate on won, lost, served, returned and
  pressure points with its peak. The flow of the match also tells the
  share of points each player was ahead. Links made before keep working and
  show the new cards too.
* Web viewer: a free page on GitHub Pages
  (https://renanleonellocastro.github.io/Tennis/) that shows the report of
  a match or a practice from the activity file, the `.fit` or the `.zip`
  of Garmin Connect "Export original". Scoreboard, strengths and
  weaknesses of each player, mirrored comparison bars, how the points
  ended, game by game tiles with breaks, the flow of the match, heart rate
  and a heat map on a drawn court. English and Brazilian Portuguese, light
  and dark, editable player names and a share link that carries the whole
  report in the part after `#`. The file never leaves the device. The
  converter is ported to JavaScript and parity tests compare both on the
  same files (docs/VIEWER.md).
* Key names at the edge of the screen. On a round watch that scores with
  the keys, a small word next to each key says what it does on the match
  screen (ME, FAULT, OPP, UNDO), on the practice screen (HIT, NEXT, MISS,
  UNDO) and when the app asks how a point ended. They follow the curve of
  the screen: watches with scalable fonts draw the text along the arc, the
  18 older watches without them load images made by
  `tools/key_labels.py` (`make key-labels`), one sheet per screen size,
  screen and language. The inner content of those screens is 12 percent
  smaller so the names have clear room, 15 percent on the watches with
  the images.
* Detailed mode: one press says how the point ended. UP is the out error,
  DOWN the net error, START the winner, BACK cancels. When the winner of
  the point served, START reads MORE and opens the full list, which also
  holds the ace. Touch watches get one tap area per ending. The codes in
  the point log are unchanged.
* A distinct short vibration for a point, a fault, an undo, a game, and a
  set, change of ends or end of match.
* **Project foundation** (M0): Connect IQ watch app for 80 Garmin watch
  models, the shared theme with colors that survive the 64 color displays,
  texts in six languages (English, Portuguese, Spanish, French, German and
  Italian), the launcher icon, the quality gates of `make check` and CI.
* **Scoring engine** (M1): five match formats (best of 3 sets, 2 sets plus
  a 10 point match tie break, 1 set, pro set to 8 games, tie break only),
  with or without advantage, serve rotation, serve side, change of ends,
  game, break, set and match point flags, statistics and undo. The point
  log is the only source of the score.
* **Match setup, screen and controls** (M2): setup that remembers the last
  choices, live score with the match clock, serve ball and mini court,
  scoring with the keys or by touch, a notice and a vibration at each
  change of ends, the match menu (pause, resume, fix the score, end) and
  the final score screen.
* **Detailed mode** (M3): how each point ended (winner, ace, error in the
  net, error out), serve faults and double faults.
* **Activity recording** (M4): a Tennis activity with heart rate, calories,
  steps, distance, optional GPS and one lap per set; save or discard at the
  end; a match interrupted when the app closes can be resumed.
* **Match report** (M5): statistics pages on the watch for both players
  (score, serve, point endings, pressure, time, body), summary fields in
  Garmin Connect and match tags (surface and kind of match) when saving.
* **Export** (M6): the `tennis-export` converter, which reads the activity
  file and writes `match.json`, `points.csv` when the file carries a point
  log and, with a GPS track, an approximate court heat map. It joins the
  activity files of a resumed match into one export. The data format is
  documented in [docs/DATA_FORMAT.md](docs/DATA_FORMAT.md).
* **Point log in the activity file** (M6): the watch writes every point and
  fault into the activity file, so an export has the match point by point.
  Proven with files recorded by the simulator.
* **Practice mode** (M7): hit and miss counters by block, one lap per block
  with its counters, a summary on the watch, save or discard, and the
  export of a practice as `blocks.csv` and `practice.json`.
* **Documentation**: user guide, store listing in six languages, release
  checklist, recording notes, testing strategy and quality bar.
* **Store assets** (M8): simulator screenshots of the real screens under
  `docs/images/screenshots/`.
* `make build-all`: compiles the app for every device in `manifest.xml` and
  reports each device on its own.
* `make build BUILD_OPTIONS=-r`: the release build for a watch plugged in
  by cable. On the simulator it takes about 15 kB less memory than the
  default debug build (`docs/TESTING.md`, Memory).
* **Release material**: a new README landing page, fresh simulator
  screenshots of the Forerunner 55, Venu 2 and Venu Sq 2 and of the web
  report, the store images (1440 by 720 hero, 500 by 500 cover, 128 by 128
  icons) made by `scripts/generate_store_assets.py`, the store listing in
  English and Portuguese and the dashboard steps of the release checklist.

### Changed

* `manifest.xml` carries the version of the app, 1.0.0.
* Web viewer: a visual report made for phones first. One card per idea with
  big numbers and almost no prose: the score with up to three chips per
  player (what went well in green, what to improve in amber), the serve on
  a drawn court (aces in the service boxes, double faults in the net, the
  first serve as a row of balls, held service games as tiles), break
  points as small scoreboards, and how the points ended on one court per
  player (winners in the corners, errors in the net and balls out beyond
  the lines). The heat map shows the whole court on both ends with a
  stronger palette, and the cards with data from the watch carry the name
  of its owner. A share link now opens in the language it was made in;
  older links still open.

* A press on a score key or on the fault key during a pause ends the
  pause, with a vibration, and logs nothing. The score turns amber while
  the match is paused.
* The change of ends notice stays until the next entry.
* Discard on the offer to resume a stored match asks for confirmation.
* The Settings entry of the menu, which opened nothing, is gone.
* The bottom row of the match screen sits three percent of the height
  higher on a round screen with no touch controls, and its parts stand
  closer together on every watch. On the
  Forerunner 55 a clock over one hour next to a heart rate of three digits
  came within a pixel or two of the frame ring.
* Shorter texts for menu rows that touched the edge of the Forerunner 55
  screen on the row under the chosen one: Portuguese ("Quem saca",
  "Voltar game", "Game p/ mim", "Game p/ adv."), Spanish ("Anular juego"),
  French ("Lancer match", "1er service"), German ("Beenden", "Netzfehler",
  "Ausfehler") and Italian ("No vantaggi", "Dettaglio", "Fine partita").
* The longest game label of the report reads "Longest" in English and
  "Maior" in Portuguese: on the Venu Sq 2 the longer labels touched a
  game time of ten minutes or more on the same line.
* The format rules, the empty point log field and the report tables take
  about 0.4 kB less memory, so the debug build stays under 108 kB on the
  Forerunner 55 with the paced point log (`docs/TESTING.md`, Memory).
* Spanish: the change of ends notice reads "Cambio lado", so "Juego.
  Cambio lado" fits the banner row of the Forerunner 55.
* The string tables are JSON resources, one for each language, and only the
  table of the watch language is loaded (about 14 kB less memory on the
  Forerunner 55).
* A match and a practice each write only their own developer fields to the
  activity file.
* Every menu carries the app name as its title. The longer titles wrapped
  and were cut on the small round screens.
* Shorter texts for menu rows and report labels in the six languages, so
  none is cut on the Forerunner 55. The match tie break format reads
  "2 sets + tie break".
* Shorter report labels in German, Spanish, Italian and Portuguese (game
  times, key points heart rate, service games held, break points saved,
  first serve in): on the Venu Sq 2 the longer ones touched or ran into
  the number on the same line.
* On a screen that is not round, the labels, the touch buttons and the clock
  of the match and practice screens sit further apart, and the title of the
  practice summary sits below the brand arc.
* A message screen breaks its text one character earlier, so the about
  text takes two lines and stays inside the frame ring of a rectangular
  screen.
* The release workflow compiles every device on its own before packaging.

### Fixed

* The app took 24 kB more memory than it needed on every watch: the app
  builds compiled the helpers of the unit tests (match driver, benches,
  recording fakes), which carry no `(:test)` mark. The tests moved from
  `source/tests` to `tests`, which only the unit test build reads
  (`tests.jungle`). On the Forerunner 55 release build a match of 300
  entries now peaks at 92.0 kB instead of 116.4 kB, of 123.8 kB.
* Six layout tests failed on the Venu 2 and the Venu Sq 2: they held the
  numbers of the watches that draw the key names from images. Each kind of
  build now checks its own numbers.
* The key names of the 18 watches that draw them from images were too
  small to read on a real Forerunner 55 and came in one language for all:
  the compiler makes only strings language specific, so the images of the
  per language folders replaced each other and a watch in English showed
  the Spanish words. Each language now has its own images, chosen by the
  language of the texts. The letters are bold capitals of nearly 5 percent
  of the screen width (10 pixels on the Forerunner 55, 6 before) in white
  (the 208 pixel screen has no grey and the dim grey was too dark on the
  64 color screens), close to the edge.
* The text sources (`strings.xml`) are no longer compiled: the app reads
  its texts from the tables in `resources/texts`, and the more than 100
  compiled strings took about 2 kB of memory for as long as the app ran.
  Only the app name and the labels of the activity fields are compiled,
  from the `names` folder of each language.
* UP, DOWN and START did nothing on the match and practice screens of a
  real watch. The watch offers a key to the page and select behaviors
  first and to the key handler only when they decline it; both screens
  took those behaviors to block stray gestures, so no score key ever
  reached the match. They now let them through. The simulator tests had
  called the handlers directly and never sent a real key.

* A game given by "Fix the score" logs four points or more at once, but
  the activity file takes three entries per record: the oldest of them
  never reached the file, and the converter stopped the replay there. The
  point log field is now paced, so those entries reach the file three at
  a time.
* Converter: when the app closed within the second a set ended, the short
  lap that followed was taken for the lap that closed the set and
  `set_scores_match` came out false for a file that was right. A lap with
  no game is no longer compared.
* A finished match that was reopened with BACK and finished again within
  about a second lost its last entry in the activity file. The watch now
  waits for the last record before it stops and saves.

[Unreleased]: https://github.com/renanleonellocastro/Tennis/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/renanleonellocastro/Tennis/releases/tag/v1.0.0
