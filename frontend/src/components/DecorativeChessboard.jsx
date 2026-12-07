import ChessBoard from "./ChessBoard.jsx";

const STARTING_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export default function DecorativeChessboard() {
  return <div className="decorative-chessboard" aria-hidden="true" inert>
    <ChessBoard boardId="decorative-board" fen={STARTING_FEN} palette="study" playPieces hideNotation playerColor="white" isInteractive={false} />
  </div>;
}
