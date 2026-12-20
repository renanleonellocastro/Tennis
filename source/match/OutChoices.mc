import Toybox.Lang;

module EndingChoices {
    // The second step of the ending screen, after the ball out: where it
    // went, seen by the player who hit it. The keys put the side of the
    // court on the side of the watch: WIDE RIGHT on START at the right, WIDE
    // LEFT on DOWN at the left, and the most common one, LONG, on UP, the key
    // that picked OUT. The rare ball that stays on the side of its player
    // takes a hold of UP. A touch screen has an area for each, and BACK
    // returns to the first step.
    module Out {
        const KEYS = [Ending.OUT_LONG, Ending.OUT_WIDE_RIGHT, Ending.OUT_WIDE_LEFT, RETURN];
        // Left and right on the left and right of the screen.
        const TAPS = [Ending.OUT_WIDE_LEFT, Ending.OUT_WIDE_RIGHT, Ending.OUT_LONG, Ending.OUT_OWN_SIDE];
        const LIST = [Ending.OUT_LONG, Ending.OUT_WIDE_LEFT, Ending.OUT_WIDE_RIGHT, Ending.OUT_OWN_SIDE];

        // The header names the player who hit the ball: the sides are the
        // ones of that player.
        function step(winner as Number) as Step {
            var sides = new Step(winner, [KEYS, TAPS, LIST] as Array< Array<Number> >);
            sides.hold = Ending.OUT_OWN_SIDE;
            sides.title = Str.EndingErrorOut;
            sides.named = Player.opponentOf(winner);
            sides.hint = [Str.OutHold, Str.OutOwnSide] as Array<Number>;
            return sides;
        }
    }
}
