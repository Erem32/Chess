// Guided experience checks with test-only API responses (no backend needed).
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const baseURL = process.env.CHESS_E2E_FRONTEND_URL;
const chromePath = process.env.CHROME_PATH;
if (!baseURL || !chromePath) throw new Error('Set CHESS_E2E_FRONTEND_URL and CHROME_PATH.');

const SAMPLE = require('./fixtures/sample-review.json');
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const lessons = [
  { id: 'lesson-pawn', fen: START, instruction: 'Pawn: Move the pawn from e2 to e4.', title: 'Pawn', topic_group: 'Basics', summary: 'Advance one or two squares', intro: 'Learn when a pawn can advance two squares.' },
  { id: 'lesson-knight', fen: START, instruction: 'Knight: Play Nc3 to bring a knight out.', title: 'Knight', topic_group: 'Basics', summary: 'The L-shaped jump' },
  { id: 'lesson-castle', fen: START, instruction: 'Castle.', title: 'Castling', topic_group: 'Special moves', summary: 'Tuck the king away' }
];

const OPENING_MOVES = [
  ['e2e4', 'e4', 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'],
  ['e7e5', 'e5', 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2'],
  ['g1f3', 'Nf3', 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2'],
  ['b8c6', 'Nc6', 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3']
].map(([move_uci, move_san, fen_after_move], index) => ({ id: index + 1, move_number: index + 1, move_uci, move_san, fen_after_move }));
const squareStyle = (page, square) => page.locator(`[data-square="${square}"]`).evaluate((element) => {
  const nodes = [element.parentElement, element, ...element.querySelectorAll('*')].filter(Boolean);
  return nodes.map((node) => node.getAttribute('style') ?? '').join(' ');
});
const activeGame = {
  id: 5, status: 'active', result: null, current_fen: OPENING_MOVES.at(-1).fen_after_move, turn_color: 'white', started_at: '2026-12-07T18:20:00', finished_at: null,
  players: [{ user_id: 7, username: 'newcomer', color: 'white', result: null }, { user_id: 8, username: 'Rival', color: 'black', result: null }]
};

const finishedGame = {
  id: 3, status: 'resigned', result: 'white_wins_by_resignation', current_fen: SAMPLE.moves.at(-1).fen_after_move, turn_color: 'white',
  started_at: '2026-12-07T18:20:00', finished_at: '2026-12-07T18:31:00',
  players: [{ user_id: 8, username: 'Rival', color: 'white', result: 'win' }, { user_id: 7, username: 'newcomer', color: 'black', result: 'loss' }]
};
const abortedGame = { id: 2, status: 'aborted', result: 'aborted', current_fen: START, turn_color: 'white', started_at: '2026-12-06T21:45:00', finished_at: '2026-12-06T21:46:00', players: finishedGame.players, analysis_summary: null };

const puzzles = [
  { id: 'puzzle-win-queen', fen: '7k/8/8/8/3q4/8/3R4/7K w - - 0 1', instruction: 'White to move: capture the queen.', level: 'Beginner', teaser: 'take what is left unprotected' },
  { id: 'puzzle-mate-one', fen: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1', instruction: 'White to move: find a checkmate in one.', level: 'Beginner', teaser: 'same idea, one step harder' },
  { id: 'puzzle-knight-fork', fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', instruction: 'White to move: use a knight fork.', level: 'Intermediate', teaser: 'look for two targets' }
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
    if (path === '/api/v1/games/3') return json(finishedGame);
    if (path === '/api/v1/games/3/moves') return json({ moves: SAMPLE.moves });
    if (path === '/api/v1/games/3/chat') return json({ messages: [] });
    if (path === '/api/v1/games/3/analysis') return json(SAMPLE.analysis);
    if (path === '/api/v1/games/3/analysis/practice/10/attempt') {
      const move = route.request().postDataJSON().move_uci;
      state.practice.push(move);
      return json(move === 'c6a5'
        ? { result: 'correct', fen: 'r1bqkb1r/ppp2ppp/8/n2Pp1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 1 6', feedback: 'Correct! Na5 is the better move. It attacks the bishop and keeps f7 safe.' }
        : { result: 'incorrect', fen: SAMPLE.moves[8].fen_after_move, feedback: 'That move does not solve the problem.' });
    }
    if (path === '/api/v1/games/3/analysis/practice/10/hint') return json({ square: 'c6', piece: 'knight' });
    if (path === '/api/v1/games/5') return json(activeGame);
    if (path === '/api/v1/games/5/moves') return json({ moves: OPENING_MOVES });
    if (path === '/api/v1/games/5/chat') return json({ messages: [] });
    if (path === '/api/v1/practice/exercises') return json(url.searchParams.get('kind') === 'lesson' ? lessons : puzzles);
    if (path === '/api/v1/practice/puzzles/puzzle-win-queen/hint') return json({ square: 'd2', piece: 'rook' });
    if (path === '/api/v1/practice/puzzles/puzzle-win-queen/attempt') return json({
      result: 'correct', complete: true, fen: '7k/8/8/8/3R4/8/8/7K b - - 0 1', player_fen: '7k/8/8/8/3R4/8/8/7K b - - 0 1', feedback: 'Correct! The rook captures the queen.',
      why_it_works: 'The queen was unprotected, so no black piece could take the rook back. Before you move, ask: is anything left hanging?', pattern: 'loose piece'
    });
    if (path === '/api/v1/practice/puzzles/puzzle-mate-one/solution') return json({ moves: ['Qf8#'], fen: '5Q1k/8/6K1/8/8/8/8/8 b - - 1 1', steps: [{ fen: puzzles[1].fen }, { fen: '5Q1k/8/6K1/8/8/8/8/8 b - - 1 1', move: 'Qf8#' }], why_it_works: null });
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
    const state = { completedGames: 0, history: [], hints: 0, practice: [] };
    const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
    await page.addInitScript(() => localStorage.setItem('access_token', 'test-token'));
    await page.route('**/api/v1/**', api(state));

    // First visit: the welcome modal; skipping it is remembered.
    await page.goto(`${baseURL}/dashboard`);
    const welcome = page.getByRole('dialog', { name: 'Welcome to szachy2.pl' });
    await welcome.getByText('Take a 60-second tour, or jump straight in.').waitFor();
    await welcome.getByRole('button', { name: 'I know chess, skip' }).click();
    await welcome.waitFor({ state: 'hidden' });
    await page.reload();
    await page.getByRole('heading', { name: 'Welcome, newcomer' }).waitFor();
    assert.equal(await welcome.count(), 0, 'the welcome modal never repeats');

    // A new player sees the start guide with the lesson step highlighted.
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
    assert.equal(await page.getByRole('button', { name: 'Basics · 2' }).getAttribute('aria-pressed'), 'false', 'all lessons are listed by default');
    await page.getByRole('button', { name: 'Special moves · 1' }).click();
    await page.getByRole('button', { name: 'Lesson 3: Castling' }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Lesson 1: Pawn' }).count(), 0, 'the chip filters the table');
    await page.getByRole('button', { name: 'Special moves · 1' }).click();
    await page.getByRole('button', { name: 'Lesson 1: Pawn' }).waitFor();
    await page.getByRole('link', { name: 'Lessons', exact: true }).waitFor();
    assert.equal(await page.getByRole('link', { name: 'Puzzles', exact: true }).getAttribute('aria-describedby'), 'study-tab-puzzles-subtitle');

    // Opening lesson 2 without finishing it turns the start card into "Continue".
    // Its instruction wraps notation in a glossary term.
    await page.getByRole('button', { name: 'Lesson 2: Knight' }).click();
    const term = page.getByRole('button', { name: 'Nc3' });
    await term.focus();
    const tip = page.getByRole('status').filter({ hasText: 'The first letter is the piece (none means pawn), then the square it lands on.' });
    await tip.waitFor();
    assert.equal(await tip.getByRole('link', { name: 'Open glossary' }).getAttribute('href'), '/glossary#notation');
    await page.keyboard.press('Escape');
    await tip.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'All lessons' }).click();
    await page.getByRole('complementary', { name: 'Continue' }).waitFor();

    // Puzzle 1: Why it works after solving, with hints counted, and Keep going.
    await page.goto(`${baseURL}/puzzles?puzzle=puzzle-win-queen`);
    await page.getByRole('button', { name: 'Hint' }).click();
    await page.getByText('Hint: consider the rook on d2.').waitFor();
    await move('d2', 'd4');
    const why = page.getByRole('region', { name: 'Why it works' });
    await why.getByText('is anything left hanging?').waitFor();
    await why.getByText('Pattern: loose piece').waitFor();
    await why.getByText('1 hint used').waitFor();
    const keep = page.getByRole('region', { name: 'Keep going' });
    await keep.getByRole('button', { name: /Find checkmate.*Beginner · same idea, one step harder/ }).waitFor();
    await keep.getByRole('button', { name: /Knight fork.*Intermediate · look for two targets/ }).click();
    await page.getByRole('heading', { name: 'Knight fork', level: 2 }).waitFor();
    // A revealed solution without an explanation shows no Why it works block.
    await page.goto(`${baseURL}/puzzles?puzzle=puzzle-mate-one`);
    await page.getByRole('button', { name: 'Reveal solution' }).click();
    await page.getByRole('region', { name: 'Solution replay' }).waitFor();
    assert.equal(await page.getByRole('region', { name: 'Why it works' }).count(), 0);

    // Progress shows on the guide; hiding it persists across sessions.
    await page.goto(`${baseURL}/dashboard`);
    await guide.getByText('2 of 3 done').waitFor();
    assert.match(await guide.locator('.start-guide-step').nth(2).getAttribute('class'), /is-current/);
    await guide.getByRole('button', { name: 'Hide this guide' }).click();
    await page.getByRole('heading', { name: 'Play online' }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: 'Play online' }).waitFor();
    assert.equal(await page.getByRole('region', { name: 'Start here' }).count(), 0);

    // Game room: first-game coach marks, then the Tips tab and board assists.
    await page.routeWebSocket(/\/ws\/games\//, (ws) => { ws.onMessage(() => {}); });
    await page.goto(`${baseURL}/games/5`);
    const coach = page.getByRole('dialog', { name: 'Tip 1 of 3' });
    await coach.waitFor();
    await page.locator('[data-square="f1"]').click();
    assert.match(await squareStyle(page, 'f1'), /0px 0px 0px 4px inset/, 'board input works while a coach mark is open');
    await coach.getByRole('button', { name: 'Got it' }).click();
    const second = page.getByRole('dialog', { name: 'Tip 2 of 3' });
    await second.getByText('Offer draw asks your opponent for a tie.', { exact: false }).waitFor();
    await second.getByRole('button', { name: 'Skip tips' }).click();
    assert.equal(await page.getByRole('dialog', { name: /Tip \d of 3/ }).count(), 0);
    await page.reload();
    await page.getByRole('button', { name: 'Tips', exact: true }).waitFor();
    assert.equal(await page.getByRole('dialog', { name: /Tip \d of 3/ }).count(), 0, 'skipped coach marks do not return');

    await page.getByRole('button', { name: 'Tips', exact: true }).click();
    const tips = page.getByRole('region', { name: 'Develop a bishop' });
    await tips.getByText('Opening tip · Move 3').waitFor();
    await tips.getByRole('button', { name: 'Show a hint' }).click();
    assert.match(await squareStyle(page, 'f1'), /211, 235, 145|d3eb91/, 'hint marks the bishop');
    await tips.getByRole('button', { name: 'Why?' }).click();
    assert.equal(await tips.getByRole('button', { name: 'Why?' }).getAttribute('aria-expanded'), 'true');
    await tips.getByText('Once the bishop leaves', { exact: false }).waitFor();

    await page.locator('[data-square="f1"]').click();
    await page.locator('[data-square="c4"] [style*="radial-gradient"]').first().waitFor();
    await tips.getByLabel('Show legal moves').uncheck();
    assert.equal(await page.locator('[data-square="c4"] [style*="radial-gradient"]').count(), 0, 'dots removed');
    await page.locator('[data-square="g1"]').click();
    await page.locator('[data-square="f1"]').click();
    assert.match(await squareStyle(page, 'f1'), /0px 0px 0px 4px inset/, 'selected piece is still outlined');

    await page.goto(`${baseURL}/settings`);
    await page.getByLabel('Coach tips').uncheck();
    await page.goto(`${baseURL}/games/5`);
    await page.getByRole('button', { name: 'Moves', exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Tips', exact: true }).count(), 0, 'Tips tab hidden when coach tips are off');

    // Phone: confirm move on a touch screen (auto-on for the first touch games), bottom sheet, sizes.
    const phone = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
    await phone.addInitScript(() => {
      localStorage.setItem('access_token', 'test-token');
      if (!localStorage.getItem('preferences:v1:user:7')) localStorage.setItem('preferences:v1:user:7', JSON.stringify({ coachMarksSeen: ['board', 'actions', 'tips'], tourSeen: true }));
    });
    const mobile = await phone.newPage();
    await mobile.route('**/api/v1/**', api(state));
    const sent = [];
    await mobile.routeWebSocket(/\/ws\/games\//, (ws) => { ws.onMessage((message) => sent.push(JSON.parse(message))); });
    await mobile.goto(`${baseURL}/games/5`);
    await mobile.getByText('Your turn.').waitFor();
    const sizes = await mobile.evaluate(() => ({
      square: document.querySelector('[data-square="a8"]').getBoundingClientRect().width,
      overflow: document.documentElement.scrollWidth - innerWidth
    }));
    assert.ok(sizes.square >= 46, `squares are ${sizes.square}px`);
    assert.equal(sizes.overflow, 0);
    for (const label of ['Moves', 'Chat', 'Tips', 'Game actions']) {
      const box = await mobile.getByRole('button', { name: label, exact: true }).boundingBox();
      assert.ok(box.height >= 48, `${label} is ${box.height}px high`);
    }
    await mobile.locator('[data-square="f1"]').tap();
    await mobile.locator('[data-square="c4"]').tap();
    const bar = mobile.getByRole('group', { name: 'Move to c4?' });
    await bar.getByText('bishop selected').waitFor();
    assert.equal(sent.filter((message) => message.type === 'move').length, 0, 'nothing is sent before confirming');
    await bar.getByRole('button', { name: 'Cancel' }).tap();
    assert.equal(await bar.count(), 0);
    await mobile.locator('[data-square="f1"]').tap();
    await mobile.locator('[data-square="c4"]').tap();
    await bar.getByRole('button', { name: 'Confirm Bc4' }).tap();
    await mobile.waitForTimeout(200);
    assert.deepEqual(sent.filter((message) => message.type === 'move').map((message) => message.payload.move_uci), ['f1c4']);
    assert.deepEqual(JSON.parse(await mobile.evaluate(() => localStorage.getItem('preferences:v1:user:7'))).touchGames, ['5']);

    await mobile.reload();
    await mobile.getByText('Your turn.').waitFor();
    await mobile.getByRole('button', { name: 'Game actions' }).tap();
    const sheet = mobile.getByRole('dialog', { name: 'Game actions' });
    await sheet.getByText('Ask your opponent to agree to a tie.').waitFor();
    await sheet.getByText('See whether the rules let you claim a draw now.').waitFor();
    await sheet.getByText('Ends the game. Your opponent wins. You can review it later.').waitFor();
    assert.notEqual(await mobile.evaluate(() => document.activeElement?.textContent ?? ''), 'Resign');
    assert.equal(await mobile.evaluate(() => document.activeElement?.id), 'game-actions-sheet-title');
    await sheet.getByRole('button', { name: 'Close' }).tap();
    await sheet.waitFor({ state: 'hidden' });

    // Choosing "off" in Settings sends touch moves at once.
    await mobile.goto(`${baseURL}/settings`);
    await mobile.getByLabel('Confirm moves on touch').check();
    await mobile.getByLabel('Confirm moves on touch').uncheck();
    await mobile.goto(`${baseURL}/games/5`);
    await mobile.getByText('Your turn.').waitFor();
    sent.length = 0;
    await mobile.locator('[data-square="f1"]').tap();
    await mobile.locator('[data-square="c4"]').tap();
    await mobile.waitForTimeout(200);
    assert.equal(await mobile.getByRole('group', { name: 'Move to c4?' }).count(), 0);
    assert.deepEqual(sent.filter((message) => message.type === 'move').map((message) => message.payload.move_uci), ['f1c4']);
    await phone.close();

    // Game over: summary, key moment and result actions; aborted games have none.
    await page.goto(`${baseURL}/games/3`);
    await page.getByRole('region', { name: 'Game summary' }).getByText('71%').waitFor();
    const keyMoment = page.getByRole('region', { name: '5… Nxd5 left f7 undefended' });
    await keyMoment.getByText("White's knight can jump to f7 and attack your queen and rook together.").waitFor();
    for (const label of ['Review game', 'Find new game', 'Back to dashboard', 'Game history']) await page.locator('.desktop-game-sidebar').getByRole('button', { name: label }).waitFor();
    await keyMoment.getByRole('button', { name: 'See what happened' }).click();
    await page.waitForURL('**/history/3/review?ply=10');

    // Review: classification marks, explanation, better move, keyboard navigation and Try it yourself.
    const explanation = page.getByRole('region', { name: '5… Nxd5 allows a fork' });
    await explanation.getByText('Mistake', { exact: true }).waitFor();
    await explanation.getByText('What happened.').waitFor();
    await explanation.getByText('5… Na5').waitFor();
    await page.getByText('Before move 5…').waitFor();
    assert.equal(await page.getByRole('button', { name: '5… Nxd5, mistake' }).getAttribute('aria-current'), 'step');
    assert.equal((await page.getByRole('button', { name: '1. e4, best' }).locator('.review-mark').innerText()).trim(), '!');
    assert.equal(await explanation.getByText('Engine line (Detailed)', { exact: false }).count(), 0);
    await explanation.getByRole('radio', { name: 'Detailed' }).click();
    await explanation.getByText('Engine line (Detailed): 5… Na5 6. Bb5+ c6 7. dxc6 bxc6 8. Be2 h6').waitFor();
    await explanation.getByRole('button', { name: 'Show better move' }).click();
    await page.getByText('After 5… Na5').waitFor();
    await page.keyboard.press('ArrowRight');
    await page.waitForURL('**/review?ply=11');
    await page.getByText('6. Nxf7: the best move in this position.').waitFor();
    await page.keyboard.press('ArrowLeft');
    await page.waitForURL('**/review?ply=10');
    await explanation.getByRole('button', { name: 'Try it yourself' }).click();
    await page.waitForURL('**/history/3/review/try?ply=10');
    await page.getByRole('heading', { name: 'Find a better move than 5… Nxd5' }).waitFor();
    await page.getByRole('button', { name: 'Hint' }).click();
    await page.getByText('Hint: consider the knight on c6.').waitFor();
    await move('f6', 'd5');
    await page.getByText('That move does not solve the problem.').waitFor();
    await page.waitForTimeout(400);
    await move('c6', 'a5');
    await page.getByText('Correct! Na5 is the better move.', { exact: false }).waitFor();
    assert.deepEqual(state.practice, ['f6d5', 'c6a5']);
    await page.getByRole('link', { name: 'Back to review' }).first().click();
    await page.waitForURL('**/history/3/review?ply=10');
    await explanation.waitFor();

    // History: accuracy, findings chips, review buttons, latest-game sentence and insights.
    state.history = [{ ...finishedGame, analysis_summary: SAMPLE.analysis.summary }, abortedGame];
    await page.goto(`${baseURL}/history`);
    await page.getByText('One key moment found: your knight left f7 unprotected on move 5.').filter({ visible: true }).waitFor();
    const row3 = page.locator('.history-row').filter({ has: page.getByRole('link', { name: 'Open game 3' }) });
    await row3.getByText('71%').waitFor();
    await row3.getByText('1 mistake').waitFor();
    assert.equal(await page.getByRole('link', { name: 'Review game 3' }).getAttribute('href'), '/history/3/review');
    const row2 = page.locator('.history-row').filter({ has: page.getByRole('link', { name: 'Open game 2' }) });
    assert.equal(await row2.getByRole('link', { name: /Review/ }).count(), 0, 'aborted games have no Review button');
    await page.getByRole('region', { name: 'Your progress' }).waitFor();
    const focus = page.getByRole('region', { name: 'Focus next' });
    assert.equal(await focus.getByRole('link', { name: /Puzzle: Knight fork/ }).getAttribute('href'), '/puzzles?puzzle=puzzle-knight-fork');
    assert.equal(await focus.getByRole('link').count(), 2);

    // Aborted games show no summary cards after the game.
    await page.route('**/api/v1/games/2', (route) => route.fulfill({ json: abortedGame }));
    await page.route('**/api/v1/games/2/moves', (route) => route.fulfill({ json: { moves: [] } }));
    await page.route('**/api/v1/games/2/chat', (route) => route.fulfill({ json: { messages: [] } }));
    await page.goto(`${baseURL}/games/2`);
    await page.getByText('Game aborted.').filter({ visible: true }).waitFor();
    assert.equal(await page.getByRole('region', { name: 'Game summary' }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Review game' }).count(), 0);

    // Help menu: replay the four-step tour (Esc ends it) and open the glossary.
    await page.goto(`${baseURL}/history`);
    await page.locator('.nav-account summary').click();
    const menu = page.locator('.nav-account-menu');
    assert.deepEqual(await menu.locator('a, button').allInnerTexts(), ['Settings', 'Replay the tour', 'Chess glossary', 'Log out']);
    await menu.getByRole('button', { name: 'Replay the tour' }).click();
    await page.waitForURL('**/dashboard');
    for (const [index, title] of ['Study room', 'Find a game', 'History', 'Settings'].entries()) {
      const stepDialog = page.getByRole('dialog', { name: title });
      await stepDialog.getByText(`Step ${index + 1} of 4`).waitFor();
      if (index < 3) await stepDialog.getByRole('button', { name: 'Next' }).click();
    }
    await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Back' }).click();
    await page.getByRole('dialog', { name: 'History' }).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog', { name: 'History' }).count(), 0);
    await page.locator('.nav-account summary').click();
    await menu.getByRole('link', { name: 'Chess glossary' }).click();
    await page.getByRole('heading', { name: 'Chess glossary' }).waitFor();
    for (const heading of ['Pieces', 'Notation', 'Check and checkmate', 'Castling', 'En passant', 'Promotion']) await page.getByRole('heading', { name: heading }).waitFor();

    // Returning players with completed games never see the guide.
    await page.evaluate(() => localStorage.clear());
    await page.evaluate(() => localStorage.setItem('access_token', 'test-token'));
    state.completedGames = 4;
    await page.goto(`${baseURL}/dashboard`);
    await page.getByRole('heading', { name: 'Play overview' }).waitFor();
    assert.equal(await page.getByRole('region', { name: 'Start here' }).count(), 0);

    console.log('Guided experience browser test passed.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
