const { screenReaderTest: test } = require('@guidepup/playwright');
const { voiceOverKeyCodeCommands, NVDAKeyCodeCommands, macOSActivateId } = require('@guidepup/guidepup');
const { expect } = require('@playwright/test');
const { appendFileSync, existsSync, readFileSync } = require('node:fs');

const mac = process.platform === 'darwin';
const hosts = ['', 'brainmarshal.', 'smartpiece.', 'auratv.', 'pureshot.', 'climbos.', 'storagecleaner.'];
const entries = hosts.map(host => host + 'mesikalabs.com/').concat('mesikalabs.com/word-trail/');
const hebrew = process.env.GROUP === 'he';
const urls = entries.map(entry => 'https://' + entry.replace('/', hebrew ? '/he/' : '/'));
if (!hebrew) urls.push('https://auratv.mesikalabs.com/ko/privacy/');

test('Keyboard and spoken feedback on public sites', async ({ screenReader: reader, page, browser }, testInfo) => {
  test.setTimeout(480000);
  if (mac) await macOSActivateId('com.google.chrome.for.testing');
  const results = 'announcements.jsonl';
  // A reader can time out during startup on a hosted desktop. Keep every
  // attempt and only revisit pages for which the first run has no pass.
  const passed = new Set();
  if (testInfo.retry && existsSync(results)) {
    for (const line of readFileSync(results, 'utf8').trim().split('\n').filter(Boolean)) {
      const result = JSON.parse(line);
      if (result.passed) passed.add(result.url);
    }
  }
  const failures = [];
  for (const url of urls) {
    if (passed.has(url)) continue;
    const row = { url, attempt: testInfo.retry + 1, reader: reader.name, version: reader.version, chromium: browser.version(), steps: [] };
    // Ask the reader for keyboard focus explicitly. The first utterance after
    // opening or closing a modal can belong to the previous virtual buffer.
    async function report(action, locator) {
      await expect(locator).toBeFocused({ timeout: 2500 });
      await page.waitForTimeout(350);
      const command = mac ? voiceOverKeyCodeCommands.describeItemWithKeyboardFocus :
        NVDAKeyCodeCommands.reportCurrentFocus;
      let speech;
      for (let attempt = 0; attempt < 3; attempt++) {
        await reader.perform(command);
        speech = await reader.lastSpokenPhrase();
        if (!mac || /keyboard focus/i.test(speech)) break;
        await page.waitForTimeout(400);
      }
      row.steps.push({ action, speech });
      console.log(action, speech);
      return speech;
    }
    try {
      console.log(url);
      const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
      expect(response.ok()).toBeTruthy();
      await page.bringToFront();
      const trigger = page.locator('#access-open');
      await expect(trigger).toBeVisible();
      row.title = await page.title();
      for (let n = 0; n < 14 && !(await trigger.evaluate(e => e === document.activeElement)); n++) {
        await page.keyboard.press('Tab');
      }
      const launch = await report('launcher', trigger);
      if (mac) await page.keyboard.press('Enter');
      else {
        await reader.press('Enter');
        row.opening = await reader.lastSpokenPhrase();
      }
      const panel = page.locator('#access-panel');
      await expect(panel).toBeVisible();
      await report('close', panel.locator('button[autofocus]'));
      await page.keyboard.press('Tab');
      const size = await report('size', panel.locator('select'));
      const box = panel.locator('[name=contrast]');
      await page.keyboard.press('Tab');
      const contrast = await report('contrast', box);
      await page.keyboard.press('Space');
      await expect(box).toBeChecked();
      const checked = await report('enabled', box);
      await page.keyboard.press('Space');
      await expect(box).not.toBeChecked();
      for (const name of ['links', 'motion']) {
        await page.keyboard.press('Tab');
        await report(name, panel.locator('[name=' + name + ']'));
      }
      await page.keyboard.press('Tab');
      await report('reset', panel.locator('button[type=button]'));
      await page.keyboard.press('Tab');
      await report('statement', panel.locator('a'));
      if (mac) await page.keyboard.press('Escape');
      else {
        await reader.press('Escape');
        row.closing = await reader.lastSpokenPhrase();
      }
      const returned = await report('returned', trigger);
      const label = (await trigger.innerText()).trim();
      expect(launch).toContain(label);
      expect(returned).toContain(label);
      expect(size).toContain(await panel.locator('label').first().evaluate(e => e.firstChild.textContent.trim()));
      expect(contrast).toContain((await box.locator('..').textContent()).trim());
      expect(checked).not.toBe(contrast);
      row.passed = true;
    } catch (error) {
      row.error = error.message;
      failures.push(url);
      console.error(url, row.error);
    } finally {
      appendFileSync(results, JSON.stringify(row) + '\n');
    }
  }
  expect(failures).toEqual([]);
});
