// New accounts get first-run help (welcome modal, start guide, coach marks) and,
// on touch screens, move confirmation for their first games. Flow checks that are
// not about these aids mark them as seen/off for the signed-in account, then
// continue on the standard Play overview. The aids have their own guided check.
async function skipFirstRunHelp(page) {
  await page.waitForFunction(() => localStorage.getItem('preferences:v1:last-user')).catch(async (error) => {
    throw new Error(`Signed-in user not loaded at ${page.url()}: ${error.message}`);
  });
  await page.evaluate(() => {
    const key = `preferences:v1:user:${localStorage.getItem('preferences:v1:last-user')}`;
    const current = JSON.parse(localStorage.getItem(key) ?? '{}');
    localStorage.setItem(key, JSON.stringify({ ...current, tourSeen: true, startGuideHidden: true, coachMarksSeen: ['board', 'actions', 'tips'], confirmMoves: false, confirmMovesChosen: true }));
  });
  await page.reload();
  await page.getByRole('heading', { name: 'Play overview' }).waitFor();
}

module.exports = { skipFirstRunHelp };
