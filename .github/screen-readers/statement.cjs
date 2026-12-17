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
    for (const path of destinations) {
      const url = 'https://' + path + 'accessibility/';
      const row = { url, reader: reader.name, browser: mac ? 'Safari' : 'Firefox', steps: [] };
      try {
        if (mac) {
          execFileSync('open', ['-a', 'Safari', url]);
          await wait(3500);
        } else {
          await page.goto(url);
          await page.bringToFront();
          await page.locator('address a').waitFor();
          await wait(700);
          await reader.press('Control+Home');
        }
        await reader.clearSpokenPhraseLog();
        for (let i = 0; i < 4; i++) {
          await reader.nextHeading();
          row.steps.push(await reader.lastSpokenPhrase());
        }
        await reader.nextLink();
        row.contact = await reader.lastSpokenPhrase();
        row.passed = /mesikalabs/i.test(row.contact) && row.steps.some(x => /accessibility|נגישות|접근성/i.test(x));
      } catch (error) {
        row.error = error.message;
      }
      console.log(JSON.stringify(row));
      appendFileSync('statements.jsonl', JSON.stringify(row) + '\n');
      if (!row.passed) process.exitCode = 1;
    }
  } finally {
    await reader.stop();
    await browser?.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
