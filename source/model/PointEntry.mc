import Toybox.Lang;

// How a point ended, logged in detailed mode only.
module Ending {
    const NONE = 0;
    const WINNER = 1;
    const ACE = 2;
    const ERROR_NET = 3;
    const ERROR_OUT = 4;
    // An error out with where the ball went: ERROR_OUT plus the Side
    // times OUT_SIDE_STEP. PointEntry keeps the side in bits of its own, so
    // every reader of the ending still sees ERROR_OUT.
    const OUT_SIDE_STEP = 8;
    const OUT_LONG = 12;
    const OUT_WIDE_LEFT = 20;
    const OUT_WIDE_RIGHT = 28;
    const OUT_OWN_SIDE = 36;

    // Where a ball out went, seen by the player who hit it. UNKNOWN is every
    // other entry, and an out logged before the app asked for the side.
    module Side {
        const UNKNOWN = 0;
        const LONG = 1;
        const WIDE_LEFT = 2;
        const WIDE_RIGHT = 3;
        const OWN_SIDE = 4;
    }
}

// One point log entry packed into a single Number, so the whole log is a
// plain array of numbers that fits in storage and in little memory.
//
//   bits  0..1   result: 0 serve fault, 1 point for Player.ME, 2 point for
//                Player.OPPONENT
//   bits  2..4   ending (see Ending)
//   bits  5..12  heart rate in beats per minute, 0 when there is none
//   bits 13..27  seconds on the match clock, capped at about 9 hours of play
//   bits 28..30  where a ball out went (see Ending.Side)
//
// Bits 28 to 30 were part of the clock before the side was added; no match
// clock reaches them, so a log stored by an older version reads the same.
module PointEntry {
    const RESULT_FAULT = 0;
    const RESULT_MASK = 0x3;
    const ENDING_SHIFT = 2;
    const ENDING_MASK = 0x7;
    const HEART_RATE_SHIFT = 5;
    const HEART_RATE_MASK = 0xFF;
    const TIME_SHIFT = 13;
    const TIME_MASK = 0x7FFF;
    const OUT_SIDE_SHIFT = 28;
    const OUT_SIDE_MASK = 0x7;

    function fault(time as Number, heartRate as Number?) as Number {
        return pack(RESULT_FAULT, Ending.NONE, time, heartRate);
    }

    function point(winner as Number, ending as Number, time as Number, heartRate as Number?) as Number {
        return pack(winner + 1, ending, time, heartRate);
    }

    // The ending may carry the side of a ball out (Ending.OUT_LONG and the
    // others): its low bits are the ending and the rest the side.
    function pack(result as Number, ending as Number, time as Number, heartRate as Number?) as Number {
        var beats = heartRate == null ? 0 : heartRate;
        return result | ((ending % Ending.OUT_SIDE_STEP) << ENDING_SHIFT)
            | ((ending / Ending.OUT_SIDE_STEP) << OUT_SIDE_SHIFT)
            | (clamp(beats, HEART_RATE_MASK) << HEART_RATE_SHIFT)
            | (clamp(time, TIME_MASK) << TIME_SHIFT);
    }

    function clamp(value as Number, max as Number) as Number {
        if (value < 0) {
            return 0;
        }
        return value > max ? max : value;
    }

    function isFault(entry as Number) as Boolean {
        return (entry & RESULT_MASK) == RESULT_FAULT;
    }

    // Only meaningful for an entry that is not a fault.
    function winner(entry as Number) as Number {
        return (entry & RESULT_MASK) - 1;
    }

    function ending(entry as Number) as Number {
        return (entry >> ENDING_SHIFT) & ENDING_MASK;
    }

    function outSide(entry as Number) as Number {
        return (entry >> OUT_SIDE_SHIFT) & OUT_SIDE_MASK;
    }

    function time(entry as Number) as Number {
        return (entry >> TIME_SHIFT) & TIME_MASK;
    }

    function heartRate(entry as Number) as Number? {
        var beats = (entry >> HEART_RATE_SHIFT) & HEART_RATE_MASK;
        return beats == 0 ? null : beats;
    }
}
