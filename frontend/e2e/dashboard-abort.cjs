// Exercise confirmation behavior with test-only API responses.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const baseURL = process.env.CHESS_E2E_FRONTEND_URL;
const chromePath = process.env.CHROME_PATH;
if (!baseURL || !chromePath) throw new Error('Set CHESS_E2E_FRONTEND_URL and CHROME_PATH.');

(async () => {
  const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    let aborts = 0;
    await page.addInitScript(() => localStorage.setItem('access_token', 'test-token'));
    await page.route('**/api/v1/**', (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/api/v1/users/me') return route.fulfill({ json: { id: 1, username: 'Test' } });
      if (path === '/api/v1/users/me/stats') return route.fulfill({ json: { games_played: 0 } });
      if (path === '/api/v1/games/my-active') return route.fulfill({ json: { id: 3, turn_color: 'white', current_fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', players: [{ user_id: 1, color: 'white' }] } });
      if (path === '/api/v1/games/3/moves') return route.fulfill({ json: { moves: [{ move_number: 1, move_san: 'e4', fen_after_move: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1' }] } });
      if (path === '/api/v1/matchmaking/status') return route.fulfill({ json: { status: 'idle' } });
      if (path === '/api/v1/games/my-history') return route.fulfill({ json: { games: [], next_before_id: null } });
      if (path === '/api/v1/games/my-active/abort') { aborts += 1; return route.fulfill({ json: { games: [] } }); }
      return route.fulfill({ status: 404 });
    });
    await page.goto(`${baseURL}/dashboard`);
    await page.getByRole('button', { name: 'Resume game' }).waitFor();
    await page.getByText('Active game #3 · You play White').waitFor();
    await page.locator('.dashboard-last-move').getByText('1. e4').waitFor();
    await page.getByText('Game actions', { exact: true }).click();
    await page.getByRole('button', { name: 'Abort game', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Abort this game?' });
    await dialog.waitFor();
    await page.keyboard.press('Escape');
    assert.equal(aborts, 0);
    await page.getByText('Game actions', { exact: true }).click();
    await page.getByRole('button', { name: 'Abort game', exact: true }).click();
    await dialog.getByRole('button', { name: 'Abort game' }).click();
    await page.getByText('No active game to abort').waitFor();
    assert.equal(aborts, 1);
    console.log('Abort confirmation passed.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
