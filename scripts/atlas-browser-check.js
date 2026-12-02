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
  const chambers = page.locator('#atlasList [data-chamber]');
  const chamberCount = await chambers.count();
  check(chamberCount === 18 && await page.locator('#chart svg g').count() === chamberCount,
    'The chamber atlas and star chart include all eighteen chambers');
  await page.locator('#chart [data-chamber="12"]').click();
  check(await text('chapter') === 'Chapter V / Double stars' && await text('chamberTitle') === 'Twin suns',
    'The first new chamber opens from the star chart');
  await page.locator('#chart [data-chamber="0"]').click();
  await el('brief').dblclick();
  check(await page.evaluate(() => !getSelection().toString()), 'Double-clicking the instructions leaves no text selection');
  check(await page.locator('.tuning,#selector').count() === 0, 'No separate mirror controls');
  const selected = page.locator('#pieces [aria-pressed="true"]');
  const readAngle = async () => Number((await selected.getAttribute('aria-label')).match(/, ([\d.]+) degrees/)[1]);
  const slider = el('aim');
  const checkSliderPosition = async height => {
    const actions = await page.locator('.board-actions').boundingBox();
    const range = await slider.boundingBox();
    check(range.y >= actions.y + actions.height - 1 && range.y < actions.y + actions.height + 4 &&
      range.y + range.height <= height && range.width > 100, 'Angle slider is visible directly below Undo and Reset');
  };
  const suppressed = await selected.evaluate(node => ['selectstart','contextmenu'].every(type =>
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
  await checkSliderPosition(860);
  const start = await readAngle();
  const tip = await point(start, 21),
    small = await point(start + 3.5, 70);
  await page.mouse.move(tip.x, tip.y);
  await page.mouse.down();
  await page.mouse.move(small.x, small.y, { steps: 8 });
  await page.waitForFunction(() => Number(document.querySelector('[data-piece="2"]').getAttribute('aria-label').match(/, ([\d.]+) degrees/)[1]) > 12);
  check((await text('moves')) === '0', 'Dragging previews without committing');
  await page.mouse.up();
  const end = await readAngle();
  check(
    end > start + 1 && end < start + 6 && (await text('moves')) === '1',
    'Mouse drag makes a small physical turn',
  );
  await page.reload();
  check(await readAngle() === end, 'Fine angle persists');
  await el('undo').click();
  await page.locator('[data-piece="2"]').focus();
  await page.keyboard.press('ArrowRight');
  check(await readAngle() === start + 1, 'Keyboard nudges one degree');
  await el('undo').click();
  const beamPath = () => el('light').locator('path').first().getAttribute('d');
  const beforeRotation = await beamPath();
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(()=>scrollTo(0,0));
  await checkSliderPosition(390);
  const landscape = await el('sky').boundingBox();
  check(landscape.height>=360 && landscape.y+landscape.height<=391, 'Landscape keeps the full board in view');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(()=>document.querySelector('#sky').viewBox.baseVal.height===768);
  const portrait = await el('sky').boundingBox();
  check(portrait.height>=500 && portrait.width<=390 && portrait.y+portrait.height<=844,'Portrait uses the tall play area');
  check(await beamPath()===beforeRotation,'Rotating preserves the light path');
  await checkSliderPosition(844);
  const portraitStart=(start+90)%180;
  check(await readAngle()===portraitStart,'Board readout follows the visible mirror orientation');
  await page.locator('#sky').scrollIntoViewIfNeeded();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const touch = async (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  const phoneTip = await point(start, 23),
    phoneEnd = await point(start + 7, 78);
  await touch('touchStart', phoneTip);
  await touch('touchMove', phoneEnd);
  await touch('touchEnd');
  const touchAngle = await readAngle();
  check(
    touchAngle > portraitStart + 4 && touchAngle < portraitStart + 10 && (await text('moves')) === '1',
    'Phone touch drag makes a seven-degree turn',
  );
  await el('undo').click();
  await touch('touchStart', phoneTip);
  await touch('touchMove', phoneEnd);
  await touch('touchCancel');
  check(
    await readAngle() === portraitStart && (await text('moves')) === '0',
    'Interrupted touch restores its initial angle',
  );

  const secondMirror = page.locator('#pieces [data-piece]').nth(1);
  const center = await secondMirror.evaluate(node => {
    const p = new DOMPoint(0, 0).matrixTransform(node.getScreenCTM());
    return {x:p.x, y:p.y};
  });
  await touch('touchStart',center);
  await touch('touchEnd');
  check(await secondMirror.getAttribute('aria-pressed') === 'true' && await text('moves') === '0',
    'A tap selects another mirror without turning it');
  const initialAngle = await readAngle();
  check(Number(await slider.inputValue()) === initialAngle, 'Slider follows the selected mirror');
  const track = await slider.boundingBox();
  const trackPoint = fraction => ({x:track.x + track.width * fraction, y:track.y + track.height / 2});
  await touch('touchStart', trackPoint(0.45));
  await touch('touchMove', trackPoint(0.7));
  check(await readAngle() !== initialAngle && Number(await slider.inputValue()) === await readAngle() &&
    await text('moves') === '0', 'Sliding a finger previews the selected mirror live');
  await touch('touchEnd');
  check(await text('moves') === '1', 'Lifting the finger commits one adjustment');
  await el('undo').click();
  check(await readAngle() === initialAngle && Number(await slider.inputValue()) === initialAngle,
    'Undo restores the mirror and thumb');

  // Exercise exact hinted angles, including reversed shafts, through the same range events.
  const move = async target => slider.evaluate((node, angle) => {
    node.value = angle;
    node.dispatchEvent(new Event('input', {bubbles:true}));
  }, target);
  const commit = () => slider.dispatchEvent('change');
  const aimHint = async () => {
    await el('hint').click();
    const match = (await text('note')).match(/at ([\d.]+)°/);
    check(match, 'Hint names a physical angle');
    await move(match[1]);
    await commit();
  };
  await aimHint();
  await el('hint').click();
  const target = (await text('note')).match(/at ([\d.]+)°/)[1];
  await move(target);
  await page.waitForFunction(() => document.querySelector('#signal').textContent === '2 / 2 lit');
  check(
    (await text('signal')) === '2 / 2 lit' && !(await el('winDialog').isVisible()),
    'Passing the winning angle only previews',
  );
  await move(Number(target) + 18);
  await commit();
  check(!(await el('winDialog').isVisible()), 'Releasing beyond the target does not win');
  for (let i = 0; i < chamberCount; i++) {
    if (i === 12) {
      check(await text('chartCount') === '12 / 18 charted' && await text('moves') === '0',
        'The original campaign leads into a fresh thirteenth chamber');
      await aimHint();
      await page.reload();
      check(await text('chamberTag') === 'Chamber 13' && await text('moves') === '1' &&
        await text('chartCount') === '12 / 18 charted', 'New progress and original completions survive reload');
    }
    for (let j = 0; j < 14 && !(await el('winDialog').isVisible()); j++) await aimHint();
    check(await el('winDialog').isVisible(), 'Chamber ' + (i + 1) + ' is solvable with fine controls');
    if (i === chamberCount - 1) {
      check(await text('winTitle') === 'Atlas complete.' && await text('signal') === '10 / 10 lit',
        'Solving Grand conjunction completes the atlas with all ten targets lit');
    }
    check(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'No mobile overflow',
    );
    await el('next').click();
  }
  check((await text('chartCount')) === '18 / 18 charted' && await el('atlasDialog').isVisible(),
    'The finale returns to the completed atlas');
  await page.locator('#atlasList [data-chamber="11"]').click();
  await el('undo').click();
  const splitter = page.getByRole('button', {name: /^splitter /}).first();
  await splitter.scrollIntoViewIfNeeded();
  const hub = await splitter.evaluate(node=>{
    const p=new DOMPoint(0,0).matrixTransform(node.getScreenCTM());
    return {x:p.x,y:p.y};
  });
  await touch('touchStart',hub);
  await touch('touchEnd');
  check(await splitter.getAttribute('aria-pressed')==='true','Tapping the splitter selects it directly');
  await cdp.detach();
  check((await page.locator('#links line').count()) === 1, 'Coupled splitters retain their shaft');
  check(!errors.length, errors.join(', '));
  return 'PASS: real mouse input, emulated touch contact and cancellation, continuous preview, undo, save migration, all 18 solutions using the angle slider, and mobile fit.';
}
