from app.core.config import settings
from app.services.analysis.mock_provider import MockAnalysisProvider
from app.services.analysis.provider import AnalysisMove, AnalysisProvider, AnalysisResult

_PROVIDERS = {"mock": MockAnalysisProvider}


def get_analysis_provider() -> AnalysisProvider:
    """Return the provider selected by ANALYSIS_MODE (only "mock" exists)."""
    return _PROVIDERS[settings.analysis_mode]()


__all__ = ["AnalysisMove", "AnalysisProvider", "AnalysisResult", "get_analysis_provider"]
