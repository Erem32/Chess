from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas.analysis import AnalysisPracticeAttempt, GameAnalysis
from app.schemas.practice import PracticeAttemptResponse, PuzzleHintResponse, PuzzleSolutionResponse
from app.services.analysis_service import AnalysisService, GameNotReviewableError, PracticePositionNotFoundError
from app.services.game_service import GameAccessDeniedError, GameNotFoundError

router = APIRouter()
analysis_service = AnalysisService()

MOCK_NOTE = "With ANALYSIS_MODE=mock the values are sample data from a stub provider, not engine output."


def _error(exc: Exception) -> HTTPException:
    if isinstance(exc, GameNotFoundError):
        return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")
    if isinstance(exc, GameAccessDeniedError):
        return HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a player in this game")
    if isinstance(exc, GameNotReviewableError):
        return HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Only finished games with moves can be reviewed")
    if isinstance(exc, PracticePositionNotFoundError):
        return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No practice position for this move")
    raise exc


REVIEW_ERRORS = (GameNotFoundError, GameAccessDeniedError, GameNotReviewableError, PracticePositionNotFoundError)


@router.get("/{game_id}/analysis", response_model=GameAnalysis, summary="Review analysis for a finished game", description=MOCK_NOTE)
def get_game_analysis(
    game_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> GameAnalysis:
    try:
        return analysis_service.analyse_game(db, game_id, current_user)
    except REVIEW_ERRORS as exc:
        raise _error(exc) from exc


@router.post("/{game_id}/analysis/practice/{ply}/attempt", response_model=PracticeAttemptResponse,
             summary="Try the better move for a flagged move", description=MOCK_NOTE)
def attempt_better_move(
    game_id: int,
    ply: Annotated[int, Path(ge=1)],
    payload: AnalysisPracticeAttempt,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> PracticeAttemptResponse:
    try:
        return analysis_service.practice_attempt(db, game_id, ply, current_user, payload.move_uci)
    except REVIEW_ERRORS as exc:
        raise _error(exc) from exc


@router.get("/{game_id}/analysis/practice/{ply}/hint", response_model=PuzzleHintResponse, description=MOCK_NOTE)
def better_move_hint(
    game_id: int,
    ply: Annotated[int, Path(ge=1)],
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> PuzzleHintResponse:
    try:
        return analysis_service.practice_hint(db, game_id, ply, current_user)
    except REVIEW_ERRORS as exc:
        raise _error(exc) from exc


@router.get("/{game_id}/analysis/practice/{ply}/solution", response_model=PuzzleSolutionResponse, description=MOCK_NOTE)
def better_move_solution(
    game_id: int,
    ply: Annotated[int, Path(ge=1)],
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> PuzzleSolutionResponse:
    try:
        return analysis_service.practice_solution(db, game_id, ply, current_user)
    except REVIEW_ERRORS as exc:
        raise _error(exc) from exc
