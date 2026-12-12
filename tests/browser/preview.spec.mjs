import { expect, test } from '@playwright/test';

const origin = 'http://127.0.0.1:48192';
const key = 'quete-de-100-jours';
const raw = JSON.stringify({
  version: 1, step: 'map', departedOn: '2026-12-07', islands: {},
  destination: { name: '架空の島' }, names: { adventurer: '架空', fairy: '架空' },
  journals: { '2026-12-14': { morning: { wish: '架空の記録' }, morningRulesSeen: true, gift: '架空の贈り物' } }
});

const calendar = day => new Date(2026, 11, day + 6, 12);
const button = (page, name) => page.getByRole('button', { name, exact: true });
const journalCell = (page, day) => page.getByRole('button', { includeHidden: true, name: new RegExp('^DAY ' + day + '(?:[^0-9]|$)') });

async function start(page, day) {
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.route(origin + '/fixture', route => route.fulfill({ body: 'Fixture' }));
  await page.goto(origin + '/fixture');
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key, raw });
  await page.addInitScript(() => {
    window.writes = [];
    for (const method of ['setItem', 'removeItem', 'clear']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (...args) {
        window.writes.push(method);
        return original.apply(this, args);
      };
    }
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      async writeText(value) {
        if (!window.copyAllowed) throw new Error('Fixture rejection');
        window.copied = value;
      }
    } });
  });
  await page.clock.setFixedTime(calendar(day));
  await page.goto(origin);
}

async function expectPreview(page, day) {
  const label = '2026-12-' + String(day + 6) + ' ／ DAY ' + day;
  await expect(page.getByRole('heading', { name: '航海日誌（コピー用）' })).toBeVisible();
  await expect(page.getByText(label, { exact: true })).toBeVisible();
  await expect(page.getByText(/入力はアプリに保存されません/)).toBeVisible();
  await expect(page.getByRole('button', { name: /日誌を保存/ })).toHaveCount(0);
  await button(page, '日誌をコピー').click();
  await expect(page.locator('#promptText')).toHaveValue(new RegExp('^' + label));
  await page.locator('#close').click();
}

for (const day of [9, 10, 15]) {
  test('DAY ' + day + ' from each entry, with the next day disabled', async ({ page }) => {
    await start(page, day);
    for (const name of ['朝の航海日誌', '夜の航海日誌']) {
      await button(page, name).click();
      await expectPreview(page, day);
      await button(page, '海図へ戻る').click();
    }
    await expect(journalCell(page, day + 1)).toBeDisabled();
    await journalCell(page, day).click();
    await expectPreview(page, day);
    await page.locator('#home').click();
    await button(page, '航海日誌').click();
    await expectPreview(page, day);
    expect(await page.evaluate(key => [localStorage.getItem(key), window.writes], key)).toEqual([raw, []]);
  });
}

test('DAY 8 saves normally and DAY 9 remains locked', async ({ page }) => {
  await start(page, 8);
  await expect(journalCell(page, 9)).toBeDisabled();
  await button(page, '朝の航海日誌').click();
  await page.getByLabel('今の私', { exact: true }).fill('短い記録');
  await button(page, '日誌を保存する').click();
  await page.reload();
  await button(page, '朝の航海日誌').click();
  await expect(page.getByLabel('今の私', { exact: true })).toHaveValue('短い記録');
  const record = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).journals['2026-12-14'], key);
  expect(record.gift).toBe('架空の贈り物');
});

test('DAY 16 is unavailable while an explicitly chosen past day has its own date', async ({ page }) => {
  await start(page, 16);
  await expect(button(page, '朝の航海日誌')).toBeDisabled();
  await expect(button(page, '夜の航海日誌')).toBeDisabled();
  await expect(journalCell(page, 16)).toBeDisabled();
  await page.locator('#home').click();
  await expect(button(page, '航海日誌')).toBeDisabled();
  await expect(page.getByText('当日の日誌は準備中です。', { exact: true })).toBeVisible();
  await button(page, '海図').click();
  await page.getByText('第2週　DAY 9–15', { exact: true }).click();
  await journalCell(page, 15).click();
  await expectPreview(page, 15);
});

test('date change on return preserves the open day and input, even after copying', async ({ page }) => {
  await start(page, 15);
  await button(page, '夜の航海日誌').click();
  const draft = page.getByLabel('夜の航海日誌', { exact: true });
  await draft.fill('一言だけ');
  await page.clock.setFixedTime(calendar(16));
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
  await expect(draft).toHaveValue('一言だけ');
  await button(page, '日誌をコピー').click();
  const text = page.locator('#promptText');
  await expect(text).toHaveValue(/^2026-12-21 ／ DAY 15[\s\S]*一言だけ$/);
  await page.locator('#copy').click();
  await expect(page.locator('#copy-status')).toContainText('端末のコピー操作');
  await page.evaluate(() => { window.copyAllowed = true; });
  await page.locator('#copy').click();
  await expect(page.locator('#copy-status')).toHaveText('コピーしました。');
  expect(await page.evaluate(() => window.copied)).toBe(await text.inputValue());
  await page.locator('#close').click();
  await expect(draft).toHaveValue('一言だけ');
  await page.locator('#home').click();
  await page.locator('#discard-cancel').click();
  await expect(draft).toHaveValue('一言だけ');
  expect(await page.evaluate(key => [localStorage.getItem(key), window.writes], key)).toEqual([raw, []]);
});

test('My Ship recalculates availability when the tab returns on DAY 16', async ({ page }) => {
  await start(page, 15);
  await page.locator('#home').click();
  await expect(button(page, '航海日誌')).toBeEnabled();
  await page.clock.setFixedTime(calendar(16));
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
  await expect(button(page, '航海日誌')).toBeDisabled();
});

test('council input stays separate from journal copy and stored records', async ({ page }) => {
  await start(page, 10);
  await button(page, '航路会議プレビュー').click();
  await page.getByLabel('どんな一週間でしたか？').fill('架空の会議メモ');
  await button(page, '会議の内容をコピー').click();
  await expect(page.locator('#promptText')).toHaveValue(/第2回 航路会議[\s\S]*架空の会議メモ/);
  await page.locator('#close').click();
  await button(page, '海図へ戻る').click();
  await page.locator('#discard-confirm').click();
  await button(page, '朝の航海日誌').click();
  await button(page, '日誌をコピー').click();
  await expect(page.locator('#promptText')).not.toHaveValue(/架空の会議メモ|架空の記録/);
  expect(await page.evaluate(key => [localStorage.getItem(key), window.writes], key)).toEqual([raw, []]);
});
