# Contributing to Tennis

Thanks for your interest! This project welcomes people who are new to
Connect IQ. If anything in this guide does not work for you, open an issue:
fixing the developer experience is a contribution too.

## Getting set up

1. **Install the Connect IQ SDK** (pick one):
   * The [official SDK Manager](https://developer.garmin.com/connect-iq/sdk/), or
   * [`connect-iq-sdk-manager-cli`](https://github.com/lindell/connect-iq-sdk-manager-cli):

     ```bash
     connect-iq-sdk-manager agreement view   # read it and note the hash
     connect-iq-sdk-manager agreement accept --agreement-hash <HASH>
     connect-iq-sdk-manager login            # your Garmin account
     connect-iq-sdk-manager sdk set 9.2.0
     connect-iq-sdk-manager device download --include-fonts --manifest manifest.xml
     export PATH="$(connect-iq-sdk-manager sdk current-path --bin):$PATH"
     ```

2. **Install [`uv`](https://docs.astral.sh/uv/)**. It runs the Python tools
   and installs their dependencies on first use.
3. **Create a signing key** (once): `make key`
4. **Build**: `make build` (defaults to `DEVICE=fr55`)
5. **Run the tests**: `make sim` (starts the simulator), then `make test`
6. **Try the app**: `make sim`, then `monkeydo bin/Tennis-fr55.prg fr55`

## Project layout

| Path | What lives there |
|---|---|
| `source/TennisApp.mc` | App entry point |
| `source/model/` | Match format, players, court sides and the packed point log |
| `source/engine/` | Scoring engine: state and statistics derived by replaying the point log (no UI code) |
| `source/match/` | Match screen decisions with no drawing: setup store, clock, input map, layout numbers, controller, texts, score fixes |
| `source/practice/` | Practice mode: counters by block, controller, texts, recorder over the match recorder, and its screens and menus (inside the `PracticeFlow` module) |
| `source/recording/` | The activity: session, laps, steps and distance fields, the stored match, and the small interfaces over the watch sensors, GPS and storage (see `docs/RECORDING.md`) |
| `source/ui/` | Views, delegates, menus and the theme (drawing and navigation only) |
| `source/i18n/` | Text lookup by language |
| `source/generated/` | Generated index of the string tables (do not edit) |
| `resources/texts/` | Generated string tables, one JSON resource for each language (do not edit) |
| `tests/` | Unit tests (`(:test)` functions, Run No Evil) and their helpers. Only the unit test build compiles them (`tests.jungle`, added by `make test-build`), so no test code takes memory on the watch. New test files go inside a module, because the global scope holds at most 253 members |
| `resources*/` | Launcher icon and the strings of each language |
| `scripts/` | String table and icon generators, resources check, device API audit, all devices build |
| `tools/` | Function length checker and its tests |
| `viewer/` | Static web viewer of the match report (`js/` code, `tests/` Node tests and parity fixtures); see `docs/VIEWER.md` |
| `service/` | Tennis Stats, the web service with accounts, history and comparisons, reusing the viewer's code; see `docs/STATS_SERVICE.md` |

## Changing text

1. Edit `resources/strings/strings.xml` and the same id in **every**
   `resources-<code>/strings/strings.xml` (por, spa, fre, deu, ita).
2. Run `make strings` to regenerate `source/generated/Strings.mc`, the
   tables in `resources/texts/` and the `names/strings.xml` of each
   language. The `strings.xml` files are the sources and are not compiled;
   only the strings that `manifest.xml` and the FIT contributions name are,
   from the `names` folders.
3. After a change to a key name (the short words at the edge of the match,
   ending and practice screens), run `make key-labels` to draw their images
   in `keylabels/` again.
4. `make resources-check` confirms that nothing is missing or stale.

## Adding a new language

1. Create `resources-<code>/strings/strings.xml` (ISO 639-2 code, for example
   `resources-jpn`) with every id from `resources/strings/strings.xml`.
2. Add `<iq:language><code></iq:language>` to `manifest.xml`.
3. Add the code to `LANGUAGES` in `scripts/generate_strings.py`, then run
   `make strings`.
4. Add `base.lang.<code> = resources-<code>/names` to `monkey.jungle`.
5. Add the code to `LANGUAGES` in `tools/key_labels.py` and the sheets of
   the language to `MatchDraw.keySheets`, in the order of `I18n.CODES`, then
   run `make key-labels`.

## Quality bar

All production code follows [docs/QUALITY.md](docs/QUALITY.md): function
bodies of at most 12 lines, all of SOLID and meaningful names. Run
`make check` before every commit (it needs the SDK, a signing key and `uv`),
plus `make sim` and `make test` for the simulator suite.

## Quality gates

Every PR must pass:

* XML validity, string catalogs in sync across languages and an up to date
  generated string table (`make resources-check`)
* Device API audit: every Toybox symbol used must exist on all target
  devices (`make audit`)
* A clean compile at type check level 2 with warnings on, for one device per
  screen shape (`make build-shapes`)
* Lint, type check and tests of the tools (`make lint-tools`,
  `make test-tools`)
* The stats service tests at 100% coverage and in a headless browser with
  accessibility checks (`make test-service`, `make test-service-e2e`; run
  `make service-setup` once first)
* The strict function length gate (`make function-length-gate`)
* All unit tests green on the simulator (`make test`)

Before a release, and after any change to the device list in
`manifest.xml`, also run `make build-all`: it compiles the app for every
supported device and reports each one on its own. It takes about a minute
and a half, so it is not part of `make check`.

See [docs/TESTING.md](docs/TESTING.md) for the full strategy, including the
manual pass on a real watch before releases.

## Conventions

* **English everywhere**: code, comments, commits, PRs and docs.
* Text the user sees always comes from the string resources, never literals.
* Colors must survive the 64 color MIP palette (every channel a multiple of
  `0x55`); see `source/ui/Theme.mc`.
* Commit messages: short imperative subject, for example
  `Add tie break scoring`.

## Releasing (maintainers)

1. Update `VERSION` in `source/ui/MenuKit.mc`, move the Unreleased
   section of `CHANGELOG.md` under the new version and run `make build-all`.
2. Tag: `git tag v1.x.y && git push --tags`. CI attaches `Tennis.iq` to the
   GitHub release.
3. Upload the `.iq` to the
   [Connect IQ developer dashboard](https://apps.garmin.com/developer/dashboard).
