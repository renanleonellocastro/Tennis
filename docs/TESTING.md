# Testing strategy

Connect IQ has no code coverage tooling and no UI automation on the watch, so
the strategy is: automated tests for everything testable, a mechanical device
API audit, and a manual pass on a real watch for hardware behavior.

| Layer | What | Runs where | Gate |
|---|---|---|---|
| Unit tests | Run No Evil suite (`tests/`) on the simulator | `make test` | Local before every commit; best effort on CI |
| Resources check | XML validity, string catalogs in sync, generated string tables up to date | `make resources-check` | `make check` and CI |
| Device API audit | Every Toybox symbol used against the API database of every target device | `make audit` | `make check` and CI |
| Compile matrix | Type check level 2 for one device per screen shape; all 80 devices when packaging | `make build-shapes`, `make package` | `make check` and CI |
| All devices build | Type check level 2 for each of the 80 devices on its own, one result per device (about a minute and a half) | `make build-all` | Manual, before each release; the release workflow on a version tag |
| Tool tests | The Python tools at 100% line and branch coverage | `make test-tools` | `make check` and CI |
| Watch pass | Hardware behavior that cannot be simulated | Real watch | Manual, before each release |

## Running the automated suite

```bash
make sim                 # start the simulator once
make test                # build with --unit-test and run on fr55
make test DEVICE=venu2   # same suite on a touch AMOLED device
```

The result line printed by the simulator decides the outcome: `make test`
passes only when it reads `PASSED` and no test failed or errored.

## What the suite covers today

* `ThemeTest`: every palette color keeps each channel a multiple of `0x55`,
  so it survives the 64 color MIP palette; the text splitting helpers.
* `I18nTest`: all six languages have every string key with a value.
* `MenuKitTest`: the main menu rows and the action each one maps to.
* `PointLogTest`: packing of a point into one number (result, ending, heart
  rate, time, with clamping) and the log operations.
* `PointSlotTest`: the three words of an entry in the `point_log` field,
  the newest three entries the engine keeps, undo lowering the newest
  sequence number, the field written before every timer start and stop, a
  resumed match repeating the newest entries, and the score text, the
  report and the stored score without a set that never started.
* `MatchMarksTest`: when the engine takes a mark, undo and corrections that
  go back over a mark, a match rebuilt from its marks being the match
  played, the state restored from its array, and the marks in storage.
* `MatchScoringTest`: points, games, sets and the end of the match in every
  format, with and without advantage, including both kinds of tie break.
* `MatchServeTest`: server rotation, serve side, second serve, ends and when
  a change of ends is due, inside and outside a tie break.
* `MatchPressureTest`: game, break, set and match point flags for both
  players and the deciding point.
* `MatchEngineTest`: faults and double faults, ace validity, a finished match
  rejecting entries, undo at every boundary and resume from a stored log.
* `MatchStatisticsTest`: every statistic for both players, durations and
  averages.
* `MatchSetupTest`: the setup choices, their cycling, labels, stored form
  and the match configuration they produce.
* `MatchClockTest`: the match clock with pause and resume, and how long a
  notice stays visible.
* `MatchInputTest`: which action each key and each tap maps to, and which
  watches can score with keys, with touch or not at all.
* `MatchLayoutTest`: rows and columns do not overlap on the three screen
  shapes, the serve ball stays inside a round screen, the font choice, the
  mini court, the touch control band and the wider spacing of the lower
  rows on a screen that is not round.
* `MatchPresenterTest`: every text of the match and final screens.
* `MatchControllerTest`: scoring in simple and detailed mode, faults, undo,
  pause, notices, change of ends, ending and reopening a match.
* `ScoreFixerTest`: undo of a whole game and awarding a game.
* `EndingChoicesTest`: the point ending list for each winner and server.
* `MatchFlowTest`: the rows of the match, final and resume menus and the
  methods they run, the setup menu with and without the GPS row, the save
  menu with its tags, saving with tags, the report pages of a match and the
  keys that turn them, the discard confirmation, and a short real activity
  recorded and discarded.
* `MatchTagsTest`: the surface and kind choices, their codes, texts in
  every language and how they are remembered.
* `MatchSummaryTest`: the setup word with its tags, the score of a closed
  and of an open set, the score text and its cut to the room of the field.
* `ReportTest`: every page of the report for both players (score, serve,
  point endings, pressure, time, body), the missing value mark, the pager,
  the layout on the three screen shapes and the length of the row labels in
  every language.
