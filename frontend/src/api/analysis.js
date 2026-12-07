import { apiRequest } from "./client.js";

// Game review analysis. With ANALYSIS_MODE=mock the backend serves sample
// values from a stub provider, not engine output (see `mode`).
export function getGameAnalysis(gameId) {
  return apiRequest(`/api/v1/games/${gameId}/analysis`);
}

export function submitBetterMove(gameId, ply, moveUci) {
  return apiRequest(`/api/v1/games/${gameId}/analysis/practice/${ply}/attempt`, { method: "POST", body: JSON.stringify({ move_uci: moveUci }) });
}

export function getBetterMoveHint(gameId, ply) {
  return apiRequest(`/api/v1/games/${gameId}/analysis/practice/${ply}/hint`);
}

export function getBetterMoveSolution(gameId, ply) {
  return apiRequest(`/api/v1/games/${gameId}/analysis/practice/${ply}/solution`);
}
