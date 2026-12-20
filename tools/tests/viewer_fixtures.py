"""Writes the parity fixtures of the web viewer: FIT files built here and what the Python converter makes of them.

The viewer tests (viewer/tests/parity.test.js) read every FIT file of a case, run the JavaScript port of the
converter and compare its result with `expected.json`, the output of this converter. `make viewer-fixtures`
writes them again; test_viewer_fixtures.py fails when the committed copies are stale.
"""

from __future__ import annotations

import csv
import json
import sys
import tempfile
from pathlib import Path
from typing import TYPE_CHECKING, Any

from fit_builder import FitBuilder, track_from_meters
from match_script import (
    ACE,
    ERROR_NET,
    ERROR_OUT,
    FAULT,
    LONG,
    ME_WINS,
    OPPONENT_WINS,
    OWN_SIDE,
    UNKNOWN_SIDE,
    WIDE_LEFT,
    WIDE_RIGHT,
    WINNER,
    WatchLog,
    config,
    pack_setup,
)
from tennis_export.cli import export
from tennis_export.errors import ExportError
from tennis_export.replay import replay
from tennis_export.rules import OPPONENT

if TYPE_CHECKING:
    from collections.abc import Callable

FIXTURES = Path(__file__).resolve().parents[2] / "viewer" / "tests" / "fixtures"
EXPECTED = "expected.json"
HOLD = "mmmm"
LOSE = "oooo"
SET = HOLD * 6
MATCH_TIE_BREAK = 1

type Case = Callable[[Path], list[Path]]


def court_track(count: int) -> list[tuple[int, int]]:
    return track_from_meters([(index % 9 - 4.0, (index % 23) - 11.0) for index in range(count)])


def full_match(directory: Path) -> list[Path]:
    """Two sets with a tie break, GPS, laps and both tags (the full match of test_cli.py)."""
    script = (HOLD + LOSE) * 6 + "m" * 7 + HOLD * 6
    log = WatchLog().play(script)
    builder = FitBuilder().records(log.record_values(), court_track(len(script)))
    builder.lap(1100, set_score=[7, 6, 7, 0], set_steps=900, set_distance=700)
    builder.lap(1580, opened=1100, set_score=[6, 0, 0, 0], set_steps=500, set_distance=400)
    statistics = replay(log.config, log.slots()).statistics.counts
    setup = pack_setup(surface=1, kind=1)
    builder.session(1600, log_size=len(script), match_setup=setup, final_score="7-6(7-0) 6-0", statistics=statistics)
    return [builder.write(directory / "match.fit")]


def resumed_match(directory: Path) -> list[Path]:
    """One match saved as two files, given later file first (the resumed match of test_multi_file.py)."""
    log = WatchLog().play(SET + SET)
    before_close = len(SET) + 8
    track = court_track(2 * len(SET) + 1)
    first = FitBuilder().records(log.record_values()[:before_close], track[:before_close])
    first.lap(480, set_score=[6, 0, 0, 0], set_steps=400, set_distance=300)
    first.lap(650, opened=480, set_score=[2, 0, 0, 0], set_steps=100, set_distance=80)
    first.session(650, log_size=before_close, match_setup=pack_setup(), steps=500, distance=380)
    second = FitBuilder(1000).records(log.record_values()[before_close - 1 :], track[before_close:])
    second.lap(340, set_score=[6, 0, 0, 0], set_steps=300, set_distance=250)
    statistics = replay(log.config, log.slots()).statistics.counts
    second.session(350, log_size=2 * len(SET), match_setup=pack_setup(), statistics=statistics, steps=300, distance=250)
    return [second.write(directory / "second.fit"), first.write(directory / "first.fit")]


# Result and ending of each entry, in turn; a ball out takes the next side of OUT_SIDES.
DETAILED_SCRIPT = (
    (ME_WINS, ACE),
    (FAULT, 0),
    (OPPONENT_WINS, ERROR_NET),
    (FAULT, 0),
    (FAULT, 0),
    (ME_WINS, WINNER),
    (OPPONENT_WINS, ERROR_OUT),
    (ME_WINS, ERROR_OUT),
    (OPPONENT_WINS, WINNER),
)
# Every side, and a ball out of a version that did not ask where it went.
OUT_SIDES = (LONG, WIDE_LEFT, WIDE_RIGHT, OWN_SIDE, UNKNOWN_SIDE, LONG, WIDE_RIGHT)


