import Toybox.Graphics;
import Toybox.Lang;
import Toybox.System;
import Toybox.WatchUi;

// How the point ended, in detailed mode: one press on a key, or one tap on
// an area, picks the ending. A ball out then asks where it went, on a
// second step of the same kind. The texts and the places come from the
// EndingChoices.Step of EndingChoices and EndingChoices.Out.
module EndingScreen {
    const CENTERED = Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER;
    // Rows of the title and of the name of who won the point, in percent of
    // the height: around the middle between the keys, at the top above the
    // tap areas.
    const KEY_ROWS = [36, 53];
    // The rows of the two lines of the hint of a step, below the name, on a
    // watch that scores with the keys.
    const HINT_ROWS = [67, 76];
    (:keyArc)
    const TAP_ROWS = [11, 21];
    // How much of the room of an area its widest text may take, in percent,
    // so that the word keeps air on both sides.
    (:keyArc)
    const AREA_FILL = 85;
    // The room of the name, in percent of the screen.
    const NAME_ROOM = [60, 22];

    // Opens the first step for the point that waits for its ending.
    function show(controller as MatchController, layout as MatchLayout) as Void {
        var screen = screenOf(EndingChoices.firstStep(controller.pendingWinner(), controller.state().server()),
                              controller, layout);
        WatchUi.pushView(screen[0] as WatchUi.View, screen[1] as WatchUi.InputDelegate, WatchUi.SLIDE_IMMEDIATE);
    }

    // [view, delegate] of a step. A watch with neither the labels of the
    // keys nor a touch screen keeps the plain list.
    function screenOf(step as EndingChoices.Step, controller as MatchController, layout as MatchLayout) as Array {
        if (layout.hasKeyHints() || layout.hasTouchControls()) {
            return [new View(step, layout), new Delegate(controller, layout, step)];
        }
        return listOf(step, controller, layout);
    }

    function listOf(step as EndingChoices.Step, controller as MatchController, layout as MatchLayout) as Array {
        return [MatchFlow.stepMenu(step), new ListDelegate(controller, layout, step)];
    }

    // Carries out a choice made on a step. A logged point, or the point
    // dropped, closes the screen; a choice that logs nothing opens what it
    // asks for in its place.
    function choose(controller as MatchController, layout as MatchLayout, step as EndingChoices.Step,
                    choice as Number) as Void {
        var reaction = EndingChoices.settle(controller, choice);
        if (reaction == null) {
            var screen = opened(controller, layout, step, choice);
            WatchUi.switchToView(screen[0] as WatchUi.View, screen[1] as WatchUi.InputDelegate,
                                 WatchUi.SLIDE_IMMEDIATE);
        } else if (choice != EndingChoices.NOTHING) {
            MatchAlert.play(Reaction.cueOf(reaction));
            WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
        }
    }

    // MORE opens the full list of the step on its first row: the two errors
    // were on the keys. A ball out opens the step of its side, and RETURN
    // goes back to the first step.
    function opened(controller as MatchController, layout as MatchLayout, step as EndingChoices.Step,
                    choice as Number) as Array {
        if (choice == EndingChoices.MORE) {
            var list = listOf(step, controller, layout);
            (list[0] as WatchUi.Menu2).setFocus(0);
            return list;
        }
        var next = choice == Ending.ERROR_OUT ? EndingChoices.Out.step(step.winner)
            : EndingChoices.firstStep(step.winner, controller.state().server());
        return screenOf(next, controller, layout);
    }

    // The watches that draw their key labels from images have no touch
    // screen, so they carry no code for the tap areas.
    (:keyImages)
    function headerRows(layout as MatchLayout) as Array<Number> {
        return KEY_ROWS;
    }

    (:keyImages)
    function drawAreas(dc as Dc, layout as MatchLayout, choices as Array<Number>) as Void {
    }

    (:keyArc)
    function headerRows(layout as MatchLayout) as Array<Number> {
        return layout.hasTouchControls() ? TAP_ROWS : KEY_ROWS;
    }

