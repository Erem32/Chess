import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard, defaultPieces } from "react-chessboard";

import { useSettings } from "../context/SettingsContext.jsx";
import { legalMovesFrom, moveChoices } from "./boardMoves.js";
import "./ChessBoard.css";

const FIREFOX_SAFE_PIECES = Object.fromEntries(
  Object.entries(defaultPieces).map(([pieceType, renderPiece]) => [
    pieceType,
    (props = {}) =>
      renderPiece({
        ...props,
        fill: pieceType.startsWith("w") ? "#f8fafc" : "#111827",
        svgStyle: {
          display: "block",
          filter: pieceType.startsWith("w")
            ? "drop-shadow(0 0 1px rgba(15, 23, 42, 0.9))"
            : "drop-shadow(0 1px 1px rgba(248, 250, 252, 0.15))",
          overflow: "visible",
          ...(props.svgStyle ?? {})
        }
      })
  ])
);

const PLAY_PIECES = Object.fromEntries(
  Object.entries(defaultPieces).map(([pieceType, renderPiece]) => [pieceType, (props = {}) =>
    renderPiece({
      ...props,
      fill: pieceType.startsWith("w") ? "#f5f7df" : "#193f31",
      svgStyle: { display: "block", overflow: "visible", ...(props.svgStyle ?? {}) }
    })])
);

