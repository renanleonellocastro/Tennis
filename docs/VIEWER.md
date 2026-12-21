# Web viewer

The web viewer is a free page that shows the report of a match, or of a
practice, straight from the activity file. Open it, drop the file and the
report appears as a column of cards, made for a phone first, ordered from
what decided the match down to the details. Heart rate, times, calories,
steps and the court map come only from the watch, so those cards carry the
badge "Watch of" and the owner's name.

1. The score, with a few chips per player (what went well in green, what to
   improve in amber) and the totals of the watch.
2. Points won: a ball on the other end for each point, and the share of all
   points, of the points on serve and of the points on return.
3. The serve: aces, double faults, first serves in and won, service games.
4. The second serve: how many each player hit, the share that went in,
   the points won on them and the double faults as a share of them.
5. The return: the points won returning the first serve and returning the
   second serve.
6. Break points converted and saved.
7. Big points: the points won at 30-30, at deuce (or the deciding point of a
   match without advantage), with a game point, with a set point, and the
   tie breaks. Only the situations of the match are shown.
8. How the points ended, drawn on a court for each player, with each ball
   out past the baseline, past a side line or on the own half of its hitter.
9. Errors serving and returning: the share of the points served or
   returned that the player lost to an own error (net, out, double fault).
10. Every game, with its server and breaks.
11. Turnarounds: games won from 0-30 or worse, and games lost from 40-15 or
    better.
12. Love games: service games held and return games broken without losing
    a point, shown only when there was one.
13. Runs: the most points and games in a row, and the biggest recovery,
    the most points of difference won back while behind.
14. The flow of the match, with the best lead and the share of points each
    player was ahead.
15. Errors by set, one ball per error, to see whether a player tired.
16. Pace: the minutes of each set, the average and the longest game (the
    first game of a later set holds the rest between sets and is left out)
    and the seconds between points.
17. Where the watch owner stood, as a heat map.
18. Position serving and returning: the share of time near the net, in the
    back court and behind the baseline, on a half court for each.
19. Movement by set: steps, meters and steps per game.
20. Heart rate over the match.
21. Heart rate on the points: the peak and the game it came in, points won
    against lost, serving against returning, and break and set points
    against the others.

A card with nothing to tell stays out: the second serve and return cards
need a second serve by either player (a rate over fewer than five second
serves carries a small sample tag instead), the error cards need the
detailed level and errors marked, errors by set need two sets, the watch cards need
its GPS, steps or heart rate, and a heart rate comparison needs three rated
points on each side. Heart rate zones are not shown: the file does not
carry the zones of the owner.

Address: <https://renanleonellocastro.github.io/Tennis/>

## Privacy

* The file never leaves your device. The page reads it in your browser and
  sends nothing to any server. It loads no fonts, scripts or trackers from
  other sites; everything it needs comes with the page.
* The page remembers only your choice of language and of light or dark
  colors, in the storage of your browser.
* A share link holds the whole report inside the link itself, after the
  `#` sign. Browsers never send that part to a server, so the report
  travels only with the link. Whoever has the link sees the match, the
  heart rate of the watch owner and the positions on the court. The
  positions are in meters relative to the court, never GPS coordinates, so
  the link does not say where the court is.

## Getting the file from Garmin Connect

1. Open [connect.garmin.com](https://connect.garmin.com) on a computer and
   open the activity of the match.
2. Click the gear icon at the top right of the activity.
3. Choose **Export original**. You get a `.zip` file: drop it on the page
   as it is, or the `.fit` file inside it.

A match that was closed and resumed on the watch is saved as two or more
activities. Export each one and drop all the files together, in any order.

## Using the page

* **Names**: the watch owner is "Me" and the other player "Opponent"
  ("Eu" and "Adversário" in Portuguese) until you type the names in the
  fields above the report.
* **Share**: **Create the link** at the end of the report makes the link,
  with the names and the language of the page, and **Copy** copies it. The
  opponent opens it in any browser, with no file and no app, in the language
  it was made in. Links made before the language was added open in the
  language of the browser.
* **Language**: English or Brazilian Portuguese, picked from the language
  of the browser; the button at the top switches it.
* **Colors**: light or dark, following the system until you choose with
  the button at the top.
* **Details**: point at, tap or focus a game, a point of a chart or a zone
  of the court to see its details.
* **Court**: the whole court with the positions of the watch owner on both
  ends, as the GPS recorded them, from red (little time) to a white hot core
  (most time). The shares of time in each zone count both ends alike. A
  watch GPS is off by 3 to 5 meters, so read the patches as regions, not
  exact spots.
* **Practice**: a practice file shows its blocks with hits, misses and the
  success rate, the heart rate and, with GPS, the court.

An activity of another app, a file of a newer version of the app or files
of two different matches show a message that says why, instead of a
report.

## How it works

The page is static: `viewer/index.html`, `viewer/css`, `viewer/js` and
`viewer/fonts`, with no build step and no package to install.

* `js/fit/`: a small FIT decoder that reads only the messages the report
  needs (records, laps, the session and developer fields). It follows the
  official Garmin FIT SDK in how it decodes values, but it is written for
  this page, because the license of the JavaScript SDK does not allow
  shipping it to others.
* `js/export/`: a line by line port of the Python converter
  (`tools/tennis_export/`). The same point log gives the same score,
  statistics, sets, games, heat map fit and CSV rows.
* `js/files/`: opens `.fit` files and the `.zip` of Garmin Connect (the
  browser unzips with `DecompressionStream`). An entry that inflates past
  64 MB is refused as unreadable, so a zip bomb cannot exhaust memory.
* `js/report/`: the snapshot (the small set of numbers a report needs), the
  share link (the snapshot, names and language, compressed with `deflate`
  and written in base64url after `#r=`), and the facts of each section.
  `stakes.js` replays the log once more to give each point the score of its
  game and who held a game or set point; the statistics of the cards
  (`serve_return.js`, `second_serve.js`, `clutch.js`, `game_story.js`, `runs.js`, `errors.js`,
  `rhythm.js`, `movement.js`, `heart.js`) are computed from the points,
  games and series of the report, so a share link made before them shows
  them too.
* `js/ui/`: the cards and charts, written as HTML and SVG text, the court
  drawing the serve and point cards share (`js/ui/drawings/sketch.js`), and
  `app.js`, which answers the events of the page.
* `js/i18n/`: the texts of each language. A test checks that both
  languages have the same texts.

A share link replays the packed point log of the snapshot with the same
code as a dropped file, so the link and the file give the same numbers.

The fonts are Barlow Condensed (`@fontsource/barlow-condensed` 5.3.1) and
Inter (`@fontsource-variable/inter` 5.3.2), latin subset, under the SIL
Open Font License (`viewer/fonts/LICENSE-*.txt`).

## Development

* `make test-viewer`: the viewer tests on the Node built in test runner
  (Node 22 or later), at 100% line coverage of `viewer/js`. It is part of
  `make check` and of CI.
* `make viewer-fixtures`: writes again the FIT files and the converter
  output in `viewer/tests/fixtures/`, which the parity tests compare with
  the JavaScript port. A Python test fails when they are stale.
* `make viewer-serve`: serves the page on <http://localhost:8000>.

The workflow `.github/workflows/pages.yml` publishes the page on GitHub
Pages on every push to `main` that changes `viewer/`. It publishes only the
files the page loads, never the tests or fixtures. Pages must be enabled
once in the settings of the repository, with GitHub Actions as the source.