    // One font for every area: the largest in which the widest ending fits
    // a narrow area.
    (:keyArc)
    function areaFont(dc as Dc, layout as MatchLayout, choices as Array<Number>) as Graphics.FontDefinition {
        var widest = "";
        for (var i = 0; i < choices.size(); i++) {
            var text = Strings.t(EndingChoices.labelKey(choices[i]));
            if (dc.getTextWidthInPixels(text, Graphics.FONT_XTINY) > dc.getTextWidthInPixels(widest, Graphics.FONT_XTINY)) {
                widest = text;
            }
        }
        var narrow = EndingChoices.tapRect(0, 4, [dc.getWidth(), dc.getHeight()] as Array<Number>, layout.isRound());
        var room = EndingChoices.textRoom(narrow);
        return MatchDraw.textFont(dc, widest, 0, [room[0] * AREA_FILL / 100, room[1]] as Array<Number>);
    }

    // One outlined area with the name of its ending.
    (:keyArc)
    function drawArea(dc as Dc, box as Array<Number>, font as Graphics.FontDefinition, text as String) as Void {
        dc.setPenWidth(Theme.FRAME_PEN);
        dc.setColor(Theme.COLOR_FRAME, Graphics.COLOR_TRANSPARENT);
        dc.drawRoundedRectangle(box[0], box[1], box[2], box[3], box[3] / 3);
        dc.setPenWidth(1);
        dc.setColor(Theme.COLOR_TEXT, Graphics.COLOR_TRANSPARENT);
        dc.drawText(box[0] + box[2] / 2, box[1] + box[3] / 2, font,
                    areaText(dc, text, font, EndingChoices.textRoom(box)[0]), CENTERED);
    }

    // A name too wide for the room of its area goes on two lines, broken
    // at its first space: the sides of a ball out on a narrow flat screen.
    (:keyArc)
    function areaText(dc as Dc, text as String, font as Graphics.FontDefinition, room as Number) as String {
        var space = text.find(" ");
        if (space == null || dc.getTextWidthInPixels(text, font) <= room) {
            return text;
        }
        return text.substring(0, space) + "\n" + text.substring(space + 1, text.length());
    }

    // One area per choice, like the touch controls of the match.
    (:keyArc)
    function drawAreas(dc as Dc, layout as MatchLayout, taps as Array<Number>) as Void {
        var choices = layout.hasTouchControls() ? taps : [] as Array<Number>;
        var font = areaFont(dc, layout, choices);
        var screen = [dc.getWidth(), dc.getHeight()] as Array<Number>;
        for (var i = 0; i < choices.size(); i++) {
            drawArea(dc, EndingChoices.tapRect(i, choices.size(), screen, layout.isRound()), font,
                     Strings.t(EndingChoices.labelKey(choices[i])));
        }
    }

    class View extends WatchUi.View {
        hidden var _layout as MatchLayout;
        hidden var _step as EndingChoices.Step;
        hidden var _keys as Array<Number>;

        function initialize(step as EndingChoices.Step, layout as MatchLayout) {
            View.initialize();
            _layout = layout;
            _step = step;
            _keys = EndingChoices.keyTexts(step.keys);
        }

        function onShow() as Void {
            MatchDraw.prepare(_layout, _keys);
        }

        function onHide() as Void {
            MatchDraw.release();
        }

        function onUpdate(dc as Dc) as Void {
            dc.setColor(Theme.COLOR_TEXT, Theme.COLOR_BG);
            dc.clear();
            drawHeader(dc, EndingScreen.headerRows(_layout));
            for (var slot = 0; slot < KeySlot.COUNT; slot++) {
                MatchDraw.drawKeyLabel(dc, _layout, slot, _keys);
            }
            EndingScreen.drawAreas(dc, _layout, _step.taps);
            drawHint(dc);
        }