export default function ChessBoard({ fen, onMove, playerColor, isInteractive = true, onInvalidAttempt, palette = "classic", outerCoordinates = false, lastMove = null, playPieces = false, hideNotation = false, boardId = "game-board", assistSquare = null, markedSquares = null, arrows = null, onSelectionChange }) {
  const { showLegalMoves } = useSettings();
  const boardRef = useRef(null);
  const [desktopCoordinates, setDesktopCoordinates] = useState(() => outerCoordinates && window.matchMedia("(min-width: 1101px)").matches);
  useEffect(() => {
    if (!outerCoordinates) return undefined;
    const media = window.matchMedia("(min-width: 1101px)");
    const update = () => setDesktopCoordinates(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [outerCoordinates]);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [promotion, setPromotion] = useState(null);
  const isChoosingPromotion = Boolean(promotion && promotion.fen === fen && promotion.playerColor === playerColor && isInteractive);
  const boardInteractive = isInteractive && !isChoosingPromotion;
  const legalMoves = legalMovesFrom(fen, selectedSquare, playerColor, boardInteractive);
  const squareStyles = {};
  if (/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(lastMove ?? "")) {
    for (const square of [lastMove.slice(0, 2), lastMove.slice(2, 4)]) squareStyles[square] = { backgroundColor: "#d8df86" };
  }
  // Help after repeated wrong tries: outline a piece and dot its legal squares.
  if (assistSquare && !selectedSquare) {
    for (const [square, style] of Object.entries(buildSquareStyles(fen, assistSquare, legalMovesFrom(fen, assistSquare, playerColor, boardInteractive)))) {
      squareStyles[square] = { ...squareStyles[square], ...style };
    }
  }
  // The selected piece is always outlined; dots follow the legal-move preference.
  for (const [square, style] of Object.entries(buildSquareStyles(fen, selectedSquare, showLegalMoves ? legalMoves : []))) {
    squareStyles[square] = { ...squareStyles[square], ...style };
  }
  for (const [square, kind] of Object.entries(markedSquares ?? {})) {
    if (/^[a-h][1-8]$/.test(square)) squareStyles[square] = { ...squareStyles[square], ...MARKED_SQUARE_STYLES[kind] };
  }

  useEffect(() => { onSelectionChange?.(selectedSquare); }, [onSelectionChange, selectedSquare]);

  useEffect(() => {
    setSelectedSquare(null);
    setPromotion(null);
  }, [fen, playerColor, isInteractive]);

  function tryMove(sourceSquare, targetSquare) {
    const choices = moveChoices(fen, sourceSquare, targetSquare, playerColor, boardInteractive);
    if (choices.length === 0) {
      if (onInvalidAttempt && boardInteractive && sourceSquare !== targetSquare &&
          /^[a-h][1-8]$/.test(sourceSquare ?? "") && /^[a-h][1-8]$/.test(targetSquare ?? "")) {
        const piece = new Chess(fen).get(sourceSquare);
        const expectedColor = playerColor === "white" ? "w" : playerColor === "black" ? "b" : null;
        if (piece && expectedColor && piece.color === expectedColor) {
          onInvalidAttempt({ sourceSquare, targetSquare });
        }
      }
      return;
    }
    setSelectedSquare(null);
    if (choices.length > 1) {
      setPromotion({ fen, playerColor, choices });
    } else {
      onMove(choices[0]);
    }
  }

  function choosePromotion(piece) {
    if (!isChoosingPromotion) return;
    const move = promotion.choices.find((choice) => choice.endsWith(piece));
    if (!move) return;
    setPromotion(null);
    onMove(move);
  }

  function cancelPromotion() {
    setPromotion(null);
    boardRef.current?.focus();
  }

  function handleSquareSelection(square, pieceType = null) {
    if (!square || !boardInteractive || !isOwnPiece(pieceType, playerColor)) {
      setSelectedSquare(null);
      return;
    }

    setSelectedSquare((current) => (current === square ? null : square));
  }

  function handleSquareClick(square, pieceType = null) {
    if (!boardInteractive || !square) return;

    const matchingMove = legalMoves.find((move) => move.to === square);
    if (selectedSquare && matchingMove) {
      tryMove(selectedSquare, square);
      return;
    }

    if (isOwnPiece(pieceType, playerColor)) {
      handleSquareSelection(square, pieceType);
      return;
    }

    if (selectedSquare) tryMove(selectedSquare, square);
    setSelectedSquare(null);
  }

  return (
    <>
    <div className="board-wrap" ref={boardRef} tabIndex={-1}>
      <Chessboard
        options={{
          id: boardId,
          position: fen,
          showNotation: !desktopCoordinates && !hideNotation,
          pieces: playPieces ? PLAY_PIECES : FIREFOX_SAFE_PIECES,
          ...(palette === "study" ? { lightSquareStyle: { backgroundColor: "#edf0d5" }, darkSquareStyle: { backgroundColor: "#91ae89" } } : {}),
          boardOrientation: playerColor === "black" ? "black" : "white",
          allowDragging: boardInteractive,
          squareStyles,
          ...(arrows ? { arrows, allowDrawingArrows: false, clearArrowsOnPositionChange: false, arrowOptions: ARROW_OPTIONS } : {}),
          canDragPiece: ({ piece }) => {
            if (!boardInteractive || !playerColor || !piece?.pieceType) return false;
            const expectedPrefix = playerColor === "white" ? "w" : "b";
            return piece.pieceType.startsWith(expectedPrefix);
          },
          onSquareClick: ({ piece, square }) => {
            handleSquareClick(square, piece?.pieceType ?? null);
          },
          onPieceDrop: ({ sourceSquare, targetSquare }) => {
            tryMove(sourceSquare, targetSquare);
            return false;
          }
        }}
      />
      {desktopCoordinates && <>
        <div className="board-coordinate-ranks" aria-hidden="true">{(playerColor === "black" ? "12345678" : "87654321").split("").map((rank) => <span key={rank}>{rank}</span>)}</div>
        <div className="board-coordinate-files" aria-hidden="true">{(playerColor === "black" ? "hgfedcba" : "abcdefgh").split("").map((file) => <span key={file}>{file}</span>)}</div>
      </>}
      {isChoosingPromotion && (
        <section className="promotion-picker" role="group" aria-labelledby="promotion-title" onKeyDown={(event) => {
          if (event.key === "Escape") cancelPromotion();
        }}>
          <h2 id="promotion-title">Choose a piece for promotion</h2>
          <div className="promotion-picker-actions">
            {[["q", "Queen"], ["r", "Rook"], ["b", "Bishop"], ["n", "Knight"]].map(([piece, label], index) => (
              <button key={piece} type="button" autoFocus={index === 0} onClick={() => choosePromotion(piece)}>
                {label}
              </button>
            ))}
            <button type="button" className="secondary-button" onClick={cancelPromotion}>Cancel</button>
          </div>
        </section>
      )}
    </div>
    </>
  );
}

function isOwnPiece(pieceType, playerColor) {
  if (!pieceType || !playerColor) return false;
  const expectedPrefix = playerColor === "white" ? "w" : "b";
  return pieceType.startsWith(expectedPrefix);
}

const SELECTED_OUTLINE = "inset 0 0 0 4px #193f31";
const MARKED_SQUARE_STYLES = {
  hint: { boxShadow: "inset 0 0 0 4px #193f31, inset 0 0 0 7px #d3eb91" },
  target: { backgroundColor: "#d8df86", boxShadow: SELECTED_OUTLINE },
  from: { backgroundColor: "#d8df86" }
};
const ARROW_OPTIONS = {
  color: "#c8553d", secondaryColor: "#4f9a3c", tertiaryColor: "#193f31",
  arrowLengthReducerDenominator: 8, sameTargetArrowLengthReducerDenominator: 4, arrowWidthDenominator: 6,
  activeArrowWidthMultiplier: 0.9, opacity: 0.85, activeOpacity: 0.6, arrowStartOffset: 0
};

function buildSquareStyles(fen, selectedSquare, legalMoves) {
  if (!selectedSquare) return {};

  const styles = { [selectedSquare]: { boxShadow: SELECTED_OUTLINE } };

  for (const move of legalMoves) {
    const squareColor = "rgba(25, 63, 49, 0.32)";
    const ringColor = "rgba(25, 63, 49, 0.45)";

    styles[move.to] = move.captured
      ? {
          boxShadow: `inset 0 0 0 4px ${ringColor}`
        }
      : {
          backgroundImage: `radial-gradient(circle, ${squareColor} 0%, ${squareColor} 15%, transparent 16.5%)`,
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat"
        };
  }

  return styles;
}