* `TextFitTest`: the length of every menu row, menu title, second line and
  ratio label of the report in every language, against the room measured
  on the Forerunner 55, and the length of the lines of every message
  screen and of the time and body labels of the report, against the frame
  ring and the width of the Venu Sq 2.
* `TextWidthTest`: the widest text of each place the app draws itself, in
  every language and with the largest numbers a match gives (sets of 7-6
  and 18-16, a clock of 9:59:59, a heart rate of 188, ratios of 88/88),
  measured in pixels in the fonts of the watch the suite runs on: against
  the edge of the screen on its row and against the neighbour on the same
  row. It covers the match screen (sets, banner, double notice, player
  labels, advantage, bottom row, touch controls), the practice screen, the
  final score, every row kind of the report, the message screens and the
  practice summary. The rows of a menu are drawn by the watch: their
  width is checked on the Forerunner 55 only, against the room measured
  on its screenshots (125 pixels on the row under the chosen one).
* `RecordingTest`: steps and distance counted from the first reading, over
  a pause, a missing reading and midnight, per lap; the recorder starting,
  pausing, opening laps with the score of their set, writing the summary
  fields, saving and discarding; the field ids and which fields a match and a
  practice each create; the real
  sensors, GPS and storage of the watch the suite runs on.
* `MatchStoreTest`: the stored match, one value per set, corrections that
  go back over a set, loading and going on, clearing, unknown headers.
* `MatchRecordingTest`: the controller recording a match: heart rate in the
  entries, pause, laps per set, the summary written when the match opens,
  when it is saved with tags and when the app closes, discard, and a
  resumed match with its score, clock and laps.
* `PacedSessionTest`: the wait after each start, stop and save of the
  activity: a stop and a save held back until the watch wrote the last
  record, a start that cancels a waiting stop, discard, the alarm of the
  watch and the goodbye message that stays while a save waits, and the
  point log field paced so a game given by the fix of the score reaches
  the file three entries at a time.
* `WholeMatch...Test` (one file per format, with `WholeMatchBench`) and
  `WholePracticeTest`: whole matches played point by
  point for every format, with and without advantage, simple and detailed,
  checked after every point against an independent count, plus a whole
  practice session.
* `PracticeLogTest`: hits, misses, undo inside the open block only, closing
  blocks, empty blocks that do not close, totals.
* `PracticePresenterTest`: success rate rounding, the texts of the practice
  screen and of the summary rows, and the summary pages.
* `PracticeControllerTest`: the practice actions behind the match keys and
  taps, counting, one lap per block with its hits and misses, pause, end,
  reopen, save, discard, the app closing, and the practice recorder.
* `PracticeFlowTest`: the rows of the practice and save menus and the
  methods they run, the confirmations, the summary paging keys, every
  practice text in every language, and a short real activity recorded and
  discarded.

The practice suites run with the rest in `make test`. The suite has 495
tests and passes with no failure on the Forerunner 55
(`fr55`), the Venu 2 (`venu2`) and the Venu Sq 2 (`venusq2`).

The recording tests use fakes for the session, sensors, GPS and storage
(`tests/RecordingFakes.mc`), so they need no sensor data.

The engine tests reach every function and both outcomes of every condition
in `source/model/` and `source/engine/`. This was measured once with a
throwaway probe over a copy of the sources, since the SDK has no coverage
report; nothing enforces it, so keep it true when the engine changes.

## What is not automated

| Not automatable | Reason | Covered by |
|---|---|---|
| Drawing itself (colors, shapes, what the watch draws in a menu) | The unit tests have no screen; they only measure text widths on a buffered bitmap | Looking at the simulator on fr55, venu2 and venusq2 |
| Functions that push, switch or pop views (`MatchFlow`, the delegates) | A view stack exists only in a running app | Watch pass; they hold no decision of their own |
| Touch against button input | Simulator input differs from a real digitizer | Watch pass |
| Vibration, tones and backlight | Hardware | Watch pass |
| Real heart rate, calories, steps and GPS in the saved activity | The simulator gives no sensor data without its menus | Watch pass |
| The activity file itself (sport, laps, fields) | The suite cannot read files | A scripted match on the simulator, see below; watch pass |

### Checking the activity file by hand

