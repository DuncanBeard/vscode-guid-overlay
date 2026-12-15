const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');

const guid = '550e8400-e29b-41d4-a716-446655440000';
const other = 'deadbeef-dead-beef-dead-beefdeadbeef';
const seed = [guid, other, guid.toUpperCase(), 'OverlaySeed', 'ReplaceMe', ''].join('\n');
const lookup = 'Look up in Azure AD';
const insert = 'Insert GUID';
const avatar = 'Generate Avatar from Selection';
const v4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

async function until(read, reason) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    const value = await read();
    if (value) return value;
    await delay(100);
  }
  throw new Error(reason);
}

// Each seed occupies its own plain-text line. Target the glyph span, not the full editor width.
function line(page, text) {
  return page.locator('.view-line > span').filter({ hasText: new RegExp(`^${text}$`) });
}

async function palette({ page, shot, record }, title, label, key = 'Enter') {
  const input = page.locator('.quick-input-widget input:visible');
  const selected = page.locator('.quick-input-list .monaco-list-row.focused:visible').filter({ hasText: title });
  // The palette snapshots commands when opened. A cold host can contribute
  // Insert GUID after F1, so reopen only the read-only preflight, never an action.
  const attempts = label === 'doctor' ? 6 : 1;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    record('F1', title);
    await page.keyboard.press('F1');
    await input.waitFor();
    await page.keyboard.insertText(title);
    try {
      await selected.waitFor({ timeout: attempts > 1 ? 1500 : 10000 });
      break;
    } catch (error) {
      if (error.name !== 'TimeoutError' || attempt === attempts) throw error;
      await page.keyboard.press('Escape');
      await input.waitFor({ state: 'hidden' });
    }
  }
  await shot(label);
  await page.keyboard.press(key);
  await input.waitFor({ state: 'hidden' });
}

async function select({ page, record }, text) {
  record('select line', text);
  await line(page, text).click();
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+End');
}

async function hover({ page, shot, record }, text, label) {
  await page.keyboard.press('Escape');
  const popup = page.locator('.monaco-hover:visible').filter({ has: page.locator('img') });
  await popup.waitFor({ state: 'hidden' });
  record('hover', text);
  // A cold host can finish activating after the first mouse movement.
  for (let attempt = 0; attempt < 4; attempt++) {
    await line(page, 'OverlaySeed').hover();
    await line(page, text).hover();
    if (await popup.waitFor({ timeout: 2000 }).then(() => true, () => false)) break;
  }
  const img = popup.locator('img[width="64"][height="64"]');
  await img.waitFor();
  await img.evaluate(el => el.decode());
  const src = await img.getAttribute('src');
  assert.match(src, /^data:image\/svg\+xml;base64,/);
  const hash = createHash('sha256').update(src).digest('hex');
  const details = await popup.innerText();
  record(label, { hash, details });
  await shot(label);
  return { popup, details, hash };
}

async function saved({ file, page, record, shot }, previous, label) {
  await line(page, previous.split('\n')[4]).waitFor({ state: 'hidden' });
  await page.keyboard.press('Control+s');
  const text = await until(() => {
    const data = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
    return data !== previous && data;
  }, `Ctrl+S did not change the fixture after ${label}`);
  const id = text.split('\n')[4];
  assert.match(id, v4);
  assert.equal(text, seed.replace('ReplaceMe', id));
  await line(page, id).waitFor();
  record(label, id);
  await shot(label);
  return text;
}

