from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.session import Base, get_db
from app.main import app
from app.services.analysis.mock_provider import SAMPLE_GAME, MockAnalysisProvider
from app.services.analysis.provider import AnalysisMove
from app.services.chess_service import apply_player_move
from app.tests.test_game_matchmaking import _auth_headers


@pytest.fixture()
def db_session_factory() -> Generator[sessionmaker[Session], None, None]:
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    factory = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)
    try:
        yield factory
    finally:
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def client(db_session_factory: sessionmaker[Session]) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        db = db_session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()


def _play(client: TestClient, db_session_factory, moves, resign_as: str | None = "black"):
    headers = {"alice": _auth_headers(client, "alice"), "bob": _auth_headers(client, "bob")}
    client.post("/api/v1/matchmaking/join", headers=headers["alice"])
    game = client.post("/api/v1/matchmaking/join", headers=headers["bob"]).json()["game"]
    players = {player["color"]: player for player in game["players"]}
    with db_session_factory() as db:
        for index, move in enumerate(moves):
            apply_player_move(db, game["id"], players["white" if index % 2 == 0 else "black"]["user_id"], move)
    by_color = {color: headers["alice" if players[color]["username"] == "alice" else "bob"] for color in ("white", "black")}
    if resign_as:
        assert client.post(f"/api/v1/games/{game['id']}/resign", headers=by_color[resign_as]).status_code == 200
    return game["id"], by_color


def test_mock_provider_returns_the_sample_fixture_and_generic_results():
    provider = MockAnalysisProvider()
    sample = provider.analyze([AnalysisMove(ply=index + 1, uci=uci, san=uci) for index, uci in enumerate(SAMPLE_GAME)])
    assert sample.accuracy.black == 71
    flagged = [move for move in sample.moves if move.cls in {"slip", "mistake", "blunder"}]
    assert [(move.ply, move.cls, move.best_move, move.theme) for move in flagged] == [(10, "mistake", "Na5", "fork")]
    assert flagged[0].best_line == "5… Na5 6. Bb5+ c6 7. dxc6 bxc6 8. Be2 h6"

    moves = [AnalysisMove(ply=1, uci="d2d4", san="d4"), AnalysisMove(ply=2, uci="d7d5", san="d5")]
    first, second = provider.analyze(moves), provider.analyze(moves)
    assert first == second
    assert all(move.cls in {"best", "good"} for move in first.moves)
    assert 70 <= first.accuracy.white <= 95 and 70 <= first.accuracy.black <= 95


def test_sample_game_review_summary_history_and_practice(client: TestClient, db_session_factory: sessionmaker[Session]) -> None:
    game_id, headers = _play(client, db_session_factory, SAMPLE_GAME, resign_as="black")
    analysis = client.get(f"/api/v1/games/{game_id}/analysis", headers=headers["black"]).json()
    assert analysis["mode"] == "mock"
    assert len(analysis["moves"]) == 14
    summary = analysis["summary"]
    assert summary == {
        "mode": "mock", "player_color": "black", "accuracy": 71, "mistakes": 1, "slips": 0, "best_moves": 3, "move_count": 7,
        "themes": ["fork"],
        "key_moment": {
            "ply": 10, "label": "5… Nxd5", "title": "5… Nxd5 left f7 undefended",
            "text": "White's knight can jump to f7 and attack your queen and rook together.",
            "history_text": "your knight left f7 unprotected on move 5", "theme": "fork", "threat_uci": "g5f7",
        },
    }
    white_summary = client.get(f"/api/v1/games/{game_id}/analysis", headers=headers["white"]).json()["summary"]
    assert white_summary["accuracy"] == 88 and white_summary["key_moment"] is None

    history = client.get("/api/v1/games/my-history", headers=headers["black"]).json()["games"]
    assert history[0]["analysis_summary"]["mistakes"] == 1

    base = f"/api/v1/games/{game_id}/analysis/practice/10"
    assert client.post(f"{base}/attempt", json={"move_uci": "f6d5"}, headers=headers["black"]).json()["result"] == "incorrect"
    assert client.post(f"{base}/attempt", json={"move_uci": "a1a8"}, headers=headers["black"]).json()["result"] == "illegal"
    correct = client.post(f"{base}/attempt", json={"move_uci": "c6a5"}, headers=headers["black"]).json()
    assert correct["result"] == "correct" and "Na5" in correct["feedback"]
    assert client.get(f"{base}/hint", headers=headers["black"]).json() == {"square": "c6", "piece": "knight"}
    assert client.get(f"{base}/solution", headers=headers["black"]).json()["move_uci"] == "c6a5"
    assert client.get(f"/api/v1/games/{game_id}/analysis/practice/9/hint", headers=headers["black"]).status_code == 404

    # Review never changes the game.
    game = client.get(f"/api/v1/games/{game_id}", headers=headers["black"]).json()
    assert game["status"] == "resigned" and game["result"] == "white_wins_by_resignation"


def test_active_aborted_and_foreign_games_are_not_reviewable(client: TestClient, db_session_factory: sessionmaker[Session]) -> None:
    game_id, headers = _play(client, db_session_factory, ["e2e4"], resign_as=None)
    assert client.get(f"/api/v1/games/{game_id}/analysis", headers=headers["white"]).status_code == 409
    history = client.get("/api/v1/games/my-history", headers=headers["white"]).json()["games"]
    assert history[0]["analysis_summary"] is None

    outsider = _auth_headers(client, "carol")
    assert client.get(f"/api/v1/games/{game_id}/analysis", headers=outsider).status_code == 403
    assert client.get("/api/v1/games/999/analysis", headers=outsider).status_code == 404

    client.post(f"/api/v1/games/{game_id}/resign", headers=headers["white"])
    summary = client.get(f"/api/v1/games/{game_id}/analysis", headers=headers["white"]).json()["summary"]
    assert summary["mistakes"] == 0 and summary["key_moment"] is None
