import Toybox.Lang;

// The ending screen of detailed mode, shown after the point winner is
// known: what a step offers, and the first step, how the point ended. The
// second step, where a ball out went, is in OutChoices.mc.
module EndingChoices {
    // What one step of the ending screen offers. keys holds the choice of UP,
    // START, DOWN and BACK, in the order of KeySlot; taps the choices of the
    // tap areas; list the rows of the plain list, which opens on the row focus;
    // hold the choice of a hold of UP. The header shows the title and, in the
    // color of the player, the name of named. hint holds the keys of the
    // quiet lines below it on a watch that scores with the keys, or is null.
    class Step {
        var winner as Number;
        var keys as Array<Number>;
        var taps as Array<Number>;
        var list as Array<Number>;
        var focus as Number = 0;
        var hold as Number = EndingChoices.NOTHING;
        var title as Number = Str.EndingTitle;
        var named as Number;
        var hint as Array<Number>? = null;

        // choices holds keys, taps and list.
        function initialize(pointWinner as Number, choices as Array< Array<Number> >) {
            winner = pointWinner;
            named = pointWinner;
            keys = choices[0];
            taps = choices[1];
            list = choices[2];
        }
    }

    // In list order. An ace is offered only when the point winner served.
    function endings(winner as Number, server as Number) as Array<Number> {
        if (winner == server) {
            return [Ending.WINNER, Ending.ACE, Ending.ERROR_NET, Ending.ERROR_OUT] as Array<Number>;
        }
        return [Ending.WINNER, Ending.ERROR_NET, Ending.ERROR_OUT] as Array<Number>;
    }

    // The row that starts selected. Most club points end with a ball that
    // lands out, and that row is always the last one.
    function preselected(endings as Array<Number>) as Number {
        return endings.size() - 1;
    }

    function firstStep(winner as Number, server as Number) as Step {
        var endingList = endings(winner, server);
        var step = new Step(winner, [keyChoices(winner, server), tapChoices(winner, server), endingList]);
        step.focus = preselected(endingList);
        return step;
    }

    const ENDING_KEYS = ["", Str.EndingWinner, Str.EndingAce, Str.EndingErrorNet, Str.EndingErrorOut];
    // Indexed by Ending.Side.
    const OUT_KEYS = ["", Str.OutLong, Str.OutWideLeft, Str.OutWideRight, Str.OutOwnSide];

    // The text of an ending, or of where a ball out went.
    function labelKey(ending as Number) as Number {
        if (ending >= Ending.OUT_SIDE_STEP) {
            return OUT_KEYS[ending / Ending.OUT_SIDE_STEP] as Number;
        }
        return ENDING_KEYS[ending] as Number;
    }

    // The player who hit the last ball: the point winner for a winner or an
    // ace, the other player for an error.
    function author(ending as Number, winner as Number) as Number {
        var plain = ending % Ending.OUT_SIDE_STEP;
        var isError = plain == Ending.ERROR_NET || plain == Ending.ERROR_OUT;
        return isError ? Player.opponentOf(winner) : winner;
    }

    function authorKey(ending as Number, winner as Number) as Number {
        return author(ending, winner) == Player.ME ? Str.PlayerMe : Str.PlayerOpponent;
    }

    // What a key or a tap may ask for besides an ending: the full list,
    // back to the match without a point, nothing at all, or back from the
    // second step to the first.
    const MORE = -1;
    const CANCEL = -2;
    const NOTHING = -3;
    const RETURN = -4;
    // The choices that open another step or list instead of logging.
    const OPENERS = [MORE, Ending.ERROR_OUT, RETURN];
    // The slot of the key of each MatchAction, or -1.
    const ACTION_SLOTS = [-1, KeySlot.UP, KeySlot.DOWN, KeySlot.START, KeySlot.BACK, -1];
    // The tap areas, in percent of the screen: the left edges of the two
    // columns, the tops of the two rows, then the width and the height.
    // Everything about taps is left out of the builds for the watches that
    // draw their key labels from images: none of them has a touch screen.
    // The columns, the rows and the size of the tap areas, in percent of the
    // screen. A round screen keeps their corners inside the circle; a flat
    // one has its corners to fill.
    (:keyArc)
    const TAP_FRAME = [[10, 52], [31, 55], [38, 20]];
    (:keyArc)
    const FLAT_TAP_FRAME = [[6, 52], [31, 62], [42, 27]];

