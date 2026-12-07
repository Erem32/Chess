"""Game review workflows on top of the selected analysis provider.

Analysis is read-only: it never changes games, moves or results. Practice
attempts ("Try it yourself") are checked here against the provider's better
move without touching the game.
"""

import chess
from sqlalchemy.orm import Session

from app.models import Game, Move, User
from app.repositories import game_repository
from app.schemas.analysis import AnalysisSummary, GameAnalysis, KeyMoment, MoveAnalysis
from app.schemas.practice import PracticeAttemptResponse, PuzzleHintResponse, PuzzleSolutionResponse
from app.services.analysis import AnalysisMove, get_analysis_provider
from app.services.game_service import GameService

STARTING_FEN = chess.STARTING_FEN
FLAGGED = {"slip", "mistake", "blunder"}
UNREVIEWABLE_STATUSES = {"active", "waiting", "aborted"}


class GameNotReviewableError(Exception):
    pass


class PracticePositionNotFoundError(Exception):
    pass


def is_reviewable(game: Game, move_count: int) -> bool:
    return game.status not in UNREVIEWABLE_STATUSES and move_count > 0


def _player_color(game: Game, user: User) -> str:
    player = next((item for item in game.players if item.user_id == user.id), None)
    return player.color if player is not None else "white"


def move_label(ply: int, san: str) -> str:
    number = (ply + 1) // 2
    return f"{number}. {san}" if ply % 2 == 1 else f"{number}… {san}"


def _analysis_moves(moves: list[Move]) -> list[AnalysisMove]:
    return [AnalysisMove(ply=index + 1, uci=move.move_uci, san=move.move_san or move.move_uci) for index, move in enumerate(moves)]


def _summary(mode: str, color: str, accuracy: int, moves: list[MoveAnalysis]) -> AnalysisSummary:
    parity = 1 if color == "white" else 0
    own = [move for move in moves if move.ply % 2 == parity]
    mistakes = [move for move in own if move.cls in {"mistake", "blunder"}]
    sign = 1 if color == "white" else -1

    def cost(move: MoveAnalysis) -> float:
        return sign * (move.eval_before - move.eval_after)

    key = max(mistakes, key=cost, default=None)
    key_moment = None
    if key is not None:
        label = move_label(key.ply, key.san)
        explanation = key.explanation
        key_moment = KeyMoment(
            ply=key.ply,
            label=label,
            title=explanation.key_title if explanation and explanation.key_title else f"{label} was the turning point",
            text=explanation.key_text if explanation and explanation.key_text else (explanation.what if explanation else ""),
            history_text=explanation.history_text if explanation and explanation.history_text else f"{label} changed the game",
            theme=key.theme,
            threat_uci=key.threat_uci,
        )
    themes = list(dict.fromkeys(move.theme for move in mistakes if move.theme))
    return AnalysisSummary(
        mode=mode,
        player_color=color,
        accuracy=accuracy,
        mistakes=len(mistakes),
        slips=sum(1 for move in own if move.cls == "slip"),
        best_moves=sum(1 for move in own if move.cls == "best"),
        move_count=(len(moves) + 1) // 2,
        themes=themes,
        key_moment=key_moment,
    )


class AnalysisService:
    def __init__(self, game_service: GameService | None = None) -> None:
        self.game_service = game_service or GameService()

    def _analyse(self, game: Game, moves: list[Move], user: User) -> GameAnalysis:
        provider = get_analysis_provider()
        result = provider.analyze(_analysis_moves(moves))
        color = _player_color(game, user)
        accuracy = result.accuracy.white if color == "white" else result.accuracy.black
        return GameAnalysis(
            game_id=game.id,
            mode=provider.mode,
            accuracy=result.accuracy,
            moves=result.moves,
            summary=_summary(provider.mode, color, accuracy, result.moves),
        )

    def analyse_game(self, db: Session, game_id: int, user: User) -> GameAnalysis:
        game = self.game_service.get_game_for_user(db, game_id, user)
        moves = game_repository.list_game_moves(db, game_id)
        if not is_reviewable(game, len(moves)):
            raise GameNotReviewableError
        return self._analyse(game, moves, user)

    def summaries_for_games(self, db: Session, games: list[Game], user: User) -> dict[int, AnalysisSummary]:
        summaries = {}
        for game in games:
            if game.status in UNREVIEWABLE_STATUSES:
                continue
            moves = game_repository.list_game_moves(db, game.id)
            if moves:
                summaries[game.id] = self._analyse(game, moves, user).summary
        return summaries

    def _practice_position(self, db: Session, game_id: int, ply: int, user: User) -> tuple[chess.Board, MoveAnalysis]:
        analysis = self.analyse_game(db, game_id, user)
        target = next((move for move in analysis.moves if move.ply == ply), None)
        if target is None or target.cls not in FLAGGED or not target.best_move_uci:
            raise PracticePositionNotFoundError
        moves = game_repository.list_game_moves(db, game_id)
        fen = moves[ply - 2].fen_after_move if ply > 1 else STARTING_FEN
        return chess.Board(fen), target

    def practice_attempt(self, db: Session, game_id: int, ply: int, user: User, move_uci: str) -> PracticeAttemptResponse:
        board, target = self._practice_position(db, game_id, ply, user)
        try:
            move = chess.Move.from_uci(move_uci)
        except ValueError:
            return PracticeAttemptResponse(result="illegal", fen=board.fen())
        if move not in board.legal_moves:
            return PracticeAttemptResponse(result="illegal", fen=board.fen())
        if move_uci != target.best_move_uci:
            return PracticeAttemptResponse(result="incorrect", fen=board.fen(), feedback="That move does not solve the problem. Look again at what your opponent threatens.")
        board.push(move)
        better = target.explanation.better if target.explanation else ""
        return PracticeAttemptResponse(result="correct", fen=board.fen(), feedback=f"Correct! {target.best_move} is the better move. {better}".strip())

    def practice_hint(self, db: Session, game_id: int, ply: int, user: User) -> PuzzleHintResponse:
        board, target = self._practice_position(db, game_id, ply, user)
        square = chess.Move.from_uci(target.best_move_uci).from_square
        piece = board.piece_at(square)
        return PuzzleHintResponse(square=chess.square_name(square), piece=chess.piece_name(piece.piece_type) if piece else "piece")

    def practice_solution(self, db: Session, game_id: int, ply: int, user: User) -> PuzzleSolutionResponse:
        board, target = self._practice_position(db, game_id, ply, user)
        board.push(chess.Move.from_uci(target.best_move_uci))
        explanation = target.explanation.better if target.explanation else None
        return PuzzleSolutionResponse(move_uci=target.best_move_uci, fen=board.fen(), explanation=explanation)
