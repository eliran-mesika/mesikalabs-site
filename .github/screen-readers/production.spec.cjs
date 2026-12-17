const { screenReaderTest: test } = require('@guidepup/playwright');
const { expect } = require('@playwright/test');
const { appendFileSync } = require('node:fs');

const hosts = ['', 'brainmarshal.', 'smartpiece.', 'auratv.', 'pureshot.', 'climbos.', 'storagecleaner.'];
const entries = hosts.map(host => host + 'mesikalabs.com/').concat('mesikalabs.com/word-trail/');
const hebrew = process.env.GROUP === 'he';
const urls = entries.map(path => 'https://' + path.replace('/', hebrew ? '/he/' : '/'));
if (!hebrew) urls.push('https://auratv.mesikalabs.com/ko/privacy/');

for (const url of urls) {
  test(url, async ({ screenReader: reader, page, browser }) => {
    const row = { url, reader: reader.name, version: reader.version, chromium: browser.version(), steps: [] };
    async function key(action) {
      await reader.clearSpokenPhraseLog();
      if (action === 'heading') await reader.nextHeading();
      else await reader.press(action);
      const speech = [...await reader.spokenPhraseLog()];
      const focus = await page.evaluate(() => {
        const el = document.activeElement;
        return el.id || el.name || el.tagName;
      });
      row.steps.push({ action, speech, focus });
      console.log(action, focus, JSON.stringify(speech));
      return speech.join(' ');
    }

    try {
      const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
      expect(response.ok()).toBeTruthy();
      const trigger = page.locator('#access-open');
      await expect(trigger).toBeVisible();
      row.title = await page.title();
      await reader.navigateToWebContent();
      await key('heading');

      // Start one tab stop before the button, regardless of header length.
      await page.locator('header nav a:visible').last().focus();
      await page.waitForTimeout(350);
      const launch = await key('Tab');
      await expect(trigger).toBeFocused();
      await key('Enter');
      const panel = page.locator('#access-panel');
      await expect(panel).toBeVisible();
      const size = await key('Tab');
      await expect(panel.locator('select')).toBeFocused();
      const contrast = await key('Tab');
      const box = panel.locator('[name=contrast]');
      await expect(box).toBeFocused();
      await key('Space');
      await expect(box).toBeChecked();
      await key('Space');
      await expect(box).not.toBeChecked();
      await key('Tab');
      await key('Tab');
      await key('Tab');
      await key('Tab');
      await expect(panel.locator('a')).toBeFocused();
      await key('Escape');
      await expect(trigger).toBeFocused();
      expect(launch).toContain((await trigger.innerText()).trim());
      expect(size).toContain(await panel.locator('label').first().evaluate(e => e.firstChild.textContent.trim()));
      expect(contrast).toContain((await box.locator('..').textContent()).trim());
      row.passed = true;
    } finally {
      appendFileSync('announcements.jsonl', JSON.stringify(row) + '\n');
    }
  });
}
