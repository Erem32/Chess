import ChessBoard from "./ChessBoard.jsx";

export default function AuthArtwork() {
  return <aside className="auth-artwork" aria-hidden="true">
    <span>szachy2.pl</span>
    <div className="auth-artwork-board" inert><ChessBoard boardId="auth-board" palette="study" playPieces hideNotation
      fen="r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 3" playerColor="white" isInteractive={false} /></div>
  </aside>;
}
