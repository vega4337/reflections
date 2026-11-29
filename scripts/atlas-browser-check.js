async (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const check = (value, message) => {
    if (!value) throw new Error(message);
  };
  await page.goto('http://127.0.0.1:4173/');
  await page.evaluate(() => localStorage.removeItem('reflections-meridian-atlas-v1'));
  await page.reload();
  await page.setViewportSize({ width: 1280, height: 800 });
  const text = (id) => page.locator('#' + id).textContent();
  const click = (id) => page.locator('#' + id).click();
  await click('openGuide');
  check(await page.locator('#guideDialog').isVisible(), 'Guide opens');
  await page.keyboard.press('Escape');
  const first = page.getByRole('button', { name: /^mirror E5,/ });
  await first.click();
  check((await text('angle')) === '67.5°', 'Direct tap turns the optic clockwise');
  await first.focus();
  await page.keyboard.press('ArrowLeft');
  check((await text('angle')) === '22.5°', 'Keyboard turns it back');
  await click('undo');
  await page.reload();
  check((await text('moves')) === '1' && (await text('angle')) === '67.5°', 'Position resumes after reload');
  await click('restart');
  check((await text('moves')) === '0' && (await text('angle')) === '22.5°', 'Reset restores initial state');
  const layouts = await page.evaluate(async () => (await import('./atlas-layouts.js')).layouts);
  for (const [i, board] of layouts.entries()) {
    const par = board.par;
    if (i === 5) await page.setViewportSize({ width: 390, height: 844 });
    if (i === 9) await page.setViewportSize({ width: 1280, height: 800 });
    for (let n = 0; n < par; n++) {
      await click('hint');
      const advice = await text('note');
      check(advice.startsWith('Turn '), 'Hint suggests one move');
      check((await text('moves')) === String(n), 'Reading a hint leaves the board alone');
      await click(advice.includes('counterclockwise') ? 'left' : 'right');
    }
    check(await page.locator('#winDialog').isVisible(), 'Chamber ' + (i + 1) + ' reaches all goals');
    check((await text('best')) === String(par), 'Best is the true par');
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No page overflow');
    await click('next');
  }
  check(await page.locator('#atlasDialog').isVisible(), 'Final chamber opens the atlas');
  check((await text('chartCount')) === '12 / 12 charted', 'All discoveries persist');
  await page.locator('#atlasList [data-chamber="11"]').click();
  const angles = await page
    .locator('[data-piece]')
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label')));
  const splitter = page.getByRole('button', { name: /^Select splitter/ }).first();
  await splitter.click();
  check((await text('controlTitle')) === 'Splitter control', 'Steerable splitter has its own dial');
  await click('undo');
  await splitter.click();
  await click('right');
  check((await page.locator('#links line').count()) === 1, 'Final splitters share a visible shaft');
  await page.reload();
  check((await text('chartCount')) === '12 / 12 charted', 'Completions survive reloading');
  await page.setViewportSize({ width: 360, height: 740 });
  check(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Smallest phone fits final controls',
  );
  check(angles.length === 13, 'Final board has eleven mirrors and two adjustable splitters');
  await page.getByRole('link', { name: 'Classic lab ↗' }).click();
  await page.getByRole('heading', { name: 'A new angle' }).waitFor();
  check(errors.length === 0, 'No browser exceptions: ' + errors.join(', '));
  return 'PASS: all twelve chambers solved at par with actual controls; mouse, keyboard, mobile, linked splitters, undo, hint, reload, atlas, and classic navigation.';
};
