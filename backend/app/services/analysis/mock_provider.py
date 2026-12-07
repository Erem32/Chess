"""MOCK(guided:analysis): fixture-based stub analysis.

Values here are sample data for the guided-experience screens. They are not
engine output and must not be presented as such. One fixed sample game has an
authored analysis; every other game receives a deterministic generic result
with no flagged moves.
"""

from app.schemas.analysis import Accuracy, MoveAnalysis, MoveExplanation
from app.services.analysis.provider import AnalysisMove, AnalysisResult

SAMPLE_GAME = (
    "e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6", "f3g5", "d7d5",
    "e4d5", "f6d5", "g5f7", "e8f7", "d1f3", "f7e6",
)

# ply: (class, eval before, eval after)
_SAMPLE_CLASSES = {
    1: ("best", 0.2, 0.3), 2: ("best", 0.3, 0.3), 3: ("best", 0.3, 0.3), 4: ("best", 0.3, 0.3),
    5: ("good", 0.3, 0.3), 6: ("good", 0.3, 0.4), 7: ("good", 0.4, 0.3), 8: ("best", 0.3, 0.3),
    9: ("best", 0.3, 0.3), 10: ("mistake", 0.3, 1.9), 11: ("best", 1.9, 1.9), 12: ("good", 1.9, 2.0),
    13: ("best", 2.0, 2.0), 14: ("good", 2.0, 2.1),
}

_SAMPLE_MISTAKE = {
    "best_move": "Na5",
    "best_move_uci": "c6a5",
    "best_line": "5… Na5 6. Bb5+ c6 7. dxc6 bxc6 8. Be2 h6",
    "theme": "fork",
    "threat_uci": "g5f7",
    "explanation": MoveExplanation(
        title="5… Nxd5 allows a fork",
        what="You took the pawn with your knight, so White can play Nxf7, attacking your queen and rook at once.",
        why="White gives up a knight, drags your king into the open and then attacks the knight on d5.",
        better="It attacks the bishop and keeps f7 safe.",
        key_title="5… Nxd5 left f7 undefended",
        key_text="White's knight can jump to f7 and attack your queen and rook together.",
        history_text="your knight left f7 unprotected on move 5",
    ),
}


def _seed(moves: list[AnalysisMove]) -> int:
    return sum((index + 1) * ord(char) for index, char in enumerate("".join(move.uci for move in moves)))


class MockAnalysisProvider:
    mode = "mock"

    def analyze(self, moves: list[AnalysisMove]) -> AnalysisResult:
        if tuple(move.uci for move in moves) == SAMPLE_GAME:
            return self._sample(moves)
        return self._generic(moves)

    def _sample(self, moves: list[AnalysisMove]) -> AnalysisResult:
        analysed = []
        for move in moves:
            cls, before, after = _SAMPLE_CLASSES[move.ply]
            extra = _SAMPLE_MISTAKE if move.ply == 10 else {}
            analysed.append(MoveAnalysis(ply=move.ply, san=move.san, uci=move.uci, cls=cls, eval_before=before, eval_after=after, **extra))
        return AnalysisResult(accuracy=Accuracy(white=88, black=71), moves=analysed)

    def _generic(self, moves: list[AnalysisMove]) -> AnalysisResult:
        seed = _seed(moves)
        analysed = []
        for move in moves:
            evaluation = round(0.2 + ((seed + move.ply) % 5 - 2) / 10, 1)
            cls = "best" if (seed + move.ply) % 3 == 0 else "good"
            analysed.append(MoveAnalysis(ply=move.ply, san=move.san, uci=move.uci, cls=cls, eval_before=evaluation, eval_after=evaluation))
        return AnalysisResult(accuracy=Accuracy(white=72 + seed % 19, black=72 + (seed // 19) % 19), moves=analysed)
