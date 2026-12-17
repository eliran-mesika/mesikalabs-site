const { screenReaderTest: test } = require('@guidepup/playwright');
const { voiceOverKeyCodeCommands, NVDAKeyCodeCommands, macOSActivateId } = require('@guidepup/guidepup');
const { expect } = require('@playwright/test');
const { appendFileSync } = require('node:fs');
const path = require('node:path');

const mac = process.platform === 'darwin';
const hosts = ['', 'brainmarshal.', 'smartpiece.', 'auratv.', 'pureshot.', 'climbos.', 'storagecleaner.'];
const entries = hosts.map(host => host + 'mesikalabs.com/').concat('mesikalabs.com/word-trail/');
const hebrew = process.env.GROUP === 'he';
const urls = entries.map(entry => 'https://' + entry.replace('/', hebrew ? '/he/' : '/'));
if (!hebrew) urls.push('https://auratv.mesikalabs.com/ko/privacy/');

test('Keyboard and spoken feedback on public sites', async ({ screenReader: reader, page, browser }) => {
  test.setTimeout(480000);
  if (mac) await macOSActivateId('com.google.chrome.for.testing');
  if (process.env.CANDIDATE === 'true') {
    await page.route('**/assets/preferences.js*', route =>
      route.fulfill({ path: path.resolve('../../assets/preferences.js') }));
    await page.route('**/assets/accessibility.css*', route =>
      route.fulfill({ path: path.resolve('../../assets/accessibility.css') }));
  }

  for (const mode of ['original', 'presentation', 'focus heading', 'focus dialog', 'no form', 'short', 'no description']) {
    await page.goto(urls[0]);
    await page.evaluate(mode => {
      const panel = document.querySelector('#access-panel');
      const form = panel.querySelector('form');
      if (mode === 'presentation') form.setAttribute('role','none');
      if (mode === 'no form') form.replaceWith(...form.childNodes);
      if (mode === 'focus heading' || mode === 'focus dialog') {
        panel.querySelector('button').removeAttribute('autofocus');
        const target = mode === 'focus heading' ? panel.querySelector('h2') : panel;
        target.setAttribute('autofocus','');
        if (target !== panel) target.tabIndex = -1;
      }
      if (mode === 'short') panel.querySelector('#access-hint').textContent = 'Esc to close';
      if (mode === 'no description') panel.removeAttribute('aria-describedby');
    }, mode);
    const trigger = page.locator('#access-open');
    await trigger.focus();
    await page.waitForTimeout(850);
    await reader.press('Enter');
    const row = { mode, speech: await reader.lastSpokenPhrase(), focus: await page.evaluate(() => document.activeElement.tagName) };
    appendFileSync('announcements.jsonl', JSON.stringify(row) + '\n');
    await page.keyboard.press('Escape');
  }
});
