import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { acceptDraw, declineDraw, getGame, getGameChat, getGameMoves, offerDraw, resignGame } from "../api/games.js";
import { getGameAnalysis } from "../api/analysis.js";
import { getMyStats } from "../api/auth.js";
import { getAuthToken } from "../api/session.js";
import { mergeChatMessages } from "../api/chatMessages.js";
import { fetchStableGameSnapshot, mergeGameUpdate } from "../api/gameSync.js";
import { createGameSocket } from "../api/websocket.js";
import CapturedPiecesPanel from "../components/CapturedPiecesPanel.jsx";
import ChatBox from "../components/ChatBox.jsx";
import ChessBoard from "../components/ChessBoard.jsx";
import LoadingPlaceholder from "../components/LoadingPlaceholder.jsx";
import { DrawClaimPanel, DrawOfferPanel, GameActionPanel } from "../components/GamePanels.jsx";
import ConfirmMoveBar from "../components/ConfirmMoveBar.jsx";
import GameActionsSheet from "../components/GameActionsSheet.jsx";
import MoveHistory from "../components/MoveHistory.jsx";
import ConfirmationDialog from "../components/ConfirmationDialog.jsx";
import CoachMarks from "../components/CoachMarks.jsx";
import GameSummary from "../components/GameSummary.jsx";
import TipsPanel from "../components/TipsPanel.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import { COACH_MARKS, markCoachMarksSeen, recordTouchGame, shouldConfirmMoves } from "../features/settings/preferences.js";
import { routeBoardMove } from "../features/game/confirmMove.js";
import { useMediaQuery, useTouchDevice } from "../features/game/useTouchDevice.js";
import { moveLabel, uciArrow } from "../features/review/review.js";
import { useGamePolling } from "../features/game/useGamePolling.js";
import { useChatHistory } from "../features/game/useChatHistory.js";
import { useDrawClaims } from "../features/game/useDrawClaims.js";
import { boardMatchesGame, canPlayGameMove } from "../features/game/boardState.js";
import { normalizeGameEvent } from "../features/game/gameEvent.js";
import { createGameEventBuffer } from "../features/game/gameEventBuffer.js";
import { createPendingChat } from "../features/game/pendingChat.js";
import { createReconnectScheduler } from "../features/game/reconnectScheduler.js";