A saved match appears as a FIT file in the simulator folder
`$TMPDIR/com.garmin.connectiq/GARMIN/Activities/`. Any FIT reader shows the
sport (tennis), one lap per set and the developer fields of
`docs/RECORDING.md`. This was done once for M4 with a throwaway copy of the
app that played a scripted match by itself, and again for M5, when the
saved file was also converted with `uv run tennis-export` to check the
summary fields; the results are in `docs/RECORDING.md`. A session
discarded by the test suite can leave empty or stale laps in the next file
the simulator saves; that is a simulator effect, so save the file to check
in a run that follows another run of the app, not the test suite.

## Memory

The smallest watches give an app 128 kB. The memory in use was measured
once for M8 on the simulator, with a throwaway copy of the app that played
by itself a detailed match of 300 entries (150 serve faults and 150 points)
in the best of 3 format, ended it and opened the final menu and the save
menu, and printed `System.getSystemStats().usedMemory` after each step.
The few hundred bytes that the script itself takes are subtracted. 1 kB is
1024 bytes.

| Watch | Release build, highest | Debug build, highest |
|---|---|---|
| Forerunner 55 (`fr55`), measured again after the key names | not measured again | 107.3 kB |
| Forerunner 245 (`fr245`), measured again after the key names | not measured again | 107.6 kB |
| fenix 6 (`fenix6`), measured again after the key names | not measured again | 107.9 kB |
| fenix 6S (`fenix6s`) | 92.8 kB | 107.7 kB |
| Venu Sq (`venusq`) | 92.8 kB | 107.7 kB |
| Venu 2 (`venu2`), a touch watch with more memory | 81.3 kB | 81.8 kB |

The highest value is the moment the save menu opens after the long match.
The release build is the one of `make package` and of
`make build BUILD_OPTIONS=-r`; the debug build of a plain `make build`
takes about 15 kB more on these watches. On the Forerunner 55 debug build
the steps read, within half a kB: home screen 94.5 kB, main menu 96.0 kB, match setup
98.5 kB, start of the match 102.4 kB, after 300 entries 105.6 kB, point
ending list 106.5 kB, match menu 106.4 kB, final score 106.0 kB,
statistics 106.6 kB, save menu 107.7 kB. A practice of 12 closed blocks with its
summary and save menu stays at 99.2 kB in the debug build.

The point log field is paced since then (`PacedSession`): a value waits
about 1.5 seconds for its turn, and each value that waits takes about 70
bytes. The first measurement played 20 entries in 0.7 seconds, a pace no
player reaches, and at that pace the waiting values alone add about 7 kB.
So the Forerunner 55 debug build was measured again with one serve fault
and one point every 1.6 seconds, 300 entries in all: home screen 94.7 kB,
after 300 entries 106.2 kB, save menu 107.9 kB. To stay under the bar,
the format rules, the empty point log field and the report tables were
packed tighter, which gave back about 0.4 kB. The other rows of the table
and the steps listed above are from the first measurement.

The key names at the edge of the match, ending and practice screens came
later. On the watches that cannot turn text they are four small images,
loaded by the screen that shows them and let go when it closes. The three
watches with the least memory that use images were measured again at the
paced rhythm, in the debug build. Forerunner 55: match screen after 300
entries 106.7 kB, screen of how the point ended 107.3 kB, save menu
107.3 kB. Forerunner 245: 107.0 kB, 107.6 kB and 107.2 kB. fenix 6, whose
images are the largest: 107.1 kB, 107.7 kB and 107.3 kB, with 107.9 kB right
after the ending is chosen. The fenix 6S, the Venu Sq and the first Venu 2
row were not measured again.

The key names then grew to bold capitals of nearly 5 percent of the width
and got one sheet per screen and language (the per language image folders
had replaced each other, see the changelog). The same change stopped
compiling the `strings.xml` files, which the app never reads, and that gave
back about 2 kB that every screen holds. The release builds were compared
on the simulator before and after, reading its memory bar on a fresh match
in detailed mode: Forerunner 55 home 102.5 to 101.4 kB, match screen 112.7
to 111.4 kB, screen of how the point ended 114.0 to 112.5 kB; fenix 6 home
102.5 to 101.5 kB, match screen 113.1 to 112.8 kB, ending 114.6 to
113.5 kB. The bar counts more than `usedMemory`, so only the differences
carry over: every peak of the table is 0.3 to 1.5 kB lower. The debug build
of SDK 9.2.0 runs out of memory on the simulator already at the home
screen, before and after this change, so it was not walked again.