const journeys = {
  async doctor(ctx) {
    await hover(ctx, guid, 'ready');
  },
  async hover(ctx) {
    const first = await hover(ctx, guid, 'lower');
    const different = await hover(ctx, other, 'different');
    const same = await hover(ctx, guid.toUpperCase(), 'upper');
    assert.equal(first.hash, same.hash);
    assert.notEqual(first.hash, different.hash);
    for (const item of [first, different, same]) assert(!item.details.includes(lookup));
  },
  async style(ctx) {
    const { page, settings, record, shot } = ctx;
    const before = await hover(ctx, guid, 'bottts');
    await palette(ctx, 'Preferences: Open User Settings (JSON)', 'settings-palette');
    const style = page.locator('.view-line').filter({ hasText: 'guidVisualOverlay.avatarStyle' });
    await style.filter({ hasText: /"bottts"$/ }).click();
    record('replace Avatar Style in temporary settings', 'bottts → lorelei');
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Control+Shift+ArrowLeft');
    await page.keyboard.type('lorelei');
    await style.filter({ hasText: /"lorelei"$/ }).waitFor();
    await page.keyboard.press('Control+s');
    await until(() => JSON.parse(fs.readFileSync(settings, 'utf8'))['guidVisualOverlay.avatarStyle'] === 'lorelei',
      'Avatar Style not saved');
    await shot('settings-saved');
    await page.keyboard.press('Control+w');
    const after = await hover(ctx, guid, 'lorelei');
    assert.notEqual(after.hash, before.hash, 'Changing Avatar Style should change this Visual Identity');
  },
  async insert(ctx) {
    const { page, record, shot } = ctx;
    await select(ctx, 'ReplaceMe');
    await palette(ctx, insert, 'insert-palette');
    const first = await saved(ctx, seed, 'palette-saved');
    await select(ctx, first.split('\n')[4]);
    record('chord', 'Ctrl+K Ctrl+Alt+Shift+G');
    await shot('before-chord');
    await page.keyboard.press('Control+k');
    await page.keyboard.press('Control+Alt+Shift+g');
    await saved(ctx, first, 'chord-saved');
  },
  async text(ctx) {
    const { page, record, shot } = ctx;
    await line(page, 'OverlaySeed').click();
    await palette(ctx, avatar, 'empty-palette');
    await page.getByText('Select text first', { exact: true }).first().waitFor();
    await shot('warning');
    await select(ctx, 'OverlaySeed');
    await palette(ctx, avatar, 'selection-palette');
    await page.getByText('Avatar: OverlaySeed', { exact: true }).first().waitFor();
    const frame = await until(async () => {
      for (const candidate of page.frames()) {
        if (await candidate.locator('.seed-text').filter({ hasText: /^OverlaySeed$/ }).isVisible()) return candidate;
      }
    }, 'No visible webview with the selected seed');
    const image = frame.locator('.avatar img[width="200"][height="200"]');
    await image.evaluate(el => el.decode());
    record('webview', await frame.locator('.seed-text').innerText());
    await shot('avatar');
  },
  async aad(ctx) {
    const { page, record, shot, readCalls } = ctx;
    const underlined = () => line(page, guid).locator('span').evaluateAll(spans =>
      spans.some(el => getComputedStyle(el).textDecorationLine.includes('underline')));
    const initial = await hover(ctx, guid, 'lookup-link');
    assert.equal(readCalls(), '');
    record('click', lookup);
    await initial.popup.getByText(lookup, { exact: false }).click();
    const toast = page.locator('.notification-list-item-message').filter({ hasText: 'User: Fixture User' });
    await toast.first().waitFor();
    await until(underlined, 'Missing decoration on cached GUID');
    await shot('notification');
    assert((await hover(ctx, guid, 'cached')).details.includes('Fixture User'));
    const count = () => readCalls().split('ad user ').length - 1;
    assert.equal(count(), 1);
    await palette(ctx, 'GUID: Clear Azure AD Cache', 'clear-palette');
    await page.getByText('Azure AD lookup cache cleared', { exact: true }).first().waitFor();
    await until(async () => !await underlined(), 'Decoration still present after clearing');
    assert((await hover(ctx, guid, 'cleared')).details.includes(lookup));
    await page.keyboard.press('Escape');
    await line(page, guid).click();
    await palette(ctx, 'GUID: Look up in Azure AD', 'cursor-palette');
    await until(() => count() === 2, 'Cursor command did not issue another lookup');
    await until(underlined, 'Missing decoration after cursor lookup');
    assert((await hover(ctx, guid, 'cursor-result')).details.includes('Fixture User'));
  },
  async auto(ctx) {
    const hit = await hover(ctx, guid, 'auto-match');
    assert(hit.details.includes('Fixture User') && !hit.details.includes(lookup));
    const miss = await hover(ctx, other, 'auto-miss');
    assert(!miss.details.includes('Fixture User') && !miss.details.includes(lookup));
    const log = ctx.readCalls();
    for (const id of [guid, other]) assert(log.includes(`ad user ${id}`));
  },
};

module.exports = { seed, guid, journeys, palette };
