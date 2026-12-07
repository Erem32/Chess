// Guided experience checks with test-only API responses (no backend needed).
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const baseURL = process.env.CHESS_E2E_FRONTEND_URL;
const chromePath = process.env.CHROME_PATH;
if (!baseURL || !chromePath) throw new Error('Set CHESS_E2E_FRONTEND_URL and CHROME_PATH.');

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const lessons = [
  { id: 'lesson-pawn', fen: START, instruction: 'Pawn: Move the pawn from e2 to e4.', title: 'Pawn', topic_group: 'Basics', summary: 'Advance one or two squares', intro: 'Learn when a pawn can advance two squares.' },
  { id: 'lesson-knight', fen: START, instruction: 'Knight: Move a knight.', title: 'Knight', topic_group: 'Basics', summary: 'The L-shaped jump' },
  { id: 'lesson-castle', fen: START, instruction: 'Castle.', title: 'Castling', topic_group: 'Special moves', summary: 'Tuck the king away' }
];

function api(state) {
  return (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const json = (body) => route.fulfill({ json: body });
    if (path === '/api/v1/users/me') return json({ id: 7, username: 'newcomer' });
    if (path === '/api/v1/users/me/stats') return json({ games_played: state.completedGames, wins: 0, losses: 0, draws: 0 });
    if (path === '/api/v1/games/my-active') return route.fulfill({ status: 204 });
    if (path === '/api/v1/games/my-history') return json({ games: state.history, next_before_id: null });
    if (path === '/api/v1/matchmaking/status') return json({ status: 'idle' });
    if (path === '/api/v1/practice/exercises') return json(url.searchParams.get('kind') === 'lesson' ? lessons : []);
    if (path === '/api/v1/practice/exercises/lesson-pawn/attempt') {
      const move = route.request().postDataJSON().move_uci;
      return json(move === 'e2e4' ? { result: 'correct', fen: AFTER_E4, feedback: 'Correct!' } : { result: 'incorrect', fen: START, feedback: null });
    }
    if (path === '/api/v1/practice/lessons/lesson-pawn/hint') { state.hints += 1; return json({ square: 'e2', piece: 'pawn' }); }
    if (path === '/api/v1/practice/lessons/lesson-pawn/solution') return json({ move_uci: 'e2e4', fen: AFTER_E4 });
    return route.fulfill({ status: 404, json: { detail: 'Not mocked' } });
  };
}

(async () => {
  const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox'] });
  try {
    const state = { completedGames: 0, history: [], hints: 0 };
    const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
    await page.addInitScript(() => localStorage.setItem('access_token', 'test-token'));
    await page.route('**/api/v1/**', api(state));

    // A new player sees the start guide with the lesson step highlighted.
    await page.goto(`${baseURL}/dashboard`);
    const guide = page.getByRole('region', { name: 'Start here' });
    await guide.waitFor();
    await page.getByRole('heading', { name: 'Welcome, newcomer' }).waitFor();
    await guide.getByText('0 of 3 done').waitFor();
    assert.match(await guide.locator('.start-guide-step').first().getAttribute('class'), /is-current/);
    await page.getByRole('button', { name: 'Open lessons' }).getByText('Start here').waitFor();

    // Step 1 opens lesson 1; two wrong tries light up the pawn, a third offers the solution.
    await guide.getByRole('button', { name: 'Start lesson' }).click();
    await page.waitForURL('**/lessons?lesson=lesson-pawn');
    await page.getByRole('heading', { name: 'Pawn', level: 2 }).waitFor();
    const move = async (from, to) => { await page.locator(`[data-square="${from}"]`).click(); await page.locator(`[data-square="${to}"]`).click(); };
    await move('e2', 'e3');
    await page.getByText('Not quite. Try another move.').waitFor();
    assert.equal(await page.getByRole('button', { name: 'Show solution' }).count(), 0);
    await move('d2', 'd3');
    await page.getByText("The pawn's legal squares are marked on the board.").waitFor();
    assert.equal(state.hints, 1);
    assert.ok(await page.locator('[data-square="e4"] [style*="radial-gradient"]').count() > 0, 'legal squares of the target piece are dotted');
    assert.equal(await page.getByRole('button', { name: 'Show solution' }).count(), 0);
    await move('a2', 'a3');
    await page.getByRole('button', { name: 'Show solution' }).click();
    await page.getByText(/Solution: e2e4/).waitFor();
    await page.getByRole('button', { name: 'Retry' }).click();
    assert.equal(await page.getByRole('button', { name: 'Show solution' }).count(), 0, 'retry starts a fresh attempt');
    await page.waitForTimeout(500); // let the board animate back to the start position
    await move('e2', 'e4');
    await page.getByText('Correct!', { exact: true }).waitFor();

    // The library reflects progress: Start here moves to lesson 2 and the count updates.
    await page.getByRole('button', { name: 'All lessons' }).click();
    await page.getByText('1 of 3 done').waitFor();
    const startCard = page.getByRole('complementary', { name: 'Start here' });
    await startCard.getByRole('heading', { name: 'Knight' }).waitFor();
    await page.getByRole('button', { name: 'Lesson 2: Knight' }).getByText('Start here').waitFor();
    assert.equal(await page.getByRole('button', { name: 'Basics · 2' }).getAttribute('aria-pressed'), 'true');
    await page.getByRole('button', { name: 'Basics · 2' }).click();
    await page.getByRole('button', { name: 'Lesson 3: Castling' }).waitFor();
    await page.getByRole('link', { name: 'Lessons', exact: true }).waitFor();
    assert.equal(await page.getByRole('link', { name: 'Puzzles', exact: true }).getAttribute('aria-describedby'), 'study-tab-puzzles-subtitle');

    // Opening lesson 2 without finishing it turns the start card into "Continue".
    await page.getByRole('button', { name: 'Lesson 2: Knight' }).click();
    await page.getByRole('button', { name: 'All lessons' }).click();
    await page.getByRole('complementary', { name: 'Continue' }).waitFor();

    // Progress shows on the guide; hiding it persists across sessions.
    await page.goto(`${baseURL}/dashboard`);
    await guide.getByText('1 of 3 done').waitFor();
    assert.match(await guide.locator('.start-guide-step').nth(1).getAttribute('class'), /is-current/);
    await guide.getByRole('button', { name: 'Hide this guide' }).click();
    await page.getByRole('heading', { name: 'Play online' }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: 'Play online' }).waitFor();
    assert.equal(await page.getByRole('region', { name: 'Start here' }).count(), 0);

    // Returning players with completed games never see the guide.
    await page.evaluate(() => localStorage.clear());
    await page.evaluate(() => localStorage.setItem('access_token', 'test-token'));
    state.completedGames = 4;
    await page.reload();
    await page.getByRole('heading', { name: 'Play overview' }).waitFor();
    assert.equal(await page.getByRole('region', { name: 'Start here' }).count(), 0);

    console.log('Guided experience browser test passed.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
