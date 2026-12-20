"""Where the balls out went: the side of each one, counted for the player who hit it."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from tennis_export.layout import ENDING_ERROR_OUT, OUT_SIDE_NAMES
from tennis_export.rules import PLAYER_NAMES, PLAYERS, opponent_of

if TYPE_CHECKING:
    from collections.abc import Iterable

    from tennis_export.replay import Row

UNKNOWN = OUT_SIDE_NAMES[0]
# The order of the counts in match.json: the sides first, then the balls out without one.
COUNT_ORDER = (*OUT_SIDE_NAMES[1:], UNKNOWN)


def is_ball_out(row: Row) -> bool:
    return row.is_point and not row.entry.is_fault and row.entry.ending == ENDING_ERROR_OUT


def out_side_name(row: Row) -> str | None:
    """The side of a ball out, unknown for a code this version does not know; None for any other entry."""
    if not is_ball_out(row):
        return None
    side = row.slot.out_side
    return OUT_SIDE_NAMES[side] if side < len(OUT_SIDE_NAMES) else UNKNOWN


def out_sides_document(rows: Iterable[Row]) -> dict[str, Any]:
    """For each player, how many of the balls out that player hit went to each side."""
    counts = {PLAYER_NAMES[player]: dict.fromkeys(COUNT_ORDER, 0) for player in PLAYERS}
    for row in rows:
        side = out_side_name(row)
        if side is not None:
            counts[PLAYER_NAMES[opponent_of(row.situation.winner)]][side] += 1
    return counts
