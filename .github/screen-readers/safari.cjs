// Run only on a disposable macOS desktop. Use native VoiceOver navigation.
const { voiceOver: reader, voiceOverKeyCodeCommands: commands } = require('@guidepup/guidepup');
const { execFileSync } = require('node:child_process');
const { appendFileSync } = require('node:fs');
const { setTimeout: wait } = require('node:timers/promises');

const hosts = ['', 'brainmarshal.', 'smartpiece.', 'auratv.', 'pureshot.', 'climbos.', 'storagecleaner.'];
const he = process.env.GROUP === 'he';
const root = he ? '/he/' : '/';
const urls = hosts.map(host => 'https://' + host + 'mesikalabs.com' + root);
urls.push('https://mesikalabs.com' + root + 'word-trail/');
if (!he) urls.push('https://auratv.mesikalabs.com/ko/privacy/');

async function check(row) {
  execFileSync('open', ['-a', 'Safari', row.url]);
  await wait(5200);
  async function action(action, perform) {
    await wait(300);
    await perform();
    const speech = await reader.lastSpokenPhrase();
    const text = await reader.itemText();
    row.steps.push({ action, speech, text });
    return speech;
  }
  const next = () => reader.perform(commands.findNextControl);
  const back = () => reader.perform(commands.findPreviousControl);
  const activate = () => reader.act();
  const launch = he ? 'נגישות' : row.url.includes('/ko/') ? '접근성' : 'Accessibility';
  const close = he ? 'סגירה' : row.url.includes('/ko/') ? '닫기' : 'Close';
  const contrast = he ? 'ניגודיות גבוהה' : row.url.includes('/ko/') ? '고대비' : 'High contrast';
  const [size, underline, motion, reset] = he
    ? ['גודל טקסט', 'קו תחתון לקישורים', 'הפחתת תנועה', 'איפוס הגדרות']
    : row.url.includes('/ko/') ? ['글자 크기', '링크 밑줄', '동작 줄이기', '설정 초기화']
    : ['Text size', 'Underline links', 'Reduce motion', 'Reset settings'];
  const statement = he ? 'הצהרת נגישות' : row.url.includes('/ko/') ? '접근성 안내' : 'Accessibility statement';
  async function seek(name, command, label, limit) {
    for (let i = 0; i < limit; i++) {
      const speech = await action(name, command);
      if (speech.includes(label)) return speech;
      if (row.steps.at(-1).text.includes(label)) {
        const description = await action('describe', () => reader.perform(commands.describeItem));
        if (description.includes(label)) return description;
      }
    }
    throw new Error('VoiceOver did not announce ' + label);
  }

  await seek('launcher', next, launch, 5);
  await action('open', activate);
  await seek('close button', () => reader.perform(commands.describeItem), close, 2);
  await seek('size', next, size, 3);
  await seek('contrast', next, contrast, 3);
  await action('enabled', activate);
  await action('disabled', activate);
  const [on, off] = row.steps.slice(-2);
  if (!/\bchecked\b/.test(on.speech + ' ' + on.text) || !/unchecked/.test(off.speech + ' ' + off.text)) {
    throw new Error('Missing VoiceOver checkbox state change');
  }
  for (const label of [underline, motion, reset]) await seek(label, next, label, 3);
  await seek('statement', () => reader.nextLink(), statement, 2);
  await seek('back to close', back, close, 8);
  await action('close', activate);
  await seek('returned', () => reader.perform(commands.describeItemWithKeyboardFocus), launch, 3);
}

async function run() {
  try {
    try {
      await reader.start();
    } catch (error) {
      console.warn('Retrying VoiceOver startup', error.message);
      await wait(2000);
      await reader.start();
    }
    const queue = urls.map(url => ({ url, attempt: 1 }));
    for (const { url, attempt } of queue) {
      const row = { url, attempt, reader: reader.name, version: reader.version, browser: 'Safari', steps: [] };
      try {
        await check(row);
        row.passed = true;
      } catch (error) {
        row.error = error.message;
        if (attempt === 1) queue.push({ url, attempt: 2 });
        else process.exitCode = 1;
      } finally {
        console.log(JSON.stringify(row));
        appendFileSync('announcements.jsonl', JSON.stringify(row) + '\n');
        await reader.press('Command+w', { capture: false });
        await wait(650);
      }
    }
  } finally {
    await reader.stop();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
