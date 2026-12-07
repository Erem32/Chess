"""Interface for game analysis providers.

A provider receives the moves of a finished game and returns a classification
per move. Only a stub provider exists today (``ANALYSIS_MODE=mock``); a real
engine can implement the same interface later.
"""

from dataclasses import dataclass
from typing import Protocol

from app.schemas.analysis import Accuracy, MoveAnalysis


@dataclass(frozen=True)
class AnalysisMove:
    ply: int
    uci: str
    san: str


@dataclass(frozen=True)
class AnalysisResult:
    accuracy: Accuracy
    moves: list[MoveAnalysis]


class AnalysisProvider(Protocol):
    mode: str

    def analyze(self, moves: list[AnalysisMove]) -> AnalysisResult: ...