        // The quiet title and, in the color of the player, the name the
        // step is about.
        hidden function drawHeader(dc as Dc, rows as Array<Number>) as Void {
            var name = Strings.t(_step.named == Player.ME ? Str.PlayerMe : Str.PlayerOpponent);
            var room = [dc.getWidth() * NAME_ROOM[0] / 100, dc.getHeight() * NAME_ROOM[1] / 100] as Array<Number>;
            dc.setColor(Theme.COLOR_TEXT_DIM, Graphics.COLOR_TRANSPARENT);
            dc.drawText(_layout.centerX(), dc.getHeight() * rows[0] / 100, Graphics.FONT_XTINY,
                        Strings.t(_step.title), CENTERED);
            dc.setColor(MatchDraw.TONE_COLORS[_step.named] as Number, Graphics.COLOR_TRANSPARENT);
            dc.drawText(_layout.centerX(), dc.getHeight() * rows[1] / 100, MatchDraw.textFont(dc, name, 0, room),
                        name, CENTERED);
        }

        // What a hold of UP picks, where the keys are the only way to choose.
        hidden function drawHint(dc as Dc) as Void {
            var hint = _step.hint;
            if (hint == null || !_layout.hasKeyHints() || _layout.hasTouchControls()) {
                return;
            }
            dc.setColor(Theme.COLOR_TEXT_DIM, Graphics.COLOR_TRANSPARENT);
            for (var i = 0; i < hint.size(); i++) {
                dc.drawText(_layout.centerX(), dc.getHeight() * HINT_ROWS[i] / 100, Graphics.FONT_XTINY,
                            Strings.t(hint[i]), CENTERED);
            }
        }
    }

    // A key picks its choice on a watch that shows the labels of the keys,
    // and a hold of UP the choice of the hold; a tap picks the choice of its
    // area. BACK, as a key or as a gesture, leaves the step: back to the
    // match without a point from the first one, back to the first one from
    // the second.
    class Delegate extends WatchUi.BehaviorDelegate {
        hidden var _controller as MatchController;
        hidden var _layout as MatchLayout;
        hidden var _step as EndingChoices.Step;

        function initialize(controller as MatchController, layout as MatchLayout, step as EndingChoices.Step) {
            BehaviorDelegate.initialize();
            _controller = controller;
            _layout = layout;
            _step = step;
        }

        hidden function choose(choice as Number) as Boolean {
            EndingScreen.choose(_controller, _layout, _step, choice);
            return true;
        }

        function onKey(event as WatchUi.KeyEvent) as Boolean {
            var action = MatchInput.actionForKey(event.getKey());
            return choose(EndingChoices.keyChoice(action, _layout.hasKeyHints(), _step.keys));
        }

        function onMenu() as Boolean {
            return choose(_step.hold);
        }

        (:keyArc)
        function onTap(event as WatchUi.ClickEvent) as Boolean {
            var at = event.getCoordinates();
            var settings = System.getDeviceSettings();
            return choose(_layout.hasTouchControls()
                ? EndingChoices.tapChoice(at, [settings.screenWidth, settings.screenHeight] as Array<Number>,
                                          _layout.isRound(), _step.taps)
                : EndingChoices.NOTHING);
        }

        function onBack() as Boolean {
            return choose(_step.keys[KeySlot.BACK]);
        }
    }

    // The plain list of a step: behind the more key, and on a watch without
    // labels or touch.
    class ListDelegate extends WatchUi.Menu2InputDelegate {
        hidden var _controller as MatchController;
        hidden var _layout as MatchLayout;
        hidden var _step as EndingChoices.Step;

        function initialize(controller as MatchController, layout as MatchLayout, step as EndingChoices.Step) {
            Menu2InputDelegate.initialize();
            _controller = controller;
            _layout = layout;
            _step = step;
        }

        function onSelect(item as WatchUi.MenuItem) as Void {
            EndingScreen.choose(_controller, _layout, _step, item.getId() as Number);
        }

        function onBack() as Void {
            EndingScreen.choose(_controller, _layout, _step, _step.keys[KeySlot.BACK]);
        }
    }
}