def detailed_log() -> WatchLog:
    """A match tie break format, no advantage, the opponent serving first, with every way a point can end."""
    log = WatchLog(config(MATCH_TIE_BREAK, no_advantage=True, first_server=OPPONENT))
    outs = 0
    for index in range(150):
        result, ending = DETAILED_SCRIPT[index % len(DETAILED_SCRIPT)]
        side = OUT_SIDES[outs % len(OUT_SIDES)] if ending == ERROR_OUT else UNKNOWN_SIDE
        outs += ending == ERROR_OUT
        log.add(result, ending=ending, heart_rate=110 + index % 40, time=15 * (index + 1), out_side=side)
    return log


def detailed_match(directory: Path) -> list[Path]:
    """Undo, entries lost after the last record (log size above what was found) and a lap with no time."""
    log = detailed_log()
    before_undo = log.record_values()
    log.undo().undo().add(ME_WINS, ending=WINNER, heart_rate=150, time=2240)
    values = before_undo + log.record_values()[-1:]
    builder = FitBuilder().records(values, court_track(5))
    builder.untimed_lap(3000, set_score=[6, 4, 0, 0], set_steps=10, set_distance=8)
    builder.session(3000, log_size=len(log.entries) + 2, match_setup=pack_setup(MATCH_TIE_BREAK, no_advantage=True))
    return [builder.write(directory / "detailed.fit")]


def practice(directory: Path) -> list[Path]:
    """Two closed blocks and the empty lap that saving closed."""
    builder = FitBuilder().record(10, heart_rate=130).record(70, heart_rate=141)
    builder.lap(60, block_hits=8, block_misses=2, set_steps=40, set_distance=30)
    builder.lap(100, opened=60, block_hits=1, block_misses=2, set_steps=10, set_distance=5)
    builder.lap(130, opened=100, block_hits=0, block_misses=0, set_steps=0, set_distance=0)
    return [builder.session(130, laps=3, steps=50, distance=35).write(directory / "practice.fit")]


def empty_match(directory: Path) -> list[Path]:
    """A match saved before its first point."""
    builder = FitBuilder().record(10, heart_rate=100)
    return [builder.session(30, log_size=0, match_setup=pack_setup(2)).write(directory / "empty.fit")]


def other_app(directory: Path) -> list[Path]:
    """An activity of another app: no match setup and no block counters."""
    builder = FitBuilder().record(10, heart_rate=100).record(20, heart_rate=104)
    return [builder.session(30, total_distance=12.5).write(directory / "run.fit")]


def two_matches(directory: Path) -> list[Path]:
    """Two files of different matches, which the converter refuses to join."""
    first = FitBuilder().records(WatchLog().play(HOLD).record_values()).session(100, match_setup=pack_setup())
    second = FitBuilder(500).records(WatchLog().play(LOSE).record_values()).session(100, match_setup=pack_setup())
    return [first.write(directory / "one.fit"), second.write(directory / "other.fit")]


CASES: dict[str, Case] = {
    "full_match": full_match,
    "resumed_match": resumed_match,
    "detailed_match": detailed_match,
    "practice": practice,
    "empty_match": empty_match,
    "other_app": other_app,
    "two_matches": two_matches,
}


def csv_rows(path: Path) -> list[list[str]]:
    with path.open(newline="", encoding="utf-8") as file:
        return list(csv.reader(file))[1:]


def converted(files: list[Path]) -> dict[str, Any]:
    """What the converter wrote, read back: the JSON document and the data rows of the CSV file."""
    with tempfile.TemporaryDirectory() as out:
        try:
            written = export(files, Path(out))
        except ExportError:
            return {"refused": True}
        by_suffix = {path.suffix: path for path in written}
        return {"document": json.loads(by_suffix[".json"].read_text()), "rows": csv_rows(by_suffix[".csv"])}


def write_case(directory: Path, build: Case) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    files = build(directory)
    expected = {"files": [path.name for path in files], **converted(files)}
    (directory / EXPECTED).write_text(json.dumps(expected, indent=1) + "\n", encoding="utf-8")


def write_fixtures(root: Path) -> None:
    for name, build in CASES.items():
        write_case(root / name, build)


if __name__ == "__main__":  # pragma: no cover
    write_fixtures(Path(sys.argv[1]) if len(sys.argv) > 1 else FIXTURES)
