"""The committed activity files of the stats service tests must be what service_fixtures.py writes today."""

from __future__ import annotations

from typing import TYPE_CHECKING

from service_fixtures import FIXTURES, PLANS, write_fixtures

if TYPE_CHECKING:
    from pathlib import Path


def files_of(root: Path) -> dict[str, bytes]:
    return {path.name: path.read_bytes() for path in sorted(root.iterdir()) if path.is_file()}


def test_every_match_the_practice_and_the_zip_are_written(tmp_path: Path) -> None:
    written = write_fixtures(tmp_path)

    assert len(written) == len(PLANS) + 2
    assert all(path.stat().st_size > 0 for path in written)


def test_the_committed_fixtures_are_up_to_date(tmp_path: Path) -> None:
    write_fixtures(tmp_path)

    assert files_of(FIXTURES) == files_of(tmp_path), "run `make service-fixtures` and commit the result"
