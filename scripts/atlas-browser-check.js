async (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const check = (value, message) => {
    if (!value) throw new Error(message);
  };
  await page.goto('http://127.0.0.1:4173/');
  await page.evaluate(() => {
    localStorage.removeItem('reflections-meridian-atlas-v2');
    localStorage.setItem(
      'reflections-meridian-atlas-v1',
      JSON.stringify({ index: 3, logs: { 3: [[1, -1]] }, bests: { 3: 5 } }),
    );
  });
  await page.reload();
  const el = (id) => page.locator('#' + id),
    text = (id) => el(id).textContent();
  check(
    (await text('moves')) === '1' && (await text('best')) === '5',
    'Prior shaft history and completion migrate',
  );
  await page.evaluate(() => {
    for (const v of ['v1', 'v2']) localStorage.removeItem('reflections-meridian-atlas-' + v);
  });
  await page.reload();
  await page.setViewportSize({ width: 1280, height: 860 });
  await el('brief').dblclick();
  check(await page.evaluate(() => !getSelection().toString()), 'Double-clicking the instructions leaves no text selection');
  const suppressed = await el('angle').evaluate(node => ['selectstart','contextmenu'].every(type =>
    !node.dispatchEvent(new Event(type,{bubbles:true,cancelable:true}))));
  check(suppressed, 'Selection and copy callouts are suppressed in the game controls');
  await el('openGuide').click();
  await page.keyboard.press('Escape');
  const point = async (angle, radius) =>
    page.locator('[data-piece="2"]').evaluate(
      (node, [angle, r]) => {
        const a = (angle * Math.PI) / 180;
        const p = new DOMPoint(r * Math.cos(a), r * Math.sin(a)).matrixTransform(node.getScreenCTM());
        return { x: p.x, y: p.y };
      },
      [angle, radius],
    );
  const start = Number.parseFloat(await text('angle'));
  const tip = await point(start, 21),
    small = await point(start + 3.5, 70);
  await page.mouse.move(tip.x, tip.y);
  await page.mouse.down();
  await page.mouse.move(small.x, small.y, { steps: 8 });
  await page.waitForFunction(() => Number.parseFloat(document.querySelector('#angle').value) > 12);
  check((await text('moves')) === '0', 'Dragging previews without committing');
  await page.mouse.up();
  const end = Number.parseFloat(await text('angle'));
  check(
    end > start + 1 && end < start + 6 && (await text('moves')) === '1',
    'Mouse drag makes a small physical turn',
  );
  await page.reload();
  check(Number.parseFloat(await text('angle')) === end, 'Fine angle persists');
  await el('undo').click();
  await page.locator('[data-piece="2"]').focus();
  await page.keyboard.press('ArrowRight');
  check(Number.parseFloat(await text('angle')) === start + 1, 'Keyboard nudges one degree');
  await el('undo').click();
  const beamPath = () => el('light').locator('path').first().getAttribute('d');
  const beforeRotation = await beamPath();
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(()=>scrollTo(0,0));
  const landscape = await el('sky').boundingBox();
  check(landscape.height>=360 && landscape.y+landscape.height<=391, 'Landscape keeps the full board in view');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(()=>document.querySelector('#sky').viewBox.baseVal.height===768);
  const portrait = await el('sky').boundingBox();
  check(portrait.height>=500 && portrait.width<=390 && portrait.y+portrait.height<=844,'Portrait uses the tall play area');
  check(await beamPath()===beforeRotation,'Rotating preserves the light path');
  const portraitStart=(start+90)%180;
  check(Number.parseFloat(await text('angle'))===portraitStart,'Dial follows the visible mirror orientation');
  await page.locator('#sky').scrollIntoViewIfNeeded();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const touch = async (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  const phoneTip = await point(start, 23),
    phoneEnd = await point(start + 7, 78);
  await touch('touchStart', phoneTip);
  await touch('touchMove', phoneEnd);
  await touch('touchEnd');
  const touchAngle = Number.parseFloat(await text('angle'));
  check(
    touchAngle > portraitStart + 4 && touchAngle < portraitStart + 10 && (await text('moves')) === '1',
    'Phone touch drag makes a seven-degree turn',
  );
  await el('undo').click();
  await touch('touchStart', phoneTip);
  await touch('touchMove', phoneEnd);
  await touch('touchCancel');
  check(
    Number.parseFloat(await text('angle')) === portraitStart && (await text('moves')) === '0',
    'Interrupted touch restores its initial angle',
  );
  await cdp.detach();
  const slider = el('aim');
  const input = async (value) =>
    slider.evaluate((s, v) => {
      s.value = v;
      s.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
  const commit = async () => slider.evaluate((s) => s.dispatchEvent(new Event('change', { bubbles: true })));
  const aimHint = async () => {
    await el('hint').click();
    const match = (await text('note')).match(/at ([\d.]+)°/);
    check(match, 'Hint names a physical angle');
    await input(match[1]);
    await commit();
  };
  await aimHint();
  await el('hint').click();
  const target = (await text('note')).match(/at ([\d.]+)°/)[1];
  await input(target);
  check(
    (await text('signal')) === '2 / 2 lit' && !(await el('winDialog').isVisible()),
    'Passing the winning angle only previews',
  );
  await input(Number(target) + 18);
  await commit();
  check(!(await el('winDialog').isVisible()), 'Releasing beyond the target does not win');
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 14 && !(await el('winDialog').isVisible()); j++) await aimHint();
    check(await el('winDialog').isVisible(), 'Chamber ' + (i + 1) + ' is solvable with fine controls');
    check(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'No mobile overflow',
    );
    await el('next').click();
  }
  check((await text('chartCount')) === '12 / 12 charted', 'All completions recorded');
  await page.locator('#atlasList [data-chamber="11"]').click();
  await el('undo').click();
  await page
    .getByRole('button', { name: /^Select splitter/ })
    .first()
    .click();
  await el('right').click();
  check((await page.locator('#links line').count()) === 1, 'Coupled splitters retain their shaft');
  check(!errors.length, errors.join(', '));
  return 'PASS: real mouse input, emulated touch contact and cancellation, continuous preview, undo, save migration, all 12 solutions and mobile fit.';
}
