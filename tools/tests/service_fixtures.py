"""Writes the synthetic activity files of the stats service tests (service/tests/fixtures).

Every match is played point by point from a seeded random generator, so the files are always the same bytes and
no real match of anybody is committed. Each match comes some days after the one before, with heart rate, court
positions and every way a point can end, so the history, the trends and the comparison have something to show.
`make service-fixtures` writes them again; test_service_fixtures.py fails when the committed copies are stale.
"""

from __future__ import annotations

import random
import sys
import zipfile
from dataclasses import dataclass
from pathlib import Path

from fit_builder import FitBuilder, track_from_meters
from match_script import ACE, ERROR_NET, ERROR_OUT, FAULT, LONG, ME_WINS, OPPONENT_WINS, WINNER, WatchLog, pack_setup
from tennis_export import layout
from tennis_export.match_state import MatchState
from tennis_export.rules import ME

FIXTURES = Path(__file__).resolve().parents[2] / "service" / "tests" / "fixtures"
DAY_SECONDS = 86_400
ENTRY_SECONDS = 25
FIRST_FAULT_CHANCE = 0.3
SECOND_FAULT_CHANCE = 0.08
ZIP_TIME = (2026, 11, 17, 10, 0, 0)
SERVE_ENDINGS = (WINNER, ACE, ERROR_NET, ERROR_OUT)
RALLY_ENDINGS = (WINNER, ERROR_NET, ERROR_OUT)


@dataclass(frozen=True)
class MatchPlan:
    """One synthetic match: its file name, the day it was played and how often the watch owner wins a point."""

    name: str
    day: int
    win_chance: float
    seed: int
    surface: int = 1


PLANS = (
    MatchPlan("match_1.fit", 0, 0.42, 11),
    MatchPlan("match_2.fit", 6, 0.55, 22, surface=2),
    MatchPlan("match_3.fit", 13, 0.52, 33),
    MatchPlan("match_4.fit", 21, 0.6, 44, surface=2),
)


def ending_of(result: int, state: MatchState, generator: random.Random) -> int:
    """An ace only ever wins a point for the server."""
    is_server_point = (result == ME_WINS) == (state.server == ME)
    return generator.choice(SERVE_ENDINGS if is_server_point else RALLY_ENDINGS)


def next_result(state: MatchState, plan: MatchPlan, generator: random.Random) -> int:
    fault_chance = SECOND_FAULT_CHANCE if state.is_second_serve else FIRST_FAULT_CHANCE
    if generator.random() < fault_chance:
        return FAULT
    return ME_WINS if generator.random() < plan.win_chance else OPPONENT_WINS


def add_entry(log: WatchLog, state: MatchState, plan: MatchPlan, generator: random.Random) -> None:
    result = next_result(state, plan, generator)
    ending = 0 if result == FAULT else ending_of(result, state, generator)
    side = LONG if ending == ERROR_OUT else 0
    heart_rate = 120 + generator.randrange(60)
    log.add(result, ending=ending, heart_rate=heart_rate, time=ENTRY_SECONDS * (len(log.entries) + 1), out_side=side)
    state.apply(layout.decode_entry(log.entries[-1]))


def played_log(plan: MatchPlan) -> WatchLog:
    """Points until the match is over, best of three sets with advantage."""
    generator = random.Random(plan.seed)
    log = WatchLog()
    state = MatchState(log.config)
    while not state.is_finished:
        add_entry(log, state, plan, generator)
    return log


def court_track(count: int, seed: int) -> list[tuple[int, int]]:
    generator = random.Random(seed)
    return track_from_meters([(generator.uniform(-5, 5), generator.uniform(-14, 14)) for _ in range(count)])


def match_file(directory: Path, plan: MatchPlan) -> Path:
    log = played_log(plan)
    count = len(log.entries)
    builder = FitBuilder(plan.day * DAY_SECONDS).records(log.record_values(), court_track(count, plan.seed))
    setup = pack_setup(surface=plan.surface, kind=1)
    builder.session(20 * (count + 1), log_size=count, match_setup=setup, steps=40 * count, distance=30 * count)
    return builder.write(directory / plan.name)


def practice_file(directory: Path) -> Path:
    builder = FitBuilder(3 * DAY_SECONDS).record(10, heart_rate=125).record(70, heart_rate=139)
    builder.lap(60, block_hits=18, block_misses=4, set_steps=60, set_distance=40)
    builder.lap(120, opened=60, block_hits=12, block_misses=7, set_steps=50, set_distance=35)
    return builder.session(120, laps=2, steps=110, distance=75).write(directory / "practice.fit")


def zipped(directory: Path, fit: Path) -> Path:
    """The file as Garmin Connect "Export original" gives it, with a fixed date so the bytes never change."""
    archive = directory / f"{fit.stem}.zip"
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as writer:
        writer.writestr(zipfile.ZipInfo(fit.name, date_time=ZIP_TIME), fit.read_bytes(), zipfile.ZIP_DEFLATED)
    return archive


def write_fixtures(root: Path) -> list[Path]:
    root.mkdir(parents=True, exist_ok=True)
    matches = [match_file(root, plan) for plan in PLANS]
    return [*matches, practice_file(root), zipped(root, matches[-1])]


if __name__ == "__main__":  # pragma: no cover
    write_fixtures(Path(sys.argv[1]) if len(sys.argv) > 1 else FIXTURES)
