const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const baseURL = process.env.CHESS_E2E_FRONTEND_URL;
const chromePath = process.env.CHROME_PATH;
if (!baseURL || !chromePath) throw new Error('Set CHESS_E2E_FRONTEND_URL and CHROME_PATH.');

(async () => {
  const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => localStorage.setItem('access_token', 'test-token'));
    let waiting = false;
    let activeGame = null;
    const games = Array.from({ length: 5 }, (_, index) => ({ id: index + 1, status: 'aborted', players: [] }));
    await page.route('**/api/v1/**', (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/api/v1/users/me') return route.fulfill({ json: { id: 1, username: 'learner' } });
      if (path === '/api/v1/users/me/stats') return route.fulfill({ json: { games_played: 10, wins: 4, losses: 3, draws: 3 } });
      if (path === '/api/v1/games/my-active') return activeGame ? route.fulfill({ json: activeGame }) : route.fulfill({ status: 204 });
      if (path === '/api/v1/games/my-history') return route.fulfill({ json: { games, next_before_id: null } });
      if (path === '/api/v1/matchmaking/status') return route.fulfill({ json: { status: waiting ? 'waiting' : 'idle' } });
      return route.fulfill({ status: 404 });
    });
    for (const viewport of [{ width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 768, height: 768 }, { width: 390, height: 844 }, { width: 390, height: 700 }, { width: 320, height: 700 }, { width: 390, height: 640 }, { width: 320, height: 568 }, { width: 1280, height: 650 }]) {
      await page.setViewportSize(viewport);
      await page.goto(`${baseURL}/dashboard`);
      await page.getByText('Game #1').waitFor();
      const shortScreen = viewport.width <= 820 && viewport.height <= 620;
      if (!shortScreen) assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), `page overflows at ${JSON.stringify(viewport)}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'page overflows horizontally');
      for (const label of ['Play online', 'Study room', 'Your record', 'Recent games']) {
        const target = page.getByRole('heading', { name: label });
        if (shortScreen) await target.scrollIntoViewIfNeeded();
        const box = await target.boundingBox();
        assert.ok(box && box.y >= -1 && box.y + box.height <= viewport.height + 1, `${label} outside ${JSON.stringify(viewport)}`);
      }
      for (const label of ['Join matchmaking', 'Open lessons', 'Open puzzles', 'Open opening', 'Open examples', 'View history']) {
        const target = page.getByRole('button', { name: label, exact: true });
        if (shortScreen) await target.scrollIntoViewIfNeeded();
        const box = await target.boundingBox();
        assert.ok(box && box.y >= -1 && box.y + box.height <= viewport.height + 1, `${label} outside ${JSON.stringify(viewport)}`);
      }
      const list = page.locator('.latest-games-list');
      const dimensions = await list.evaluate((element) => ({ scrollHeight: element.scrollHeight, clientHeight: element.clientHeight }));
      if (dimensions.scrollHeight > dimensions.clientHeight) {
        await list.evaluate((element) => { element.scrollTop = element.scrollHeight; });
        assert.ok(await list.evaluate((element) => element.scrollTop > 0), 'recent games should remain reachable');
      }
    }
    waiting = true;
    for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 568 }]) {
      await page.setViewportSize(viewport);
      await page.reload();
      await page.getByRole('button', { name: 'Leave queue' }).waitFor();
      assert.ok(await page.getByText('Searching for another player', { exact: true }).isVisible(), 'searching status should remain visible');
      if (viewport.height > 620) assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), 'waiting state overflows');
      for (const label of ['Leave queue', 'View history']) {
        const target = page.getByRole('button', { name: label, exact: true });
        if (viewport.height <= 620) await target.scrollIntoViewIfNeeded();
        const box = await target.boundingBox();
        assert.ok(box && box.y >= -1 && box.y + box.height <= viewport.height + 1, `${label} outside waiting view`);
      }
    }
    waiting = false;
    activeGame = { id: 42, turn_color: 'white', current_fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', players: [{ user_id: 1, color: 'white' }] };
    await page.evaluate(() => sessionStorage.removeItem("matchmaking_pending"));
    await page.reload();
    await page.getByRole('button', { name: 'Resume game' }).waitFor();
    await page.getByText('Active game #42 · You play White').waitFor({ state: 'attached' });
    await page.getByText('Game actions', { exact: true }).click();
    for (const label of ['Resume game', 'Abort game', 'View history']) {
      const target = page.getByRole('button', { name: label, exact: true });
      await target.scrollIntoViewIfNeeded();
      const box = await target.boundingBox();
      assert.ok(box && box.y >= -1 && box.y + box.height <= 569, `${label} outside active-game view`);
    }
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByText('Position when loaded').waitFor();
    assert.equal(await page.locator('.dashboard-position-preview [data-square]').count(), 64);
    assert.equal(await page.locator('.dashboard-position-preview #game-board-square-e2 [role=button]').getAttribute('aria-disabled'), 'true');
    console.log('Dashboard layout fits tested viewports.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
