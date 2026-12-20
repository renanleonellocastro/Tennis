"""The committed parity fixtures of the web viewer must be what viewer_fixtures.py writes today."""

from __future__ import annotations

from typing import TYPE_CHECKING

from viewer_fixtures import CASES, EXPECTED, FIXTURES, write_fixtures

if TYPE_CHECKING:
    from pathlib import Path


def files_of(root: Path) -> dict[str, bytes]:
    return {str(path.relative_to(root)): path.read_bytes() for path in sorted(root.rglob("*")) if path.is_file()}


def test_every_case_writes_its_files_and_what_the_converter_made_of_them(tmp_path: Path) -> None:
    write_fixtures(tmp_path)

    assert sorted(path.name for path in tmp_path.iterdir()) == sorted(CASES)
    assert all((tmp_path / name / EXPECTED).is_file() for name in CASES)


def test_the_committed_fixtures_are_up_to_date(tmp_path: Path) -> None:
    write_fixtures(tmp_path)

    assert files_of(FIXTURES) == files_of(tmp_path), "run `make viewer-fixtures` and commit the result"