Until then the app builds compiled the test helpers too (the match
driver, the benches, the recording fakes): they carry no `(:test)`, so the
compiler kept them in the app, where they took memory on every screen. The
tests now live in `tests/`, which only the unit test build reads (through
`tests.jungle`). The Forerunner 55 release build was measured again with
SDK 9.2.0 at the paced rhythm (a serve fault and a point every 3.2
seconds, every point an error out, 300 entries in the best of 3 format,
then the final score, the final menu, the report and the save menu), the
script itself included (about 1.7 kB). Before and after: home screen 103.5
to 79.1 kB, start of the match 111.9 to 87.4 kB, after 300 entries 116.3 to
91.9 kB, report 115.3 to 90.9 kB, save menu 115.8 to 91.5 kB, highest 116.4
to 92.0 kB, of the 123.8 kB the simulator gives the app. Every screen gives
back 24.4 kB. The step that asks where a ball out went came next; the
same run, choosing a side for every ball out, reads: home screen 81.6 kB,
start of the match 89.9 kB, after 300 entries 95.4 kB, report 94.2 kB,
save menu 94.7 kB, highest 95.6 kB, about 3.6 kB above the run before it.

The readings are taken between the steps, so memory that a screen takes
and gives back while it draws is not in them, and nothing was measured on
a real watch. Keep the debug build under 108 kB: measure again after a
change that adds code or texts.

## Watch pass (before each release)

First run `make build-all`: every device in `manifest.xml` must compile.

Sideload: `make build DEVICE=fr55 BUILD_OPTIONS=-r`, then copy
`bin/Tennis-fr55.prg` to `GARMIN/APPS/` over USB. `-r` makes the release
build, the one the store package holds; it takes less memory than the debug
build (see [Memory](#memory)).

* [ ] The app opens on the home screen: frame ring, brand arc, app name and
      MENU pill, nothing clipped.
* [ ] START opens the menu with Start match, Practice and About.
* [ ] Practice opens the practice screen: block 1, 0 and 0, clock running.
      UP adds a hit, DOWN a miss, BACK takes the last entry back, START
      closes the block with a vibration and opens block 2. An empty block
      does not close.
* [ ] Practice on a touch watch: left half is a hit, right half a miss,
      the two pills at the bottom open the menu and close the block.
* [ ] Practice menu: pause stops the clock and the counters, resume starts
      them again; End asks first, then shows the summary with one row per
      block, the total and the time. More than four blocks turn pages.
* [ ] Practice summary: START offers Save and Discard, BACK goes on with
      the practice. A saved practice shows in Garmin Connect with one lap
      per block and its hits and misses.
* [ ] Start match opens the setup with the last choices and the start row
      selected; each row cycles its value.
* [ ] Five button watch: UP scores for me, DOWN for the opponent, START logs
      a serve fault, BACK undoes, holding UP opens the match menu and does
      not also score a point.
* [ ] Touch watch: a tap on the left half scores for me, on the right half
      for the opponent; the MENU and FAULT pills work on a two button watch.
* [ ] Two button watch with touch turned off shows the message asking to
      turn touch on.
* [ ] Detailed mode asks how the point ended; BACK on that list cancels the
      point.
* [ ] A change of ends vibrates and shows its notice.
* [ ] Match menu: pause and resume stop and restart the clock, fix the score
      undoes or awards a game, end match asks first.
* [ ] The final score screen shows after the last point; BACK reopens the
      match, START returns to the menu.
* [ ] The heart rate shows after the red dot next to the clock, and the row
      holds only the clock while there is no reading.
* [ ] On the final score screen START offers Save, Statistics and Discard;
      Discard asks first; Save and Discard end on a short message and
      return to the menu.
* [ ] Statistics, DOWN or a swipe up on the final score screen opens the
      report; UP and DOWN or a swipe turn its pages, BACK returns to the
      final score. Every page fits the screen, with heart rate and calories
      on the last one.
* [ ] Save asks for the surface and the kind of match, opens on the Save
      row, and the next match offers the same choices again.
* [ ] A saved match is in Garmin Connect as Tennis with one lap per set,
      heart rate, calories, and the Steps and Distance fields in the summary
      and in each lap. Compare the steps with the daily step count before
      and after.
* [ ] With the GPS switch on, the saved activity has a track; a watch
      without GPS shows no GPS row.
* [ ] Leaving the app in the middle of a match saves an activity; opening
      the app again offers Resume or Discard; Resume brings back the score
      and the clock, and the rest is saved as a second activity.
* [ ] About shows the version text.
* [ ] BACK leaves the menu and then the app.

This list grows with each milestone.
