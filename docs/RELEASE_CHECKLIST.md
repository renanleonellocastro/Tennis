# Release checklist for 1.0.0

What only the owner can do before Tennis 1.0.0 is published. Everything
else is done and checked on the simulator; the results are in
[TESTING.md](TESTING.md) and [RECORDING.md](RECORDING.md).

## 1. Repository secrets

Add these in GitHub, under Settings, Secrets and variables, Actions. Until
they exist, CI skips the watch build and the release workflow attaches
nothing.

* [ ] `GARMIN_USERNAME` and `GARMIN_PASSWORD`: the Garmin login that
      downloads the SDK and the device files.
* [ ] `CIQ_SIGNING_KEY_B64`: the developer key in base64
      (`base64 -i developer_key.der`). Every later version must be signed
      with this same key, or the store treats it as another app.

## 2. Test on a real watch

Sideload with `make build DEVICE=<your watch> BUILD_OPTIONS=-r` and copy
`bin/Tennis-<your watch>.prg` to `GARMIN/APPS/` over USB. `-r` makes the
release build, the one the store package holds. The full list is
the watch pass in [TESTING.md](TESTING.md). These are the points that the
simulator could not show:

* [ ] **Buttons**: UP and DOWN score, START logs a fault, BACK undoes.
      Holding UP opens the match menu and does not also score a point.
* [ ] **Touch** (touch watch): a tap on the left or right half scores, a
      swipe up on the final score opens the statistics, the **MENU**,
      **FAULT** and **NEXT** buttons work on a watch without UP and DOWN.
* [ ] **Vibration**: at each change of ends, and when a practice block
      closes.
* [ ] **Heart rate**: shown next to the clock during the match and on the
      **BODY** page of the statistics, with calories.
* [ ] **Steps and distance**: the **Steps** field of a saved match is close
      to the change of the daily step count.
* [ ] **GPS**: with the switch on, the saved activity has a track, and
      `uv run tennis-export` draws `heatmap.png` from its file.
* [ ] **Smart Recording**: set the watch to Smart Recording, play a short
      detailed match, save it, export the `.fit` file from Garmin Connect
      and run `uv run tennis-export`. `points.csv` must have every point
      you logged, in order.
* [ ] **Quick save**: finish a match and save it right after the last
      point; then reopen a finished match with BACK, log another point and
      save at once. Both exports must have their last point. The goodbye
      message stays up to a second and a half longer while the watch
      writes; that is expected.
* [ ] **Resume**: leave the app in the middle of a match, open it again,
      choose **Resume**, finish and save. Give both `.fit` files to
      `tennis-export`: one result with all the points.
* [ ] **Garmin Connect view**: the activity is Tennis, with one lap per
      set, heart rate, calories, and **Steps** and **Distance** in the
      summary and in each lap. A practice shows one lap per block with
      **Hits** and **Misses**. Note the exact name of the export action for
      the user guide.
* [ ] **Text**: nothing cut on your watch in your language.

Correct [USER_GUIDE.md](USER_GUIDE.md) and
[STORE_LISTING.md](STORE_LISTING.md) wherever the watch behaves
differently.

## 3. Store decisions

* [ ] **Name**: the listing proposes "Tennis: Score and Match Stats". The
      watch itself shows "Tennis". Check the length limit on the dashboard.
* [ ] **Category**: Health & Fitness, as Stretches.
* [ ] **Support contact**: the GitHub issues page,
      https://github.com/renanleonellocastro/Tennis/issues. No personal
      email in the listing or in the repository.
* [ ] **Translations**: the app texts in Portuguese, Spanish, French,
      German and Italian and the Portuguese store text were not reviewed by
      native speakers.

The store images are ready: `docs/images/store-hero.png` (1440 x 720),
`store-cover.png` (500 x 500), `store-icon-24bit.png` and
`store-icon-64color.png` (128 x 128) and the screenshots in
`docs/images/screenshots/`. See [STORE_LISTING.md](STORE_LISTING.md).

## 4. Tag and build

`CHANGELOG.md` already dates 1.0.0 on 2026-12-20 and `manifest.xml`
carries `version="1.0.0"`. If the tag goes out on another day, change the
date first; for a later version raise both.

* [ ] Merge the release branch into `main`.
* [ ] On `main`: make sure the simulator app is open, then run
      `make check`, `make test`, `make build-all` and `make package`.
* [ ] `git tag v1.0.0 && git push origin v1.0.0`. With the secrets of
      step 1 the release workflow compiles every device and attaches
      `Tennis.iq` to the GitHub release `v1.0.0`. Without them it stays
      green and attaches nothing: create the release on GitHub and attach
      `dist/Tennis.iq` from `make package` by hand.
* [ ] Paste the 1.0.0 section of `CHANGELOG.md` as the release notes.

## 5. Connect IQ developer dashboard

The names below are the ones the dashboard used for Stretches; small
differences on the page are possible.

1. [ ] Sign in at
       [apps.garmin.com/developer/dashboard](https://apps.garmin.com/developer/dashboard)
       with the Garmin account that owns Stretches.
2. [ ] Choose **Upload an App** and select `Tennis.iq` (from the GitHub
       release, or `dist/Tennis.iq`). The dashboard reads the app type,
       the 80 devices, the permissions and the languages from the package.
3. [ ] **Version**: `1.0.0`.
4. [ ] **Title**, **Description** and **What's new**: paste the English
       blocks of [STORE_LISTING.md](STORE_LISTING.md) as they are (plain
       text, no emojis).
5. [ ] **Category**: Health & Fitness.
6. [ ] **Images**: the hero, the cover and the store icon from
       `docs/images/` (the 64 color icon where the dashboard asks for one
       for MIP watches), then the screenshots in the order of
       [STORE_LISTING.md](STORE_LISTING.md#screenshots).
7. [ ] **Support**: the issues page URL. If the form insists on an email,
       that is your choice; it is not stored anywhere in this repository.
8. [ ] **Privacy**: no policy needed; paste the privacy statement of
       [STORE_LISTING.md](STORE_LISTING.md#privacy) where the form offers a
       field for it.
9. [ ] **Portuguese**: add Portuguese as a listing language and paste the
       Portuguese name, description and what's new.
10. [ ] Check the preview: the hero and the screenshots in order, no text
        cut, "Garmin" never used alone in the images or texts.
11. [ ] **Submit** for review. Garmin reviews new apps by hand, usually in a
        few days, and writes by email if anything must change (Stretches was
        sent back once for the trademark wording, already avoided here).
12. [ ] When it is approved, open the store page, add its link to the top
        of `README.md` and to the GitHub release, and install it on your
        own watch from Connect IQ to check that the store build runs.

Every later version: raise the version on upload, sign with the same key
(`CIQ_SIGNING_KEY_B64`), tag `vX.Y.Z` and upload the new `Tennis.iq` to the
same app on the dashboard, never as a new app.
