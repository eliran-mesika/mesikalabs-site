// Run on an isolated hosted desktop. Never activate a contact link.
const { screenReader: reader } = require('@guidepup/guidepup');
const { firefox } = require('@playwright/test');
const { execFileSync } = require('node:child_process');
const { appendFileSync } = require('node:fs');
const { setTimeout: wait } = require('node:timers/promises');

const mac = process.platform === 'darwin';
const hosts = ['', 'brainmarshal.', 'smartpiece.', 'auratv.', 'pureshot.', 'climbos.', 'storagecleaner.'];
const he = process.env.GROUP === 'he';
const destinations = hosts.map(host => host + 'mesikalabs.com/' + (he ? 'he/' : ''));
if (!he) destinations.push('auratv.mesikalabs.com/ko/');

async function run() {
  const browser = mac ? null : await firefox.launch({ headless: false });
  const page = await browser?.newPage();
  try {
    await reader.start();
    const queue = destinations.map(path => ({ path, attempt: 1 }));
    for (const { path, attempt } of queue) {
      const url = 'https://' + path + 'accessibility/';
      const row = { url, attempt, reader: reader.name, browser: mac ? 'Safari' : 'Firefox', steps: [] };
      const subdomain = new URL(url).hostname.split('.')[0];
      const account = ['mesikalabs', 'brainmarshal'].includes(subdomain) ? 'support' : subdomain;
      const heading = he ? /נגישות|שימוש באתר|מה עדיין בבדיקה|דיווח על קושי/ :
        path.includes('/ko/') ? /접근성|사이트 이용|검토 중|불편 신고/ :
        /Accessibility statement|Using this site|What we are still checking|Report a barrier/i;
      try {
        if (mac) {
          execFileSync('open', ['-a', 'Safari', url]);
          await wait(5500);
        } else {
          await page.goto(url);
          await page.bringToFront();
          await page.locator('address a').waitFor();
          await wait(700);
          await reader.press('Control+Home');
        }
        await reader.clearSpokenPhraseLog();
        for (let i = 0; i < 4; i++) {
          if (mac) await wait(350);
          await reader.nextHeading();
          row.steps.push(await reader.lastSpokenPhrase());
        }
        if (mac) await wait(350);
        await reader.nextLink();
        row.contact = await reader.lastSpokenPhrase();
        row.passed = row.contact.toLowerCase().includes(account) && /mesikalabs/i.test(row.contact) &&
          row.steps.some(text => heading.test(text));
        if (mac) {
          await reader.press('Command+w', { capture: false });
          await wait(650);
        }
      } catch (error) {
        row.error = error.message;
      }
      console.log(JSON.stringify(row));
      appendFileSync('statements.jsonl', JSON.stringify(row) + '\n');
      if (!row.passed) {
        if (attempt === 1) queue.push({ path, attempt: 2 });
        else process.exitCode = 1;
      }
    }
  } finally {
    await reader.stop();
    await browser?.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
