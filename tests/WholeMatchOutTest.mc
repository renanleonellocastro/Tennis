import Toybox.Lang;
import Toybox.Test;

// Where the balls out went: whole matches played through the controller,
// entry by entry, with a side for every ball out. They are the detailed
// matches of WholeMatchOneSetTest and WholeMatchBestOf3Test with each X and
// x replaced in turn by the four sides, so the scores, statistics, laps
// and clock are theirs: the side changes none of them.
// Script letters: as in WholeMatchOneSetTest, and L J K S a ball out long,
// wide left, wide right and on its own side that gives me the point, l j k
// s the same for the opponent.
module WholeMatchTests {
    // One set lost 5-7 with every side, games given and undone by the fix of
    // the score. Of my balls out the stored log keeps 3 long, 2 wide left, 3
    // wide right and 3 on my side, the 11 of the statistics; of the
    // opponent's 5, 3, 4 and 3, the 15.
    (:test)
    function testOneSetNoAdEveryOutSide(logger as Test.Logger) as Boolean {
        var play = new Play(MatchFormat.ONE_SET, true, true, Player.OPPONENT);
        play.play("nlLnFNWw jFAFFNFWW nkas J+GKFWAN aljFSFFk + nsWLWaa JljKSFFFW aFLaFFwWwGGJksKSFFFWaFLaFFwWw");
        play.play("FLFJFFFFKS FlaLFaFw JWwnnKFF");
        play.at("0-1 0-0 0-0", "5-7", "", 89);
        Test.assertEqual(play.outSides(), OUT_SIDES_ONE_SET);
        play.ended(Player.OPPONENT, 2080, "");
        play.save(1, 1, "5-7",
                  "34,36,23,28,17,21,6,3,5,2,6,6,5,6,4,3,0,1,35,35,4,4,9,5,2,8,6,3,11,15");
        return true;
    }

    // Three sets won, with the app closed and opened again in the second
    // set: the sides survive the stored log and the resume. The counts add
    // up to the 45 balls out of the opponent and my 30.
    (:test)
    function testBestOf3NoAdEveryOutSideAcrossAResume(logger as Test.Logger) as Boolean {
        var play = new Play(MatchFormat.BEST_OF_3, true, true, Player.OPPONENT);
        play.play("FLaFnFFJFlW jFFNFKWFFFw NSFkFLFJ WFslFwFNFKFn FWSLFF JFjFwWnFNn WFkNFWnK AFsFnwSl FNnLJFjK");
        play.play("FFwLNlFJn FFFFjkNFsW wlKFjFSFNw wFALFJKknFaslFw");
        play.at("0-1 0-0 0-0", "6-7(4-7)", "", 126);
        play.play("FLlFJFWN FWjKFSL FwFJwFNFFFKFS wFGwFaLaWFa N");
        play.reopenApp();
        play.at("0-1 3-1 15-0", "6-7(4-7) 3-1", "", 163);
        play.play("nFLAFFJGNnFKAFFS LJWK F-GFAWFAFS");
        play.at("1-1 0-0 0-0", "6-7(4-7) 6-1", "", 181);
        play.play("lFFjkNLN F+ JnWsKaFF lSLNwJ jFFFFWknW FsKlFSFFFAN");
        play.at("2-1 0-0 0-0", "6-7(4-7) 6-1 6-0", "", 228);
        Test.assertEqual(play.outSides(), OUT_SIDES_BEST_OF_3);
        play.ended(Player.ME, 4700, "6,1,0,0");
        play.save(3, 0, "6-7(4-7) 6-1 6-0",
                  "86,76,46,50,25,19,22,9,6,8,13,12,7,1,18,17,11,6,95,67,9,6,16,13,6,6,12,16,30,45");
        return true;
    }

    // How many balls out of each side gave me the point, long to own side,
    // then how many gave it to the opponent.
    const OUT_SIDES_ONE_SET = "5,3,4,3,3,2,3,3";
    const OUT_SIDES_BEST_OF_3 = "12,11,12,10,10,8,6,6";
}
