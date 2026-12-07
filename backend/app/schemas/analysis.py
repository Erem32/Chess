from typing import Literal

from pydantic import BaseModel, Field

MoveClass = Literal["best", "good", "slip", "mistake", "blunder"]


class MoveExplanation(BaseModel):
    title: str
    what: str
    why: str
    better: str
    key_title: str | None = None
    key_text: str | None = None
    history_text: str | None = None


class MoveAnalysis(BaseModel):
    ply: int
    san: str
    uci: str
    cls: MoveClass
    eval_before: float = Field(description="Pawns, from White's point of view")
    eval_after: float = Field(description="Pawns, from White's point of view")
    best_move: str | None = None
    best_move_uci: str | None = None
    best_line: str | None = None
    theme: str | None = None
    threat_uci: str | None = None
    explanation: MoveExplanation | None = None


class Accuracy(BaseModel):
    white: int
    black: int


class KeyMoment(BaseModel):
    ply: int
    label: str
    title: str
    text: str
    history_text: str
    theme: str | None = None
    threat_uci: str | None = None


class AnalysisSummary(BaseModel):
    mode: str
    player_color: Literal["white", "black"]
    accuracy: int
    mistakes: int
    slips: int
    best_moves: int
    move_count: int
    themes: list[str]
    key_moment: KeyMoment | None = None


class GameAnalysis(BaseModel):
    game_id: int
    mode: str
    accuracy: Accuracy
    moves: list[MoveAnalysis]
    summary: AnalysisSummary


class AnalysisPracticeAttempt(BaseModel):
    move_uci: str = Field(min_length=4, max_length=5)