const STARTING_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export default function GamePage() {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const settings = useSettings();
  const { coachTips, coachMarksSeen, updatePreferences } = settings;
  const [completedGames, setCompletedGames] = useState(null);
  const [hint, setHint] = useState(null);
  const socketRef = useRef(null);
  const reconnectSchedulerRef = useRef(null);
  const lastMoveNumberRef = useRef(0);
  const revisionRef = useRef(0);
  const pendingChatRef = useRef(null);
  const pendingMoveRef = useRef(null);
  const [movePending, setMovePending] = useState(false);
  if (!pendingChatRef.current) pendingChatRef.current = createPendingChat();
  const currentGameRef = useRef(gameId);
  currentGameRef.current = gameId;
  const [fen, setFen] = useState(STARTING_FEN);
  const [game, setGame] = useState(null);
  const [moves, setMoves] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatDraft, setChatDraft] = useState("");
  const [chatError, setChatError] = useState("");
  const [chatSending, setChatSending] = useState(false);
  const { olderMessages, olderAvailable, loadingOlder, historyError, loadOlder, showLatest } = useChatHistory(gameId, messages);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [socketStatus, setSocketStatus] = useState("idle");
  const [socketAttempt, setSocketAttempt] = useState(0);
  if (!reconnectSchedulerRef.current) {
    reconnectSchedulerRef.current = createReconnectScheduler(() => setSocketAttempt((current) => current + 1));
  }
  const [confirmResign, setConfirmResign] = useState(false);
  const [mobilePanel, setMobilePanel] = useState("moves");
  const [actionsOpen, setActionsOpen] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [showFinalPosition, setShowFinalPosition] = useState(false);
  const isTouch = useTouchDevice();
  // Phone controls exist only at the compact breakpoint, so desktop has one copy of each panel.
  const isCompact = useMediaQuery("(max-width: 1100px)");
  const [desktopPanel, setDesktopPanel] = useState("moves");
  const { options: claimOptions, selectedMove: claimMove, setSelectedMove: setClaimMove, busy: claimBusy, checkClaim: handleCheckClaim, claimDraw: handleClaimDraw, closeClaim } = useDrawClaims({ gameId, fen, gameStatus: game?.status, revisionRef, setGame, setError, setInfo });
  const isGameOver = game && game.status !== "active" && game.status !== "waiting";
  const socketToken = token ?? getAuthToken();
  const currentUserId = user?.id ?? getUserIdFromToken(socketToken);
  const playerColor = resolvePlayerColor(game, currentUserId);
  const playerNamesById = buildPlayerNamesById(game);
  const playerSummary = buildPlayerSummary(game, currentUserId);
  const bottomColor = playerColor === "black" ? "black" : "white";
  const bottomPlayer = playerSummary.find((player) => player.color === bottomColor);
  const topPlayer = playerSummary.find((player) => player.color !== bottomColor && player.color);
  const canConnect = Boolean(socketToken);
  const canOpenSocket = canConnect && String(game?.id) === String(gameId);
  const boardIsCurrent = boardMatchesGame(game, fen);
  const canMove = !movePending && canPlayGameMove(game, fen, playerColor, socketStatus);
  const drawOfferByUserId = game?.draw_offer_by_user_id ?? null;
  const hasPendingDrawOffer = Boolean(drawOfferByUserId) && !isGameOver;
  const isOwnDrawOffer = hasPendingDrawOffer && Number(drawOfferByUserId) === Number(currentUserId);
  const canOfferDraw = Boolean(playerColor) && !isGameOver && !hasPendingDrawOffer;
  const canRespondToDraw = hasPendingDrawOffer && !isOwnDrawOffer;
  const canClaimDraw = Boolean(playerColor) && game?.status === "active" && game.turn_color === playerColor;
  const canResign = Boolean(playerColor) && game?.status === "active";
  const latestMove = moves.at(-1);
  const highlightedMove = latestMove?.fen_after_move === fen ? latestMove.move_uci : null;
  const reviewable = Boolean(isGameOver && game?.status !== "aborted" && moves.length > 0);
  const summary = reviewable && String(analysis?.game_id) === String(gameId) ? analysis.summary : null;
  const keyMoment = summary?.key_moment ?? null;
  const keyMomentFen = keyMoment ? moves[keyMoment.ply - 1]?.fen_after_move ?? null : null;
  const showKeyMoment = Boolean(keyMomentFen) && !showFinalPosition;
  const boardFen = showKeyMoment ? keyMomentFen : fen;
  const keyArrow = showKeyMoment ? uciArrow(keyMoment.threat_uci, "#c8553d") : null;
  const resultActions = {
    onBack: () => navigate("/dashboard"),
    onHistory: () => navigate("/history"),
    onReview: reviewable ? () => navigate(`/history/${gameId}/review`) : undefined,
    onFindGame: () => navigate("/dashboard", { state: { findGame: true } })
  };
  const summaryCards = summary && <GameSummary summary={summary}
    onSeeWhatHappened={() => navigate(`/history/${gameId}/review?ply=${keyMoment.ply}`)}
    onTryBetterMove={() => navigate(`/history/${gameId}/review/try?ply=${keyMoment.ply}`)} />;
  const isPlayerTurn = Boolean(playerColor) && game?.status === "active" && game.turn_color === playerColor && boardIsCurrent;
  const visibleDesktopPanel = desktopPanel === "tips" && !coachTips ? "moves" : desktopPanel;
  const visibleMobilePanel = mobilePanel === "tips" && !coachTips ? "moves" : mobilePanel;
  const confirmActive = shouldConfirmMoves(settings, { isTouch, gameId });
  const boardMarks = {
    ...(hint && coachTips ? { [hint]: "hint" } : {}),
    ...(pendingConfirm ? { [pendingConfirm.from]: "from", [pendingConfirm.to]: "target" } : {})
  };
  const sheetActions = [
    ...(canOfferDraw ? [{ id: "offer", label: "Offer draw", description: "Ask your opponent to agree to a tie.", onSelect: handleOfferDraw }] : []),
    ...(canRespondToDraw ? [
      { id: "accept", label: "Accept draw", description: "Agree to the tie your opponent offered.", onSelect: handleAcceptDraw },
      { id: "decline", label: "Decline draw", description: "Keep playing.", onSelect: handleDeclineDraw }
    ] : []),
    ...(canResign || canClaimDraw ? [{ id: "claim", label: claimBusy ? "Checking..." : "Check draw claim", description: canClaimDraw ? "See whether the rules let you claim a draw now." : "Draw claims are available on your turn.", disabled: !canClaimDraw || claimBusy, onSelect: handleCheckClaim }] : []),
    ...(canResign ? [{ id: "resign", label: "Resign", description: "Ends the game. Your opponent wins. You can review it later.", danger: true, onSelect: () => setConfirmResign(true) }] : [])
  ];
  // Coach marks run once per control during the player's first game only.
  const pendingCoachMarks = coachTips && completedGames === 0 && game?.status === "active" && playerColor
    ? COACH_MARKS.filter((mark) => !coachMarksSeen.includes(mark)) : [];
  const markCoachMark = useCallback((mark) => updatePreferences((current) => markCoachMarksSeen(current, [mark])), [updatePreferences]);
  const skipCoachMarks = useCallback(() => updatePreferences((current) => markCoachMarksSeen(current, COACH_MARKS)), [updatePreferences]);
  const noDrawClaim = Boolean(claimOptions && claimOptions.current_reasons.length === 0 && claimOptions.moves.length === 0);
  const feedback = resolveBoardFeedback({
    boardIsCurrent,
    currentUserId,
    error,
    isGameOver,
    isLoading,
    movePending,
    playerColor,
    socketStatus,
    turnColor: game?.turn_color
  });

  function clearPendingMove() {
    if (pendingMoveRef.current !== null) window.clearTimeout(pendingMoveRef.current);
    pendingMoveRef.current = null;
    setMovePending(false);
  }

  useEffect(() => {
    let active = true;

    async function loadGame() {
      setIsLoading(true);
      setGame(null);
      setFen(STARTING_FEN);
      setMoves([]);
      setMessages([]);
      showLatest();
      setChatDraft("");
      setChatError("");
      setChatSending(false);
      lastMoveNumberRef.current = 0;
      reconnectSchedulerRef.current.resetAttempts();
      revisionRef.current += 1;
      setError("");
      try {
        const [gameData, movesData] = await Promise.all([
          getGame(gameId),
          getGameMoves(gameId)
        ]);
        if (!active) return;
        setGame(gameData);
        setFen(resolveFen(gameData));
        setMoves(resolveMoves(movesData));
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadGame();

    return () => {
      active = false;
    };
  }, [gameId, loadAttempt]);

  useGamePolling({ gameId, loadedGameId: game?.id, isGameOver, revisionRef, setGame });

  useEffect(() => {
    let active = true;
    getMyStats().then((data) => { if (active) setCompletedGames(Number(data?.games_played ?? 0)); }).catch(() => {});
    return () => { active = false; };
  }, []);

  // Review data appears once a finished game with moves is loaded.
  useEffect(() => {
    if (!reviewable) return undefined;
    let active = true;
    getGameAnalysis(gameId).then((data) => { if (active) setAnalysis(data); }).catch(() => { if (active) setAnalysis(null); });
    return () => { active = false; };
  }, [reviewable, gameId]);

  // A hint and a pending confirmation belong to one position.
  useEffect(() => { setHint(null); setPendingConfirm(null); }, [fen]);
  useEffect(() => { if (!canMove) setPendingConfirm(null); }, [canMove]);

  // Count the first games played on a touch screen for automatic move confirmation.
  const touchGameReady = isTouch && game?.status === "active" && Boolean(playerColor) && String(game?.id) === String(gameId);
  useEffect(() => {
    if (touchGameReady) updatePreferences((current) => recordTouchGame(current, gameId));
  }, [touchGameReady, gameId, updatePreferences]);

  useEffect(() => {
    // A missing live move can leave a newer REST state paired with an older
    // board. Reconnect to restore game, position and moves as one snapshot.
    if (socketStatus === "connected" && game?.current_fen && fen && !boardIsCurrent) {
      socketRef.current?.close();
    }
  }, [socketStatus, game?.current_fen, fen, boardIsCurrent]);

  useEffect(() => {
    if (!canOpenSocket) return undefined;

    let active = true;
    let authorized = true;
    let stableSince = 0;
    setSocketStatus("connecting");
    const ws = createGameSocket(gameId, socketToken);
    socketRef.current = ws;

    function applyGameMessage(data) {
      const event = normalizeGameEvent(data, lastMoveNumberRef.current);
      if (event.kind === "snapshot" || event.kind === "duplicate") return;
      if (event.kind === "gap") {
        setError("Game updates were missed. Reconnecting to synchronize...");
        ws.close();
        return;
      }
      clearPendingMove();
      lastMoveNumberRef.current = Number(event.move.move_number);
      revisionRef.current += 1;
      if (event.game) setGame((current) => mergeGameUpdate(current, event.game));
      if (event.fen) setFen(event.fen);
      setMoves((current) => appendMove(current, event.move));
      setError("");
    }

    const gameEvents = createGameEventBuffer(applyGameMessage, () => ws.readyState === WebSocket.OPEN);

    ws.onopen = async () => {
      if (!active || socketRef.current !== ws) return;
      setSocketStatus("syncing");
      setInfo("Synchronizing game...");
      getGameChat(gameId).then((data) => {
        if (active && socketRef.current === ws) {
          setMessages((current) => mergeChatMessages(current, data.messages ?? []));
        }
      }).catch(() => {
        if (active && socketRef.current === ws) setChatError("Could not load chat history. Reconnect to try again.");
      });
      try {
        const snapshot = await fetchStableGameSnapshot(gameId, getGame, getGameMoves);
        if (!active || socketRef.current !== ws || ws.readyState !== WebSocket.OPEN) return;
        lastMoveNumberRef.current = snapshot.moves.length
          ? Number(snapshot.moves[snapshot.moves.length - 1].move_number) : 0;
        revisionRef.current += 1;
        setGame(snapshot.game);
        setFen(resolveFen(snapshot.game));
        setMoves(snapshot.moves);
        if (!gameEvents.synchronize()) return;
        stableSince = Date.now();
        setSocketStatus("connected");
        setInfo("Connected");
        setError("");
      } catch (err) {
        if (!active || socketRef.current !== ws) return;
        if (err.status === 401 || err.status === 403) {
          authorized = false;
          setError("Your session is not authorized for this game. Sign in again.");
        } else {
          setError("Could not synchronize game. Retrying...");
        }
        ws.close();
      }
    };
    ws.onmessage = (event) => {
      if (!active || socketRef.current !== ws) return;
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      const payload = data.payload ?? data;
      if (["game_state", "game_updated", "move", "move_made"].includes(data.type)) {
        gameEvents.receive(data);
      } else if (data.type === "chat") {
        setMessages((current) => mergeChatMessages(current, [payload]));
        if (Number(payload.user_id) === Number(currentUserId)) pendingChatRef.current.settle(payload.client_message_id, null);
      } else if (data.type === "info") {
        setInfo(payload.message ?? "Connected");
      } else if (data.type === "error") {
        if (!pendingChatRef.current.settle(payload.client_message_id, payload.message ?? "Message rejected")) {
          if (!payload.client_message_id) clearPendingMove();
          setError(payload.message ?? "WebSocket error");
        }
      }
    };
    ws.onerror = () => {
      if (active && socketRef.current === ws) setSocketStatus("disconnected");
    };
    ws.onclose = (event) => {
      if (!active || socketRef.current !== ws) return;
      pendingChatRef.current.rejectAll();
      clearPendingMove();
      setSocketStatus("disconnected");
      setInfo("Disconnected");
      if (event.code === 1008 || !authorized) {
        setError("This browser is not authorized for this game. Log out and sign in with the account that joined it.");
        return;
      }
      setError("Game connection lost. Retrying...");
      reconnectSchedulerRef.current.retry(stableSince);
    };
    return () => {
      active = false;
      pendingChatRef.current.rejectAll();
      clearPendingMove();
      reconnectSchedulerRef.current.cancelRetry();
      if (socketRef.current === ws) socketRef.current = null;
      ws.close();
    };
  }, [canOpenSocket, gameId, socketAttempt, socketToken]);

  function handleBoardMove(move) {
    const routed = routeBoardMove({ confirm: confirmActive, fen, uci: move });
    if (routed.action === "confirm") setPendingConfirm(routed.pending);
    else sendMove(routed.uci);
  }

  function confirmPendingMove() {
    if (!pendingConfirm || pendingConfirm.fen !== fen) { setPendingConfirm(null); return; }
    const move = pendingConfirm.uci;
    setPendingConfirm(null);
    sendMove(move);
  }

  function sendMove(move) {
    if (movePending || pendingMoveRef.current !== null) return;
    if (isGameOver) {
      setError("This game is over.");
      return;
    }
    const activeSocket = socketRef.current;
    if (socketStatus !== "connected" || !activeSocket || activeSocket.readyState !== WebSocket.OPEN) {
      setError("Game connection is still opening. Try again in a moment.");
      return;
    }
    setError("");
    setMovePending(true);
    pendingMoveRef.current = window.setTimeout(() => {
      setError("Move confirmation timed out. Reconnecting to check the game...");
      activeSocket.close();
    }, 10000);
    try {
      activeSocket.send(JSON.stringify({ type: "move", payload: { move_uci: move } }));
    } catch {
      clearPendingMove();
      setError("Could not send your move. Reconnecting...");
      activeSocket.close();
    }
  }

  async function sendChat(message) {
    if (chatSending) return;
    if (Array.from(message).length > 1000 || message.includes("\0")) {
      setChatError("Messages must be at most 1000 characters and cannot contain null bytes.");
      return;
    }
    const activeSocket = socketRef.current;
    if (!activeSocket || activeSocket.readyState !== WebSocket.OPEN) {
      setChatError("Chat is disconnected. Your message has been kept.");
      return;
    }
    const gameAtSend = gameId;
    const id = window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setChatError("");
    setChatSending(true);
    try {
      await pendingChatRef.current.send(id, () => {
        activeSocket.send(JSON.stringify({ type: "chat", payload: { message, client_message_id: id } }));
      });
      if (currentGameRef.current === gameAtSend) setChatDraft("");
    } catch (err) {
      if (currentGameRef.current === gameAtSend) setChatError(err.message);
    } finally {
      if (currentGameRef.current === gameAtSend) setChatSending(false);
    }
  }

  async function handleResign() {
    setError("");
    try {
      const data = await resignGame(gameId);
      setGame(data);
      setFen(resolveFen(data, fen));
      setInfo(data?.result ?? data?.message ?? "Game resigned");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleOfferDraw() {
    setError("");
    try {
      const data = await offerDraw(gameId);
      setGame(data);
      setInfo("Draw offer sent");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAcceptDraw() {
    setError("");
    try {
      const data = await acceptDraw(gameId);
      setGame(data);
      setInfo("Draw agreed");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeclineDraw() {
    setError("");
    try {
      const data = await declineDraw(gameId);
      setGame(data);
      setInfo("Draw offer declined");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="game-layout">
      {confirmResign && <ConfirmationDialog title="Resign this game?" description="Your opponent will win. You can review this game in History." confirmLabel="Resign game" onConfirm={handleResign} onDismiss={() => setConfirmResign(false)} />}
      <header className="game-room-heading">
        <span>Play / Game room</span>
        <h1>Game #{gameId}</h1>
      </header>
      {pendingCoachMarks.length > 0 && <CoachMarks pending={pendingCoachMarks} total={COACH_MARKS.length} onGotIt={markCoachMark} onSkip={skipCoachMarks} />}
      <div className="game-board-column">
        <div className="game-board-shell" data-coach="board">
          <BoardPlayer player={topPlayer} fallbackName="Opponent" fallbackColor="black" />
          {game && String(game.id) === String(gameId) ? <ChessBoard palette="study" playPieces outerCoordinates fen={boardFen} lastMove={showKeyMoment ? moves[keyMoment.ply - 1]?.move_uci : highlightedMove} onMove={handleBoardMove} playerColor={playerColor} isInteractive={canMove && !showKeyMoment}
            markedSquares={boardMarks} arrows={keyArrow ? [keyArrow] : null} /> :
            <LoadingPlaceholder variant="board" label={isLoading ? "Loading game" : "Game unavailable"} />}
          <BoardPlayer player={bottomPlayer} fallbackName="Player" fallbackColor="white" />
        </div>
        {keyMomentFen && <p className="key-moment-board-note">
          {showKeyMoment ? `Key moment: after ${keyMoment.label}` : "Final position"}
          <button type="button" className="link-button" onClick={() => setShowFinalPosition((value) => !value)}>{showKeyMoment ? "Show final position" : "Show key moment"}</button>
        </p>}
        {pendingConfirm && <ConfirmMoveBar pending={pendingConfirm} onConfirm={confirmPendingMove} onCancel={() => setPendingConfirm(null)} />}
        {game && <CapturedPiecesPanel fen={fen} playerColor={playerColor} />}
        <section className={`panel board-feedback-panel mobile-board-feedback ${isGameOver ? "is-result" : feedback ? `is-${feedback.tone}` : "is-empty"}`}>
          {isGameOver ? (
            <><h2>Game over</h2><p>{formatGameResult(game)}</p></>
          ) : feedback ? (
            <p className={feedback.tone === "error" ? "error" : "muted"}>{feedback.message}</p>
          ) : (
            <p className="muted">Status ready.</p>
          )}
          {!isLoading && !game && error && (
            <button type="button" onClick={() => setLoadAttempt((current) => current + 1)}>Retry loading game</button>
          )}
        </section>
        {isCompact && <div className="mobile-game-controls">
          {isGameOver && summaryCards}
          <nav className="mobile-game-nav" aria-label="Game panels" data-coach="tips">
            {[["moves", "Moves"], ["chat", "Chat"], ...(coachTips ? [["tips", "Tips"]] : [])].map(([value, label]) => <button key={value} type="button"
              className={`secondary-button mobile-game-nav-button ${visibleMobilePanel === value ? "is-active" : ""}`}
              aria-pressed={visibleMobilePanel === value} onClick={() => setMobilePanel(value)}>{label}</button>)}
          </nav>
          {isGameOver ? <GameActionPanel isGameOver {...resultActions} />
            : (canResign || canOfferDraw || canRespondToDraw || canClaimDraw) && <button type="button" className="mobile-actions-button" data-coach="actions" onClick={() => setActionsOpen(true)}>Game actions</button>}
          <DrawOfferPanel
            drawOfferByUserId={drawOfferByUserId}
            hasPendingDrawOffer={hasPendingDrawOffer}
            isOwnDrawOffer={isOwnDrawOffer}
            playerNamesById={playerNamesById}
          />
          {claimOptions && <DrawClaimPanel options={claimOptions} selectedMove={claimMove} onSelect={setClaimMove} onClaim={handleClaimDraw} onCancel={closeClaim} busy={claimBusy} />}
          <section className="mobile-game-panel">
            {visibleMobilePanel === "moves" && <MoveHistory moves={moves} />}
            {visibleMobilePanel === "tips" && <TipsPanel fen={fen} playerColor={playerColor} isPlayerTurn={isPlayerTurn} isGameOver={isGameOver} hintActive={Boolean(hint)} onHint={setHint} />}
            {visibleMobilePanel === "chat" && (
              <ChatBox
                messages={olderMessages ?? messages}
                onLoadOlder={loadOlder}
                onShowLatest={showLatest}
                isOlderPage={olderMessages !== null}
                canLoadOlder={olderAvailable && (olderMessages !== null || messages.length === 100)}
                isLoadingOlder={loadingOlder}
                historyError={historyError}
                historyExhausted={!olderAvailable}
                onSend={sendChat}
                message={chatDraft}
                onMessageChange={setChatDraft}
                isSending={chatSending}
                error={chatError}
                getAuthorLabel={(message) => playerNamesById[message.user_id] ?? resolvePlayerChatLabel(game, message.user_id)}
              />
            )}
          </section>
          <GameActionsSheet open={actionsOpen} onClose={() => setActionsOpen(false)} actions={sheetActions} />
        </div>}
      </div>
      <aside className="game-side-column desktop-game-sidebar">
        <section className={`panel board-feedback-panel desktop-board-feedback ${isGameOver ? "is-result" : feedback ? `is-${feedback.tone}` : "is-empty"}`}>
          {!isGameOver && <span className="game-status-label">Game in progress</span>}
          {isGameOver ? (
            <><h2>Game over</h2><p>{formatGameResult(game)}</p></>
          ) : feedback ? (
            <p className={feedback.tone === "error" ? "error" : "muted"}>{feedback.desktopMessage ?? feedback.message}</p>
          ) : (
            <p className="muted">Status ready.</p>
          )}
          {!isLoading && !game && error && (
            <button type="button" onClick={() => setLoadAttempt((current) => current + 1)}>Retry loading game</button>
          )}
        </section>
        {isGameOver && summaryCards}
        {isGameOver && summary && <GameActionPanel isGameOver {...resultActions} />}
        <div className="game-information-panel">
        <nav className="game-desktop-tabs" aria-label="Game information" data-coach="tips">
          <button type="button" className="secondary-button" aria-pressed={visibleDesktopPanel === "moves"} onClick={() => setDesktopPanel("moves")}>Moves</button>
          <button type="button" className="secondary-button" aria-pressed={visibleDesktopPanel === "chat"} onClick={() => setDesktopPanel("chat")}>Chat</button>
          {coachTips && <button type="button" className="secondary-button" aria-pressed={visibleDesktopPanel === "tips"} onClick={() => setDesktopPanel("tips")}>Tips</button>}
        </nav>
        <div hidden={visibleDesktopPanel !== "moves"}><MoveHistory moves={moves} /></div>
        {coachTips && <div hidden={visibleDesktopPanel !== "tips"}>
          <TipsPanel fen={fen} playerColor={playerColor} isPlayerTurn={isPlayerTurn} isGameOver={isGameOver} hintActive={Boolean(hint)} onHint={setHint} />
        </div>}
        <div hidden={visibleDesktopPanel !== "chat"}>
        <ChatBox
          messages={olderMessages ?? messages}
          onLoadOlder={loadOlder}
          onShowLatest={showLatest}
          isOlderPage={olderMessages !== null}
          canLoadOlder={olderAvailable && (olderMessages !== null || messages.length === 100)}
          isLoadingOlder={loadingOlder}
          historyError={historyError}
          historyExhausted={!olderAvailable}
          onSend={sendChat}
          message={chatDraft}
          onMessageChange={setChatDraft}
          isSending={chatSending}
          error={chatError}
          getAuthorLabel={(message) => playerNamesById[message.user_id] ?? resolvePlayerChatLabel(game, message.user_id)}
        />
        </div>
        </div>
        {!(isGameOver && summary) && <GameActionPanel
          isGameOver={isGameOver}
          {...(isGameOver ? resultActions : {})}
          onBack={() => navigate("/dashboard")}
          onHistory={() => navigate("/history")}
          canResign={canResign}
          canClaimDraw={canClaimDraw}
          claimBusy={claimBusy}
          onCheckClaim={handleCheckClaim}
          canOfferDraw={canOfferDraw}
          canRespondToDraw={canRespondToDraw}
          drawOfferMessage={hasPendingDrawOffer ? (isOwnDrawOffer ? "Draw offered. Waiting for your opponent." : `${playerNamesById[drawOfferByUserId] ?? "Opponent"} offered a draw.`) : noDrawClaim ? "No draw can be claimed in this position." : ""}
          onAcceptDraw={handleAcceptDraw}
          onDeclineDraw={handleDeclineDraw}
          onOfferDraw={handleOfferDraw}
          onResign={() => setConfirmResign(true)}
        />}
        {claimOptions && !noDrawClaim && <DrawClaimPanel options={claimOptions} selectedMove={claimMove} onSelect={setClaimMove} onClaim={handleClaimDraw} onCancel={closeClaim} busy={claimBusy} />}

      </aside>
    </section>
  );
}

function appendMove(current, move) {
  if (!move) return current;
  if (move.id && current.some((item) => item.id === move.id)) return current;
  if (
    move.move_number &&
    current.some((item) => item.move_number === move.move_number && item.move_uci === move.move_uci)
  ) {
    return current;
  }
  return [...current, move];
}

function resolveFen(source, fallback = STARTING_FEN) {
  return source?.current_fen ?? source?.fen ?? source?.fen_after_move ?? fallback;
}

function resolveMoves(source) {
  if (Array.isArray(source)) return source;
  if (Array.isArray(source?.moves)) return source.moves;
  return [];
}

function formatGameResult(game) {
  if (game?.status === "aborted") return "Game aborted.";
  if (game?.status === "resigned") {
    if (game.result === "white_wins_by_resignation") return "White wins by resignation.";
    if (game.result === "black_wins_by_resignation") return "Black wins by resignation.";
    return "A player resigned.";
  }
  if (game?.status === "white_win") return "White wins.";
  if (game?.status === "black_win") return "Black wins.";
  if (game?.status === "draw") {
    if (game.result === "draw_claimed_threefold") return "Draw claimed by threefold repetition.";
    if (game.result === "draw_claimed_fifty_move") return "Draw claimed under the 50-move rule.";
    return "Draw.";
  }
  return game?.result ?? "Game finished.";
}

function resolvePlayerColor(game, userId) {
  if (!game?.players || !userId) return null;
  const player = game.players.find((item) => Number(item.user_id) === Number(userId));
  return player?.color ?? null;
}

function buildPlayerNamesById(game) {
  if (!game?.players) return {};
  return Object.fromEntries(
    game.players
      .filter((player) => player?.user_id)
      .map((player) => [player.user_id, player.username ?? player.color ?? `Player ${player.user_id}`])
  );
}

function resolvePlayerChatLabel(game, userId) {
  if (!game?.players || !userId) return `#${userId}`;
  const player = game.players.find((item) => Number(item.user_id) === Number(userId));
  if (!player) return `#${userId}`;
  return player.username ?? player.color ?? `#${userId}`;
}

function buildPlayerSummary(game, currentUserId) {
  if (!game?.players) return [];

  const players = game.players.map((player) => ({
    user_id: player.user_id,
    isCurrentUser: Number(player.user_id) === Number(currentUserId),
    color: player.color,
    name: player.username ?? player.color ?? `Player ${player.user_id}`
  }));

  players.sort((left, right) => Number(right.isCurrentUser) - Number(left.isCurrentUser));
  return players;
}

function resolveBoardFeedback({ boardIsCurrent, currentUserId, error, isGameOver, isLoading, movePending, playerColor, socketStatus, turnColor }) {
  if (error) {
    return { message: error, tone: "error" };
  }
  if (isLoading) return null;
  if (!playerColor && currentUserId && !isLoading) {
    return { message: "This account is not one of the players in this game.", tone: "error" };
  }
  if (playerColor && socketStatus !== "connected" && !isGameOver) {
    return { message: "Waiting for live game connection...", tone: "muted" };
  }
  if (playerColor && !isGameOver && !boardIsCurrent) {
    return { message: "Synchronizing game...", tone: "muted" };
  }
  if (movePending) return { message: "Move sent. Waiting for confirmation...", tone: "muted" };
  if (playerColor && !isGameOver && turnColor && turnColor !== playerColor) {
    return { message: "Waiting for your opponent's move.", desktopMessage: `Waiting for ${turnColor === "white" ? "White" : "Black"}`, tone: "muted" };
  }
  if (playerColor && !isGameOver && turnColor === playerColor) return { message: "Your turn.", desktopMessage: "Your move", tone: "muted" };
  return null;
}

function getUserIdFromToken(token) {
  if (!token) return null;
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(window.atob(normalized));
    return decoded.sub ? Number(decoded.sub) : null;
  } catch {
    return null;
  }
}

// The name gets the space first; the side label stays short ("White"/"Black").
function BoardPlayer({ player, fallbackName, fallbackColor }) {
  const name = `${player?.name ?? fallbackName}${player?.isCurrentUser ? " (you)" : ""}`;
  return <div className="game-board-player">
    <strong className={(player?.color ?? fallbackColor) === "white" ? "is-white" : "is-black"} title={name}><span className="game-board-player-name">{name}</span></strong>
    <span className="game-board-player-side">{player?.color ?? ""}</span>
  </div>;
}
