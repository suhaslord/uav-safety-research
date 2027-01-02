import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const base = process.env.QA_BASE_URL || 'http://127.0.0.1:4173';
const options = { headless: true };
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (process.platform === 'win32' && fs.existsSync(chrome)) options.executablePath = chrome;
const browser = await chromium.launch(options);
const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await page.goto(base, { waitUntil: 'load' });
  assert.equal(await page.locator('[data-home-film]').evaluateAll(videos =>
    videos.length === 2 && videos.every(video => !video.autoplay && video.paused)), true);
  for (const target of ['/failure-atlas/', '/phases/', '/camera-lab/']) {
    await page.locator('.scene-controls [data-direction="1"]').click();
    assert.equal(await page.locator('#top .primary').getAttribute('href'), target);
    if (target !== '/camera-lab/') {
      await page.locator('.scene-photo').evaluate(photo => photo.decode());
    }
  }
  await page.locator('#mobileMenuToggle').click();
  await page.waitForFunction(() => document.activeElement?.classList.contains('mobile-menu-close'));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForFunction(() => document.querySelector('#mobileMenuToggle').getAttribute('aria-expanded') === 'false', null, { timeout: 5000 });
  assert.equal(await page.locator('#mobileMenuToggle').getAttribute('aria-expanded'), 'false', 'desktop resize must close mobile navigation');
  assert.equal(await page.locator('#mobileMenuSheet').getAttribute('aria-hidden'), 'true');
  assert.equal(await page.evaluate(() => document.body.classList.contains('menu-open')), false);
  assert.equal(await page.evaluate(() => document.activeElement?.closest('#mobileMenuSheet') !== null), false, 'focus must not remain in the hidden sheet');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#mobileMenuToggle').click();
  await page.waitForFunction(() => document.activeElement?.classList.contains('mobile-menu-close'));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement?.id === 'mobileMenuToggle');
  console.log('PASS mobile resize, scroll unlock, and Escape focus restoration');
  const study = page.locator('.study-switch [aria-pressed]');
  assert.equal(await study.count(), 4);
  await page.getByRole('button', { name: 'Next study' }).click();
  await page.locator('.study-switch [aria-pressed=true]').and(study.nth(1)).waitFor();
  await page.locator('.study-track').press('ArrowLeft');
  await page.locator('.study-switch [aria-pressed=true]').and(study.first()).waitFor();

  const search = page.getByRole('button', { name: 'Search AegisLand' });
  const query = page.locator('#site-search input');
  await search.click();
  assert.equal(await query.evaluate(el => el === document.activeElement), true);
  await query.fill('phase 17');
  const result = page.locator('#site-search a[href$="/phases/phase17/"]');
  await result.waitFor();
  await query.press('ArrowDown');
  assert.equal(await result.evaluate(el => el === document.activeElement), true);
  await result.press('ArrowUp');
  await query.fill('no matching phase 0000');
  assert.match(await page.locator('#site-search [role=status]').innerText(), /No matches/);
  await query.fill('');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#site-search').open);
  assert.equal(await search.evaluate(el => el === document.activeElement), true);
  console.log('PASS study gallery, phase search and keyboard focus');
  await page.close();

  // Deterministic media promises reproduce a slow play() settling after exit
  // from the viewport or after reduced motion is enabled, without real codecs.
  const media = await browser.newPage();
  await media.setContent('<body class="home-workspace"><div class="home-field-media"><video data-autoplay="visible"></video></div></body>');
  await media.evaluate(() => {
    window.mediaPaused = true;
    window.pendingPlay = [];
    Object.defineProperty(HTMLMediaElement.prototype, 'paused', { get: () => window.mediaPaused });
    HTMLMediaElement.prototype.pause = function () { window.mediaPaused = true; this.dispatchEvent(new Event('pause')); };
    HTMLMediaElement.prototype.play = function () {
      const video = this;
      return new Promise(resolve => window.pendingPlay.push(() => { window.mediaPaused = false; video.dispatchEvent(new Event('play')); resolve(); }));
    };
    window.IntersectionObserver = class { constructor(callback) { window.mediaObserver = callback; } observe() {} };
  });
  await media.addScriptTag({ path: path.resolve('deploy/vercel/presentation.js') });
  await media.evaluate(() => window.mediaObserver([{ isIntersecting: true }]));
  await media.evaluate(() => window.mediaObserver([{ isIntersecting: false }]));
  await media.evaluate(async () => { window.pendingPlay.shift()(); await Promise.resolve(); });
  assert.equal(await media.evaluate(() => window.mediaPaused), true, 'late play must stop after leaving the viewport');
  await media.evaluate(() => window.mediaObserver([{ isIntersecting: true }]));
  await media.emulateMedia({ reducedMotion: 'reduce' });
  await media.waitForTimeout(100);
  await media.evaluate(async () => { window.pendingPlay.shift()(); await Promise.resolve(); });
  assert.equal(await media.evaluate(() => window.mediaPaused), true, 'late play must respect reduced motion');
  await media.emulateMedia({ reducedMotion: 'no-preference' });
  await media.waitForTimeout(100);
  await media.evaluate(async () => { window.pendingPlay.shift()(); await Promise.resolve(); });
  assert.equal(await media.evaluate(() => window.mediaPaused), false, 'eligible playback must resume');
  await media.evaluate(() => document.querySelector('video').pause());
  await media.evaluate(() => { window.mediaObserver([{ isIntersecting: false }]); window.mediaObserver([{ isIntersecting: true }]); });
  assert.equal(await media.evaluate(() => window.pendingPlay.length), 0, 'a user pause must survive viewport changes');
  console.log('PASS slow video playback, reduced motion, and manual pause');
  await media.close();

  const prototype = await browser.newPage({ viewport: { width: 375, height: 667 } });
  await prototype.goto(`${base}/camera-lab/`);
  const menu = prototype.locator('.tesla-page-menu');
  const toggle = menu.locator('summary');
  const headerBox = await prototype.locator('[data-tesla-header]').boundingBox();
  const toggleBox = await toggle.boundingBox();
  assert.ok(toggleBox.y >= headerBox.y && toggleBox.y + toggleBox.height <= headerBox.y + headerBox.height);
  await toggle.click();
  await menu.locator('nav').waitFor({ state: 'visible' });
  await prototype.mouse.click(10, 550);
  assert.equal(await menu.evaluate(el => el.open), false);
  await toggle.click();
  await prototype.locator('main a').first().focus();
  assert.equal(await menu.evaluate(el => el.open), false);
  const condition = prototype.locator('#condition-select');
  const chooser = prototype.locator('#frame-select');
  await chooser.waitFor();
  const firstFrame = await chooser.inputValue();
  assert.equal(await condition.inputValue(), 'clean');
  await prototype.locator('#frame-image').press('ArrowRight');
  assert.notEqual(await chooser.inputValue(), firstFrame);
  await prototype.locator('#frame-image').press('ArrowLeft');
  assert.equal(await chooser.inputValue(), firstFrame);
  await condition.selectOption('blur');
  await prototype.locator('#cutoff').press('ArrowRight');
  await prototype.locator('#next-frame').click();
  const frame = await prototype.locator('#frame-label').innerText();
  const sources = await prototype.locator('.paired-scene img').evaluateAll(images => images.map(img => img.src));
  assert.equal(sources.length, 2);
  assert.ok(sources.every(src => src.endsWith('/blur/' + frame)));
  const download = prototype.waitForEvent('download');
  await prototype.locator('#export-results').click();
  const csv = fs.readFileSync(await (await download).path(), 'utf8');
  const rows = csv.trim().split(/\r?\n/).slice(1).map(line => line.split(','));
  assert.equal(rows.length, 172);
  assert.equal(new Set(rows.map(row => row[0] + row[1])).size, 172);
  for (const [, , condition, cutoff, score, decision] of rows) {
    assert.equal(condition, 'blur');
    assert.equal(cutoff, '0.55');
    assert.equal(decision, Number(score) >= Number(cutoff) ? 'accept' : 'abstain');
  }
  await prototype.locator('#show-prediction').uncheck();
  await prototype.locator('#model-select').selectOption('baseline');
  await prototype.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await prototype.locator('#share-case').click();
  const shared = await prototype.locator('#case-url').inputValue();
  assert.equal(new URL(shared).origin, new URL(base).origin);
  await prototype.goto(shared);
  await chooser.waitFor();
  assert.equal(await chooser.inputValue(), frame);
  assert.equal(await condition.inputValue(), 'blur');
  assert.equal(await prototype.locator('#model-select').inputValue(), 'baseline');
  assert.equal(await prototype.locator('#cutoff').inputValue(), '0.55');
  assert.equal(await prototype.locator('#show-prediction').isChecked(), false);
  assert.equal(await prototype.locator('#predicted-overlay').isVisible(), false);
  await prototype.locator('#reset-case').click();
  assert.equal(await chooser.inputValue(), firstFrame);
  assert.equal(await condition.inputValue(), 'clean');
  assert.equal(await prototype.locator('#show-prediction').isChecked(), true);
  await prototype.close();
  console.log('PASS Camera Lab menu, frame navigation, export, sharing and reset');

  const archive = await browser.newPage();
  for (const width of [390, 1440]) {
    await archive.setViewportSize({ width, height: 844 });
    await archive.goto(`${base}/phases/`, { waitUntil: 'domcontentloaded' });
    await archive.locator('.phase-explorer-trigger').click();
    await archive.locator('#compareFirst').waitFor({ state: 'visible' });
    assert.equal(await archive.evaluate(() => document.activeElement.id), 'compareFirst');
    await archive.locator('#compareSecond').selectOption('phase2');
    await archive.locator('#phaseExplorer [data-mode="browse"]').click();
    await archive.locator('#phaseQuickSearch').waitFor({ state: 'visible' });
    await archive.keyboard.press('Escape');
    for (const link of await archive.locator('.archive-current a').all()) {
      await link.click({ trial: true });
    }
  }
  await archive.close();

  const mobileAtlas = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
  await mobileAtlas.goto(`${base}/failure-atlas/`, { waitUntil: 'domcontentloaded' });
  const atlasMenu = mobileAtlas.locator('header details');
  await atlasMenu.locator('summary').click();
  await atlasMenu.locator('a').first().focus();
  await mobileAtlas.keyboard.press('Escape');
  assert.equal(await atlasMenu.evaluate(el => el.open), false);
  assert.equal(await atlasMenu.locator('summary').evaluate(el => el === document.activeElement), true);
  await mobileAtlas.locator('#matrix button').first().waitFor();
  const scatter = mobileAtlas.locator('#scatter');
  const position = await scatter.evaluate(canvas => {
    const { width, height } = canvas;
    const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
    for (let y = 20; y < height - 30; y++) {
      for (let x = 50; x < width - 20; x++) {
        const i = (y * width + x) * 4;
        if (pixels[i + 3] > 100 && Math.abs(pixels[i] - pixels[i + 1]) > 40) {
          return { x: x / devicePixelRatio, y: y / devicePixelRatio };
        }
      }
    }
  });
  assert.ok(position, 'the chart should contain a plotted detection');
  await scatter.tap({ position });
  const detail = await mobileAtlas.locator('#point-detail').innerText();
  assert.match(detail, /^Frame [0-9]+/);
  assert.equal(Number(await mobileAtlas.locator('#frame-range').inputValue()) + 1, Number(detail.split(' ')[1]));
  await mobileAtlas.close();
  console.log('PASS archive comparison, link access and Atlas menu dismissal');

  const atlas = await browser.newPage();
  const frozen = await atlas.request.get(`${base}/failure-atlas-frozen.js?v=8`);
  assert.equal(frozen.status(), 200);
  assert.deepEqual(await frozen.body(), fs.readFileSync('deploy/vercel/failure-atlas.js'), 'the served research runtime must stay byte-identical');
  await atlas.route('**/media/phase25/**', route => route.fulfill({ contentType: 'image/png', body: image }));
  await atlas.goto(`${base}/failure-atlas/`, { waitUntil: 'load' });
  await atlas.waitForFunction(() => document.querySelector('#conditions').children.length === 6);
  const filename = await atlas.locator('#frame-image').evaluate(img => new URL(img.src).pathname.split('/').pop());
  await atlas.locator('#local-files').setInputFiles({ name: filename, mimeType: 'image/jpeg', buffer: image });
  assert.match(await atlas.locator('#frame-image').getAttribute('alt'), /local.*unverified/i);
  assert.match(await atlas.locator('#phase23-frame-image').getAttribute('alt'), /local.*unverified/i);
  assert.match(await atlas.locator('#phase23-image-badge').textContent(), /local.*unverified/i);
  assert.match(await atlas.locator('#image-note').textContent(), /hashes are not checked/i);
  await atlas.locator('#next-frame').click();
  assert.match(await atlas.locator('#phase23-image-badge').textContent(), /reconstructed/i);
  console.log('PASS local images are distinguished from verified reconstructed evidence');
  await atlas.close();
} finally {
  await browser.close();
}
