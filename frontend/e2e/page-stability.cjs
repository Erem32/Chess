// Check desktop route alignment and catalogue loading with isolated API responses.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const baseURL = process.env.CHESS_E2E_FRONTEND_URL;
const chromePath = process.env.CHROME_PATH;
if (!baseURL || !chromePath) throw new Error('Set CHESS_E2E_FRONTEND_URL and CHROME_PATH.');
(async () => {
  const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: Number(process.env.CHESS_TEST_WIDTH || 1440), height: Number(process.env.CHESS_TEST_HEIGHT || 900) } });
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const item = { id: 'item', title: 'Example', instruction: 'Example: Make a move', fen, category: 'Practice', line: 'Main line', introduction: 'Example', ideas: [], steps: [{ fen, move: null, explanation: 'Start' }, { fen, move: 'e4', explanation: 'Move' }] };
    await page.addInitScript(() => localStorage.setItem('access_token', 'test-token'));
    let release, blocker;
    await page.route('**/api/v1/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/api/v1/users/me') return route.fulfill({ json: { id: 1, username: 'learner' } });
      if (path === '/api/v1/users/me/stats') return route.fulfill({ json: { games_played: 0 } });
      if (path === '/api/v1/games/my-active') return route.fulfill({ status: 204 });
      if (path === '/api/v1/games/my-history') return route.fulfill({ json: { games: [], next_before_id: null } });
      if (path === '/api/v1/matchmaking/status') return route.fulfill({ json: { status: 'idle' } });
      if (['/api/v1/practice/exercises', '/api/v1/teaching-examples', '/api/v1/opening/catalog'].includes(path)) {
        if (blocker) await blocker;
        return route.fulfill({ json: [item] });
      }
      return route.fulfill({ status: 404 });
    });
    const frames = [];
    for (const route of ['dashboard', 'puzzles', 'lessons', 'opening', 'examples', 'history', 'settings']) {
      blocker = ['puzzles', 'lessons', 'opening', 'examples'].includes(route) ? new Promise((resolve) => { release = resolve; }) : null;
      await page.goto(`${baseURL}/${route}`);
      const heading = page.locator('.study-header h1');
      await heading.waitFor();
      const box = await heading.boundingBox();
      frames.push({ route, x: box.x, y: box.y });
      if (blocker) {
        const placeholder = page.locator('.loading-catalog');
        await placeholder.waitFor();
        const before = await placeholder.boundingBox();
        release(); blocker = null;
        const content = page.locator('.featured-catalog-layout:not(.loading-catalog)');
        await content.waitFor();
        const after = await content.boundingBox();
        for (const key of ['x', 'y', 'width', 'height']) assert.ok(Math.abs(before[key] - after[key]) < 2, `${route} ${key} shifted ${before[key]} -> ${after[key]}`);
      }
    }
    for (const frame of frames) assert.ok(Math.abs(frame.x - frames[0].x) < 2 && Math.abs(frame.y - frames[0].y) < 2, JSON.stringify(frames));
    console.log('Desktop page frames and catalogue loading transitions are stable.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
