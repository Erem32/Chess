// Run only against a disposable backend and database: this registers two users.
const { chromium } = require('playwright-core');
const { skipFirstRunHelp } = require('./onboarding.cjs');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const baseURL = process.env.CHESS_E2E_FRONTEND_URL;
const chromePath = process.env.CHROME_PATH;
if (process.env.CHESS_E2E_ALLOW_REGISTRATION !== '1' || !baseURL || !chromePath) {
  throw new Error('Set CHESS_E2E_ALLOW_REGISTRATION=1, CHESS_E2E_FRONTEND_URL, and CHROME_PATH for a disposable environment.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox'] });
  const contexts = [];
  const suffix = randomBytes(5).toString('hex');
  try {
    async function register(name) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: true });
      contexts.push(context);
      await context.addInitScript(() => {
        const NativeWebSocket = window.WebSocket;
        window.__socketCount = 0;
        window.WebSocket = class extends NativeWebSocket {
          set onmessage(handler) {
            super.onmessage = (event) => {
              const data = JSON.parse(event.data);
              if (window.__delayMove && data.type === 'game_state' && data.payload?.move) {
                window.__delayMove = false;
                setTimeout(() => handler.call(this, event), 700);
              } else handler.call(this, event);
            };
          }
          send(message) {
            if (window.__rejectMove && JSON.parse(message).type === 'move') {
              window.__rejectMove = false;
              setTimeout(() => this.dispatchEvent(new MessageEvent('message', {
                data: JSON.stringify({ type: 'error', payload: { message: 'Move rejected for test' } })
              })), 100);
              return;
            }
            super.send(message);
          }
          constructor(...args) {
            super(...args);
            window.__gameSocket = this;
            window.__socketCount += 1;
          }
        };
      });
      const page = await context.newPage();
      await page.goto(`${baseURL}/register`);
      await page.getByLabel('Username', { exact: true }).fill(name);
      await page.getByLabel('Email', { exact: true }).fill(`${name}@example.com`);
      await page.getByLabel('Password', { exact: true }).fill('test-password');
      await page.getByRole('button', { name: 'Register', exact: true }).click();
      await page.getByRole('heading', { name: 'Login' }).waitFor();
      await page.getByLabel('Username or email').fill(name);
      await page.getByLabel('Password', { exact: true }).fill('test-password');
      await page.getByRole('button', { name: 'Login', exact: true }).click();
      await skipFirstRunHelp(page);
      return page;
    }
    const white = await register(`white${suffix}`);
    const black = await register(`black${suffix}`);
    const account = white.locator('.nav-account');
    const beforeMenu = await white.getByRole('heading', { name: 'Play overview' }).boundingBox();
    await account.locator('summary').click();
    assert.equal(await account.getByRole('link', { name: 'Settings' }).getAttribute('href'), '/settings');
    const afterMenu = await white.getByRole('heading', { name: 'Play overview' }).boundingBox();
    assert.ok(Math.abs(beforeMenu.y - afterMenu.y) < 1, 'account menu must not move the page');
    await account.locator('summary').click();
    await white.getByRole('button', { name: 'Join matchmaking' }).click();
    await white.getByRole('region', { name: 'Matchmaking' }).getByRole('heading', { name: 'Finding an opponent…' }).waitFor();
    await white.getByRole('button', { name: 'Leave queue' }).click();
    await white.getByRole('button', { name: 'Join matchmaking' }).waitFor();
    await white.getByRole('button', { name: 'Join matchmaking' }).click();
    await white.getByRole('region', { name: 'Matchmaking' }).getByRole('heading', { name: 'Finding an opponent…' }).waitFor();
    await white.evaluate(() => sessionStorage.removeItem('matchmaking_pending'));
    await white.reload();
    await white.getByRole('region', { name: 'Matchmaking' }).getByRole('heading', { name: 'Finding an opponent…' }).waitFor();
    await black.getByRole('button', { name: 'Join matchmaking' }).click();
    await Promise.all([white.waitForURL('**/games/*'), black.waitForURL('**/games/*')]);
    assert.equal(new URL(white.url()).pathname, new URL(black.url()).pathname);
    await white.getByRole('link', { name: 'Play', exact: true }).waitFor();
    assert.equal(await white.getByRole('link', { name: 'Play', exact: true }).getAttribute('aria-current'), 'page');
    assert.equal(await white.getByLabel('Play a move').count(), 0);
    assert.equal(await white.locator('.board-coordinate-ranks').innerText(), '8\n7\n6\n5\n4\n3\n2\n1');
    assert.equal(await black.locator('.board-coordinate-ranks').innerText(), '1\n2\n3\n4\n5\n6\n7\n8');
    const whiteActions = white.locator('.desktop-game-sidebar').getByRole('region', { name: 'Game actions' });
    const blackDrawActions = black.locator('.desktop-game-sidebar').getByRole('region', { name: 'Game actions' });
    const informationBeforeOffer = await white.locator('.game-information-panel').boundingBox();
    await whiteActions.getByRole('button', { name: 'Check draw claim' }).click();
    await whiteActions.getByText('No draw can be claimed in this position.').waitFor();
    assert.equal(await white.locator('.desktop-game-sidebar').getByRole('region', { name: 'Draw claim' }).count(), 0);
    await whiteActions.getByRole('button', { name: 'Offer draw' }).click();
    await whiteActions.getByText('Draw offered. Waiting for your opponent.').waitFor();
    await blackDrawActions.getByRole('button', { name: 'Decline' }).click();
    await whiteActions.getByRole('button', { name: 'Offer draw' }).waitFor();
    const informationAfterOffer = await white.locator('.game-information-panel').boundingBox();
    assert.equal(informationAfterOffer.y, informationBeforeOffer.y, 'draw feedback must not move game information');
    await white.setViewportSize({ width: 1280, height: 720 });
    await white.locator('.desktop-board-feedback').getByText('Your move', { exact: true }).waitFor();
    assert.equal(await black.locator('.desktop-game-sidebar').getByRole('button', { name: 'Check draw claim' }).isDisabled(), true);
    assert.ok(await white.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1));
    await white.setViewportSize({ width: 1120, height: 768 });
    assert.equal(await white.locator('.desktop-game-sidebar').isVisible(), true);
    assert.equal(await white.locator('.board-coordinate-ranks').innerText(), '8\n7\n6\n5\n4\n3\n2\n1');
    for (const selector of ['.game-board-shell', '.desktop-game-sidebar .button-panel']) {
      const bounds = await white.locator(selector).boundingBox();
      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 1120 && bounds.y + bounds.height <= 768, `${selector} must fit the desktop viewport`);
    }
    await black.setViewportSize({ width: 1120, height: 768 });
    assert.equal(await black.locator('.board-coordinate-ranks').innerText(), '1\n2\n3\n4\n5\n6\n7\n8');
    await black.setViewportSize({ width: 1440, height: 900 });
    await white.setViewportSize({ width: 1440, height: 900 });
    // Mobile panel choices must expose their selected state to assistive technology.
    // The phone layout keeps squares at least 44px wide (edge-to-edge board), so the
    // page may scroll vertically; game actions stay reachable and nothing overflows sideways.
    await black.setViewportSize({ width: 390, height: 844 });
    await black.locator('.mobile-board-feedback').getByText("Waiting for your opponent's move.", { exact: true }).waitFor();
    for (const height of [844, 700]) {
      await black.setViewportSize({ width: 390, height });
      assert.ok(await black.evaluate(() => document.querySelector('[data-square="a8"]').getBoundingClientRect().width >= 44), 'phone squares are at least 44px');
      const actionsButton = black.getByRole('button', { name: 'Game actions', exact: true });
      await actionsButton.scrollIntoViewIfNeeded();
      assert.ok(await actionsButton.isVisible(), 'game actions are reachable');
      assert.equal(await black.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    await black.setViewportSize({ width: 390, height: 844 });
    const mobileNav = black.getByRole('navigation', { name: 'Game panels' });
    const movesTab = mobileNav.getByRole('button', { name: 'Moves' });
    const chatTab = mobileNav.getByRole('button', { name: 'Chat' });
    const tipsTab = mobileNav.getByRole('button', { name: 'Tips' });
    assert.equal(await movesTab.getAttribute('aria-pressed'), 'true');
    assert.equal(await tipsTab.getAttribute('aria-pressed'), 'false');
    await tipsTab.focus();
    await black.keyboard.press('Enter');
    assert.equal(await tipsTab.getAttribute('aria-pressed'), 'true');
    assert.equal(await movesTab.getAttribute('aria-pressed'), 'false');
    await chatTab.focus();
    await black.keyboard.press('Space');
    assert.equal(await chatTab.getAttribute('aria-pressed'), 'true');
    assert.equal(await tipsTab.getAttribute('aria-pressed'), 'false');
    assert.equal(await black.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await black.setViewportSize({ width: 1440, height: 900 });
    await white.waitForFunction(() => document.querySelector('#game-board-square-e2 [role=button]')?.getAttribute('aria-disabled') === 'false');
    await white.evaluate(() => { window.__rejectMove = true; });
    await white.locator('[data-square="e2"]').click();
    await white.locator('[data-square="e4"]').click();
    await white.locator('.desktop-board-feedback').getByText('Move rejected for test').waitFor();
    await white.waitForFunction(() => document.querySelector('#game-board-square-e2 [role=button]')?.getAttribute('aria-disabled') === 'false');
    await white.evaluate(() => { window.__delayMove = true; });
    await white.locator('[data-square="e2"]').click();
    await white.locator('[data-square="e4"]').click();
    await white.locator('.desktop-board-feedback').getByText('Move sent. Waiting for confirmation...').waitFor();
    assert.equal(await white.locator('#game-board-square-g1 [role=button]').getAttribute('aria-disabled'), 'true');
    for (const page of [white, black]) {
      await page.getByText('e4', { exact: true }).first().waitFor();
      await page.waitForFunction(() => ['e2', 'e4'].every((square) => getComputedStyle(document.querySelector(`[data-square="${square}"] > div`)).backgroundColor === 'rgb(216, 223, 134)'));
    }
    assert.equal(await white.locator('#game-board-square-g1 [role=button]').getAttribute('aria-disabled'), 'true');
    await black.setViewportSize({ width: 390, height: 844 });
    await black.waitForFunction(() => document.querySelector('#game-board-square-e7 [role=button]')?.getAttribute('aria-disabled') === 'false');
    await black.locator('[data-square="e7"]').tap();
    await black.locator('[data-square="e5"]').tap();
    await white.getByText('e5', { exact: true }).first().waitFor();
    await black.setViewportSize({ width: 1440, height: 900 });
    await black.getByText('e5', { exact: true }).first().waitFor();
    // A newer REST game state can arrive before its socket event. A mismatch
    // must trigger snapshot recovery rather than leave a stale board playable.
    const recoveryCount = await white.evaluate(() => window.__socketCount);
    const gamePath = new URL(white.url()).pathname;
    let alteredPoll = false;
    const alterPoll = async (route) => {
      if (!alteredPoll && new URL(route.request().url()).pathname === `/api/v1${gamePath}`) {
        alteredPoll = true;
        const response = await route.fetch();
        const body = await response.json();
        body.current_fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
        await route.fulfill({ response, json: body });
      } else await route.continue();
    };
    await white.route('**/api/v1/games/*', alterPoll);
    await white.waitForFunction((oldCount) => window.__socketCount > oldCount, recoveryCount, { timeout: 10000 });
    await white.unroute('**/api/v1/games/*', alterPoll);
    await white.waitForFunction(() => document.querySelector('#game-board-square-g1 [role=button]')?.getAttribute('aria-disabled') === 'false');
    for (const page of [white, black]) await page.getByRole('navigation', { name: 'Game information' }).getByRole('button', { name: 'Chat' }).click();
    const whiteChat = white.locator('.desktop-game-sidebar .chat-panel').first();
    const blackChat = black.locator('.desktop-game-sidebar .chat-panel').first();
    await whiteChat.getByLabel('Chat message').fill('Good game');
    await whiteChat.getByRole('button', { name: 'Send', exact: true }).click();
    await blackChat.getByText('Good game', { exact: false }).waitFor();
    const socketCount = await black.evaluate(() => window.__socketCount);
    await black.evaluate(() => window.__gameSocket.close());
    await black.waitForFunction((oldCount) => window.__socketCount > oldCount, socketCount, { timeout: 10000 });
    await black.locator('.desktop-board-feedback').getByText('Waiting for White').waitFor();
    await black.reload();
    await black.getByRole('navigation', { name: 'Game information' }).getByRole('button', { name: 'Chat' }).click();
    await blackChat.getByText('Good game', { exact: false }).waitFor();
    async function move(page, from, to, number) {
      await page.waitForFunction((square) => document.querySelector(`[data-square="${square}"] [role=button]`)?.getAttribute('aria-disabled') === 'false', from);
      await page.locator(`[data-square="${from}"]`).click();
      await page.locator(`[data-square="${to}"]`).click();
      for (const participant of [white, black]) {
        await participant.waitForFunction((count) => document.querySelectorAll('.desktop-game-sidebar .move-list li').length >= count, number);
      }
    }
    await move(white, 'g1', 'f3', 3);
    await move(black, 'g8', 'f6', 4);
    await move(white, 'f3', 'g1', 5);
    await move(black, 'f6', 'g8', 6);
    await move(white, 'g1', 'f3', 7);
    await move(black, 'g8', 'f6', 8);
    await move(white, 'f3', 'g1', 9);
    const blackActions = black.locator('.desktop-game-sidebar').last();
    await blackActions.getByRole('button', { name: 'Check draw claim' }).click();
    const claim = blackActions.getByRole('region', { name: 'Draw claim' });
    await claim.getByLabel('Claim based on').selectOption('f6g8');
    await claim.getByRole('button', { name: 'Claim draw', exact: true }).click();
    await Promise.all([
      white.getByRole('heading', { name: 'Game over' }).waitFor(),
      black.getByRole('heading', { name: 'Game over' }).waitFor()
    ]);
    for (const page of [white, black]) await page.getByRole('button', { name: 'Back to dashboard' }).click();
    await white.getByRole('button', { name: 'Join matchmaking' }).click();
    await white.getByRole('region', { name: 'Matchmaking' }).getByRole('heading', { name: 'Finding an opponent…' }).waitFor();
    await black.getByRole('button', { name: 'Join matchmaking' }).click();
    await Promise.all([white.waitForURL('**/games/*'), black.waitForURL('**/games/*')]);
    await move(white, 'e2', 'e4', 1);
    // A claim check belongs to the current position; a late response must not
    // reopen its panel after the player moves.
    let releaseClaim;
    let claimStarted;
    const claimBlocked = new Promise((resolve) => { releaseClaim = resolve; });
    const claimRequestStarted = new Promise((resolve) => { claimStarted = resolve; });
    const delayClaim = async (route) => {
      const response = await route.fetch();
      claimStarted();
      await claimBlocked;
      await route.fulfill({ response });
    };
    await black.route('**/api/v1/games/*/draw-claims', delayClaim);
    await black.locator('.desktop-game-sidebar').last().getByRole('button', { name: 'Check draw claim' }).click();
    await claimRequestStarted;
    await black.waitForFunction(() => document.querySelector('[data-square="d7"] [role=button]')?.getAttribute('aria-disabled') === 'false');
    const source = await black.locator('[data-square="d7"]').boundingBox();
    const target = await black.locator('[data-square="d5"]').boundingBox();
    await black.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
    await black.mouse.down();
    await black.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 10 });
    await black.mouse.up();
    for (const page of [white, black]) await page.getByText('d5', { exact: true }).first().waitFor();
    const lateClaimResponse = black.waitForResponse((response) => response.url().endsWith('/draw-claims'));
    releaseClaim();
    await lateClaimResponse;
    await black.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await black.getByRole('region', { name: 'Draw claim' }).count(), 0);
    await black.unroute('**/api/v1/games/*/draw-claims', delayClaim);
    await move(white, 'e4', 'd5', 3);
    for (const page of [white, black]) await page.getByText('exd5', { exact: true }).first().waitFor();
    await move(black, 'd8', 'd5', 4);
    for (const page of [white, black]) await page.getByText('Qxd5', { exact: true }).first().waitFor();
    await black.getByRole('button', { name: 'Resign', exact: true }).first().click();
    await black.getByRole('dialog', { name: 'Resign this game?' }).getByRole('button', { name: 'Keep playing' }).click();
    assert.equal(await black.getByRole('heading', { name: 'Game over' }).count(), 0);
    await black.getByRole('button', { name: 'Resign', exact: true }).first().click();
    await black.getByRole('dialog', { name: 'Resign this game?' }).getByRole('button', { name: 'Resign game' }).click();
    await Promise.all([
      white.getByRole('heading', { name: 'Game over' }).waitFor(),
      black.getByRole('heading', { name: 'Game over' }).waitFor()
    ]);
    assert.equal(await black.getByRole('button', { name: 'Resign' }).count(), 0);
    console.log('Two-player smoke passed: registration, matchmaking, click moves and capture, dragging, chat, reconnect, draw claim and resignation.');
  } finally {
    for (const context of contexts) await context.close();
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