    // What UP, START, DOWN and BACK pick, in the order of KeySlot. The two
    // common endings are on the keys of the two players. START takes the
    // winner; when an ace is possible too, it opens the full list instead.
    function keyChoices(winner as Number, server as Number) as Array<Number> {
        return [Ending.ERROR_OUT, winner == server ? MORE : Ending.WINNER, Ending.ERROR_NET, CANCEL] as Array<Number>;
    }

    // The texts of the keys that differ from the label of their choice: the
    // sides of a ball out take short forms to fit next to their keys.
    const KEY_TEXTS = {
        MORE => Str.KeyMore, CANCEL => Str.KeyBack, RETURN => Str.KeyBack,
        Ending.OUT_WIDE_LEFT => Str.OutKeyLeft, Ending.OUT_WIDE_RIGHT => Str.OutKeyRight
    };

    function choiceKey(choice as Number) as Number {
        var key = KEY_TEXTS.get(choice);
        return key == null ? labelKey(choice) : key as Number;
    }

    // The texts next to the keys, in the order of KeySlot.
    function keyTexts(choices as Array<Number>) as Array<Number> {
        var keys = [] as Array<Number>;
        for (var slot = 0; slot < choices.size(); slot++) {
            keys.add(choiceKey(choices[slot]));
        }
        return keys;
    }

    // What the key of a match action picks. The key that leaves works on
    // every watch; the others only where their labels are on screen.
    function keyChoice(action as Number, hasKeyLabels as Boolean, choices as Array<Number>) as Number {
        var slot = ACTION_SLOTS[action] as Number;
        if (slot < 0 || (slot != KeySlot.BACK && !hasKeyLabels)) {
            return NOTHING;
        }
        return choices[slot];
    }

    // The endings of the tap areas, most common first: a touch screen has
    // room for every one of them, so it needs no full list.
    function tapChoices(winner as Number, server as Number) as Array<Number> {
        var choices = [Ending.ERROR_OUT, Ending.ERROR_NET, Ending.WINNER] as Array<Number>;
        if (winner == server) {
            choices.add(Ending.ACE);
        }
        return choices;
    }

    // [x, y, width, height] of a tap area on a screen of [width, height]:
    // two columns and two rows. The third of three areas takes the whole
    // lower row.
    (:keyArc)
    function tapRect(index as Number, count as Number, screen as Array<Number>, isRound as Boolean) as Array<Number> {
        var frame = isRound ? TAP_FRAME : FLAT_TAP_FRAME;
        var isWide = count % 2 == 1 && index == count - 1;
        var x = screen[0] * frame[0][index % 2] / 100;
        var right = frame[0][isWide ? 1 : index % 2] + frame[2][0];
        return [x, screen[1] * frame[1][index / 2] / 100, screen[0] * right / 100 - x, screen[1] * frame[2][1] / 100]
            as Array<Number>;
    }

    // The room of the text of a tap area: a line in the middle only grazes
    // the round corners.
    (:keyArc)
    function textRoom(box as Array<Number>) as Array<Number> {
        return [box[2] - box[3] / 6, box[3]] as Array<Number>;
    }

    // The ending of the area under a tap at [x, y] on a screen of [width,
    // height], or NOTHING between the areas.
    (:keyArc)
    function tapChoice(at as Array<Number>, screen as Array<Number>, isRound as Boolean,
                       choices as Array<Number>) as Number {
        for (var i = 0; i < choices.size(); i++) {
            var box = tapRect(i, choices.size(), screen, isRound);
            if (at[0] >= box[0] && at[0] < box[0] + box[2] && at[1] >= box[1] && at[1] < box[1] + box[3]) {
                return choices[i];
            }
        }
        return NOTHING;
    }

    // Carries out the choice of a key, a tap or a row: the reaction of the
    // match, or null when another step or the full list must open.
    function settle(controller as MatchController, choice as Number) as Number? {
        if (OPENERS.indexOf(choice) >= 0) {
            return null;
        }
        if (choice == CANCEL) {
            controller.cancelEnding();
        }
        return choice < 0 ? Reaction.NONE : controller.chooseEnding(choice);
    }
}
