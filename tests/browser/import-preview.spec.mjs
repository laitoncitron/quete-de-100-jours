import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';


const origin = 'http://127.0.0.1:48192';
const raw = '{"fixture":"旧版原文"}';
const makeEntry = (id, name) => ({ id, sourceId: id, data: {
  version: 1, step: 'destination', islands: {}, journals: {}, destination: { name }
} });
const fixtureFile = (voyages, currentId) => ({
  name: 'fixture.json', mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify({ version: 2, currentId, voyages }))
});

async function readStore(page) {
  return page.evaluate(async () => {
    const { openVoyageStore } = await import('/app/voyage-store.js');
    const store = await openVoyageStore(indexedDB);
    try { return await store.read(); } finally { store.close(); }
  });
}

test('file selection, cancel, confirmation, deduplication and explicit switch preserve legacy raw data', async ({ page }) => {
  await page.goto(origin + '/import-preview.html');
  await page.evaluate(raw => localStorage.setItem('quete-de-100-jours', raw), raw);
  const chooser = page.getByLabel('航海データのJSON');
  const status = page.getByRole('status');
  const confirm = page.getByRole('button', { name: '取り込む' });
  const first = fixtureFile([makeEntry('first', '架空の島A')], 'first');
  await chooser.setInputFiles(first);
  await expect(page.getByText('追加 1 件、登録済み 0 件')).toBeVisible();
  await page.getByRole('button', { name: '取り消す' }).click();
  expect((await readStore(page)).voyages).toHaveLength(0);

  await chooser.setInputFiles(first);
  await confirm.click();
  await expect(status).toContainText('追加 1 件。現在の航海：架空の島A');
  const initial = await readStore(page);

  const second = fixtureFile([makeEntry('second', '架空の島B')], 'second');
  await chooser.setInputFiles(second);
  await confirm.click();
  await expect(status).toContainText('追加 1 件。現在の航海：架空の島A');
  await page.reload();
  const restored = await readStore(page);
  expect(restored.currentId).toBe(initial.currentId);
  expect(restored.voyages).toHaveLength(2);

  await chooser.setInputFiles(second);
  await expect(page.getByText('追加 0 件、登録済み 1 件')).toBeVisible();
  await expect(status).toContainText('すべての航海が登録済みです');
  await expect(confirm).toBeHidden();
  expect(await readStore(page)).toEqual(restored);
  await page.getByLabel('取り込み後の現在航海').selectOption({ label: '架空の島B' });
  await page.getByRole('button', { name: '現在の航海を切り替える' }).click();
  await expect(status).toContainText('追加 0 件。現在の航海：架空の島B');
  expect((await readStore(page)).voyages).toEqual(restored.voyages);
  expect(await page.evaluate(() => localStorage.getItem('quete-de-100-jours'))).toBe(raw);
});

test('a later commit invalidates an open preview and requires fresh confirmation', async ({ context, page }) => {
  const other = await context.newPage();
  for (const tab of [page, other]) await tab.goto(origin + '/import-preview.html');
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([makeEntry('first', '架空の島A')], 'first'));
  await other.getByLabel('航海データのJSON').setInputFiles(fixtureFile([makeEntry('second', '架空の島B')], 'second'));
  await expect(page.getByText('追加 1 件、登録済み 0 件')).toBeVisible();
  await other.getByRole('button', { name: '取り込む' }).click();
  await expect(other.getByRole('status')).toContainText('現在の航海：架空の島B');
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('確認し直してください');
  const after = await readStore(page);
  expect(after.voyages).toHaveLength(1);
  expect(after.voyages[0].data.destination.name).toBe('架空の島B');
  expect(await page.getByLabel('取り込み後の現在航海').inputValue()).toBe('');
});

test('invalid archives leave IDB unchanged and a legal v1 preparation file can be added', async ({ page }) => {
  await page.goto(origin + '/import-preview.html');
  const chooser = page.getByLabel('航海データのJSON');
  const status = page.getByRole('status');
  const malformed = makeEntry('two', '架空の島B');
  malformed.data.departedOn = '2026-02-30';
  await chooser.setInputFiles(fixtureFile([makeEntry('one', '架空の島A'), malformed], 'one'));
  await expect(status).toContainText('記録は更新していません');
  expect((await readStore(page)).voyages).toEqual([]);

  await chooser.setInputFiles(fixtureFile([], null));
  await expect(status).toContainText('取り込める航海がありません');
  expect((await readStore(page)).generation).toBe(0);

  const legacy = makeEntry('unused', '架空の島A').data;
  await chooser.setInputFiles({ name: 'legacy.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(legacy)) });
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(status).toContainText('追加 1 件。現在の航海：架空の島A');
  expect((await readStore(page)).voyages[0].data).toEqual(legacy);
  const before = await readStore(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '新版の全航海を書き出す' }).click();
  const buffer = await readFile(await (await download).path());
  await chooser.setInputFiles({ name: 'legacy-backup.json', mimeType: 'application/json', buffer });
  await expect(status).toContainText('すべての航海が登録済みです');
  expect(await readStore(page)).toEqual(before);
});

test('download contains all stored voyages and the active ID, and can restore into a fresh store', async ({ browser, page }) => {
  await page.goto(origin + '/import-preview.html');
  await page.getByLabel('航海データのJSON').setInputFiles(
    fixtureFile([makeEntry('first', '架空A'), makeEntry('second', '架空B')], 'second'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空B');
  const before = await readStore(page);
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: '新版の全航海を書き出す' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('quete-voyages-v2.json');
  const buffer = await readFile(await download.path());
  const archive = JSON.parse(buffer);
  expect(archive.voyages).toEqual(before.voyages);
  expect(archive.currentId).toBe(before.currentId);
  expect(await readStore(page)).toEqual(before);
  const clean = await browser.newContext();
  try {
    const restore = await clean.newPage();
    await restore.goto(origin + '/import-preview.html');
    await restore.getByLabel('航海データのJSON').setInputFiles({
      name: 'quete-voyages-v2.json', mimeType: 'application/json', buffer
    });
    await restore.getByRole('button', { name: '取り込む' }).click();
    await expect(restore.getByRole('status')).toContainText('現在の航海：架空B');
    const after = await readStore(restore);
    expect(after.voyages.map(v => v.data)).toEqual(before.voyages.map(v => v.data));
    expect(after.voyages.find(v => v.id === after.currentId).data.destination.name).toBe('架空B');
  } finally {
    await clean.close();
  }
});

test('real IndexedDB saves the current voyage and refuses stale edits after another tab switches', async ({ page, context }) => {
  await page.goto(origin + '/import-preview.html');
  await page.getByLabel('航海データのJSON').setInputFiles(
    fixtureFile([makeEntry('a', '架空A'), makeEntry('b', '架空B')], 'a'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空A');
  const first = await readStore(page);
  const a = first.voyages.find(voyage => voyage.id === first.currentId);
  const b = first.voyages.find(voyage => voyage.id !== a.id);
  const replacement = { id: a.id, data: { ...a.data, present: '架空の更新' } };
  const commit = (tab, plan) => tab.evaluate(async plan => {
    const { openVoyageStore, VoyageStoreConflict } = await import('/app/voyage-store.js');
    const store = await openVoyageStore(indexedDB);
    try { return await store.commit(plan); }
    catch (error) {
      if (error instanceof VoyageStoreConflict) return 'conflict';
      throw error;
    } finally { store.close(); }
  }, plan);
  expect(await commit(page, { operationId: 'save-a', expectedGeneration: first.generation,
    additions: [], replacement })).toBe('applied');
  await page.reload();
  const saved = await readStore(page);
  expect(saved.voyages).toEqual([{ ...a, data: replacement.data }, b]);
  const other = await context.newPage();
  await other.goto(origin + '/import-preview.html');
  expect(await commit(other, { operationId: 'switch', expectedGeneration: saved.generation,
    additions: [], currentId: b.id })).toBe('applied');
  const switched = await readStore(other);
  expect(await commit(page, { operationId: 'old-edit', expectedGeneration: saved.generation,
    additions: [], replacement })).toBe('conflict');
  expect(await commit(page, { operationId: 'wrong-voyage', expectedGeneration: switched.generation,
    additions: [], replacement })).toBe('conflict');
  expect(await readStore(page)).toEqual(switched);
});

test('normal journal saves one line in the restored voyage and retains a stale draft after a switch', async ({ page, context }) => {
  const departure = await page.evaluate(() => {
    const now = new Date();
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map(value => String(value).padStart(2, '0')).join('-');
  });
  const a = makeEntry('a', '架空A');
  const b = makeEntry('b', '架空B');
  for (const entry of [a, b]) Object.assign(entry.data, { step: 'map', departedOn: departure,
    names: { adventurer: '架空', fairy: '架空' } });
  await page.goto(origin + '/import-preview.html');
  await page.evaluate(raw => localStorage.setItem('quete-de-100-jours', raw), raw);
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([a, b], 'a'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空A');
  await page.getByRole('link', { name: '新版の航海を開く' }).click();
  await page.getByRole('button', { name: '夜の航海日誌', exact: true }).click();
  const title = page.getByLabel('今日のタイトル', { exact: true });
  const save = page.getByRole('button', { name: '日誌を保存する' });
  await title.fill('架空の一言');
  await save.click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await page.reload();
  await page.getByRole('button', { name: '夜の航海日誌', exact: true }).click();
  await expect(title).toHaveValue('架空の一言');
  await title.fill('消えてはいけない入力');

  const other = await context.newPage();
  await other.goto(origin + '/import-preview.html');
  await other.getByLabel('航海データのJSON').setInputFiles(fixtureFile([b], 'b'));
  await other.getByLabel('取り込み後の現在航海').selectOption({ label: '架空B' });
  await other.getByRole('button', { name: '現在の航海を切り替える' }).click();
  await expect(other.getByRole('status')).toContainText('現在の航海：架空B');
  const switched = await readStore(other);

  await save.click();
  await expect(page.locator('#notice')).toContainText('保存先が変更されたか確認中');
  await expect(title).toHaveValue('消えてはいけない入力');
  expect(await readStore(other)).toEqual(switched);
  expect(await page.evaluate(() => localStorage.getItem('quete-de-100-jours'))).toBe(raw);
  await page.locator('#home').click();
  // The dirty input check protects navigation until the user accepts discarding it.
  await expect(title).toBeVisible();
});

test('the regular morning and evening forms retain nested unknown fields in a downloaded archive', async ({ page }) => {
  await page.goto(origin + '/import-preview.html');
  const [departedOn, today] = await page.evaluate(() => [1, 0].map(offset => {
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  }));
  const entry = makeEntry('a', '架空A');
  const morningExtra = { list: [null, '架空'] };
  const eveningExtra = [true, { detail: '架空' }];
  Object.assign(entry.data, { step: 'map', departedOn, names: { adventurer: '架空', fairy: '架空' },
    journals: { [today]: { morningRulesSeen: true, morning: { future: morningExtra, wish: null, quests: [null, '架空', null] }, evening: { future: eveningExtra, checked: [null, '架空', null], notes: null } } } });
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([entry], 'a'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空A');
  await page.getByRole('link', { name: '新版の航海を開く' }).click();
  await page.getByRole('button', { name: '朝の航海日誌', exact: true }).click();
  await page.getByLabel('今の私', { exact: true }).fill('朝の更新');
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await page.getByRole('button', { name: '海図へ', exact: true }).click();
  await page.getByRole('button', { name: '夜の航海日誌', exact: true }).click();
  await page.getByLabel('今日のタイトル').fill('夜の更新');
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await page.goto(origin + '/import-preview.html');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: '新版の全航海を書き出す' }).click();
  const archive = JSON.parse(await readFile(await (await downloaded).path(), 'utf8'));
  const { morning, evening } = archive.voyages[0].data.journals[today];
  expect(morning).toMatchObject({ present: '朝の更新', future: morningExtra, wish: null, quests: [null, '架空', null] });
  expect(morning).not.toHaveProperty('priority');
  expect(evening).toMatchObject({ title: '夜の更新', future: eveningExtra, checked: [null, '架空', null], notes: null });
  expect(evening).not.toHaveProperty('memory');
  const before = await readStore(page);
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile(archive.voyages, archive.currentId));
  await expect(page.getByRole('status')).toContainText('すべての航海が登録済みです');
  expect(await readStore(page)).toEqual(before);
});

test('two records with the same origin remain distinct after their contents converge and a backup is restored', async ({ page, browser }) => {
  await page.goto(origin + '/import-preview.html');
  const a = makeEntry('a', '架空A');
  const b = { ...makeEntry('b', '架空B'), sourceId: a.sourceId };
  const chooser = page.getByLabel('航海データのJSON');
  await chooser.setInputFiles(fixtureFile([a, b], 'a'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空A');
  const initial = await readStore(page);
  await page.evaluate(async ({ id, generation, data }) => {
    const { openVoyageStore } = await import('/app/voyage-store.js');
    const store = await openVoyageStore(indexedDB);
    try {
      await store.commit({ operationId: 'converge', expectedGeneration: generation, additions: [],
        replacement: { id, data } });
    } finally { store.close(); }
  }, { id: initial.currentId, generation: initial.generation, data: b.data });
  const converged = await readStore(page);
  const done = page.waitForEvent('download');
  await page.getByRole('button', { name: '新版の全航海を書き出す' }).click();
  const buffer = await readFile(await (await done).path());
  const backup = { name: 'backup.json', mimeType: 'application/json', buffer };
  await chooser.setInputFiles(backup);
  await expect(page.getByRole('status')).toContainText('すべての航海が登録済みです');
  expect(await readStore(page)).toEqual(converged);

  const clean = await browser.newContext();
  try {
    const restore = await clean.newPage();
    await restore.goto(origin + '/import-preview.html');
    await restore.getByLabel('航海データのJSON').setInputFiles(backup);
    await restore.getByRole('button', { name: '取り込む' }).click();
    await expect(restore.getByRole('status')).toContainText('追加 2 件');
    const restored = await readStore(restore);
    expect(restored.voyages.map(v => v.recordId)).toEqual(converged.voyages.map(v => v.recordId));
    const beforeId = converged.voyages.find(v => v.id === converged.currentId).recordId;
    expect(restored.voyages.find(v => v.id === restored.currentId).recordId).toBe(beforeId);
    await restore.getByLabel('航海データのJSON').setInputFiles(backup);
    await expect(restore.getByRole('status')).toContainText('すべての航海が登録済みです');
    expect(await readStore(restore)).toEqual(restored);
  } finally {
    await clean.close();
  }
});

test('a conflicting parent on the same record ID rejects the entire file without writes', async ({ page }) => {
  const entry = { ...makeEntry('a', '架空A'), recordId: 'record', sourceRecordId: 'parent' };
  await page.goto(origin + '/import-preview.html');
  await page.evaluate(raw => localStorage.setItem('quete-de-100-jours', raw), raw);
  const picker = page.getByLabel('航海データのJSON');
  const confirm = page.getByRole('button', { name: '取り込む' });
  const status = page.getByRole('status');
  await picker.setInputFiles(fixtureFile([entry], 'a'));
  await confirm.click();
  await expect(status).toContainText('現在の航海：架空A');
  const before = await readStore(page);

  const conflicting = { ...entry, sourceRecordId: 'other' };
  await picker.setInputFiles(fixtureFile([makeEntry('b', '架空B'), conflicting], 'b'));
  await expect(status).toContainText('同じ記録IDの取り込み元を確認できませんでした');
  await expect(confirm).toBeHidden();
  expect(await readStore(page)).toEqual(before);
  expect(await page.evaluate(() => localStorage.getItem('quete-de-100-jours'))).toBe(raw);
});
test('council 2 opens on DAY 8 and its policy follows only the second week; journal saves preserve other records', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
  const entry = { ...makeEntry('main', '架空の島'), recordId: 'record-main', sourceRecordId: 'parent-main' };
  Object.assign(entry.data, {
    step: 'map', departedOn: '2026-12-07', names: { adventurer: '架空', fairy: '架空' },
    week: { quests: ['第1週の方針'] },
    journals: { '2026-12-14': { morningRulesSeen: true, future: ['保持'] } },
    councils: { 2: { future: ['保持'] } }
  });
  const other = makeEntry('other', '別の架空の島');
  await page.goto(origin + '/import-preview.html');
  await page.evaluate(raw => localStorage.setItem('quete-de-100-jours', raw), raw);
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([entry, other], 'main'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空の島');
  const initial = await readStore(page);
  await page.getByRole('link', { name: '新版の航海を開く' }).click();
  await page.getByRole('button', { name: '第2回 航路会議へ' }).click();
  await page.getByLabel('どんな一週間でしたか？').fill('架空の振り返り');
  await page.getByLabel('次週の方針 01').fill('第2週の方針');
  await page.getByRole('button', { name: '会議の内容を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await page.reload();
  await page.getByRole('button', { name: '第2回 航路会議へ' }).click();
  await expect(page.getByLabel('どんな一週間でしたか？')).toHaveValue('架空の振り返り');
  await page.getByRole('button', { name: '海図へ戻る' }).click();
  await page.getByRole('button', { name: '朝の航海日誌', exact: true }).click();
  await expect(page.getByText('第1週の方針',{ exact: true })).toBeVisible();
  await expect(page.getByText('第2週の方針',{ exact: true })).toHaveCount(0);

  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00'));
  await page.reload();
  await page.getByRole('button', { name: '朝の航海日誌', exact: true }).click();
  await page.getByRole('button', { name: '朝の航海日誌へ' }).click();
  await expect(page.getByText('第2週の方針',{ exact: true })).toBeVisible();
  await expect(page.getByText('第1週の方針',{ exact: true })).toHaveCount(0);
  await expect(page.getByLabel('日誌の日付').locator('option').last()).toHaveValue('10');
  await page.getByLabel('今の私', { exact: true }).fill('架空の朝');
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await page.getByRole('button', { name: '海図へ', exact: true }).click();
  await page.getByRole('button', { name: '夜の航海日誌', exact: true }).click();
  await page.getByLabel('今日のタイトル', { exact: true }).fill('架空の夜');
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await page.getByLabel('相棒からもらった言葉（任意）').fill('架空の贈り物');
  await page.getByRole('button', { name: '贈り物を保存する' }).click();
  await expect.poll(async () => {
    const snapshot = await readStore(page);
    return snapshot.voyages.find(voyage => voyage.id === snapshot.currentId).data.journals['2026-12-16'].gift;
  }).toBe('架空の贈り物');

  await page.clock.setFixedTime(new Date('2027-03-16T12:00:00'));
  await page.reload();
  await expect(page.getByText('DAY 100 / 100')).toBeVisible();
  await expect(page.getByRole('button', { name: '朝の航海日誌', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: '夜の航海日誌', exact: true })).toBeDisabled();
  await page.getByText('第2週　DAY 9–15', { exact: true }).click();
  await page.getByRole('button', { name: 'DAY 15', exact: true }).click();
  await page.getByRole('button', { name: '夜の航海日誌', exact: true }).click();
  await expect(page.getByLabel('日誌の日付').locator('option').last()).toHaveAttribute('value', '99');
  await page.getByLabel('日誌の日付').selectOption('10');
  await expect(page.getByLabel('今日のタイトル', { exact: true })).toHaveValue('架空の夜');
  await expect(page.getByLabel('相棒からもらった言葉（任意）')).toHaveValue('架空の贈り物');

  const final = await readStore(page);
  const saved = final.voyages.find(voyage => voyage.id === final.currentId).data;
  expect(saved.councils[2]).toEqual({ future: ['保持'], reflection: '架空の振り返り', quests: ['第2週の方針'] });
  expect(saved.journals['2026-12-14']).toEqual(entry.data.journals['2026-12-14']);
  expect(saved.journals['2026-12-16'].morning.present).toBe('架空の朝');
  expect(final.voyages.find(voyage => voyage.id !== final.currentId))
    .toEqual(initial.voyages.find(voyage => voyage.id !== initial.currentId));
  expect(await page.evaluate(() => localStorage.getItem('quete-de-100-jours'))).toBe(raw);

  await page.goto(origin + '/import-preview.html');
  const downloaded = page.waitForEvent('download');
  await page.locator('#export').click();
  const archive = JSON.parse(await readFile(await (await downloaded).path(), 'utf8'));
  expect(archive.currentId).toBe(final.currentId);
  expect(archive.voyages).toEqual(final.voyages);
  const current = archive.voyages.find(voyage => voyage.id === archive.currentId);
  expect(current.sourceRecordId).toBe('parent-main');
  const file = page.getByLabel('航海データのJSON');
  const status = page.getByRole('status');
  await file.setInputFiles(fixtureFile(archive.voyages, archive.currentId));
  await expect(status).toContainText('すべての航海が登録済みです');
  expect(await readStore(page)).toEqual(final);
  current.sourceRecordId = 'wrong-parent';
  await file.setInputFiles(fixtureFile(archive.voyages, archive.currentId));
  await expect(status).toContainText('同じ記録IDの取り込み元を確認できませんでした');
  expect(await readStore(page)).toEqual(final);
});

test('incompatible council values are not imported or overwritten by the council form', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
  const entry = makeEntry('main', '架空の島');
  Object.assign(entry.data, {
    step: 'map', departedOn: '2026-12-07', names: { adventurer: '架空', fairy: '架空' }
  });
  const malformed = structuredClone(entry);
  malformed.data.councils = { 2: { reflection: { unknown: 'retain' }, quests: [null, 'B'], future: true } };
  await page.goto(origin + '/import-preview.html');
  await page.evaluate(raw => localStorage.setItem('quete-de-100-jours', raw), raw);
  const picker = page.getByLabel('航海データのJSON');
  const empty = await readStore(page);
  await picker.setInputFiles(fixtureFile([makeEntry('other', '別航海'), malformed], 'main'));
  await expect(page.getByRole('status')).toContainText('航路会議の記録を保持できない形式');
  expect(await readStore(page)).toEqual(empty);

  // Simulate a record that was accepted by the prior version.
  await page.evaluate(async entry => {
    const { openVoyageStore } = await import('/app/voyage-store.js');
    const store = await openVoyageStore(indexedDB);
    try {
      await store.commit({ operationId: 'legacy-fixture', expectedGeneration: 0, currentId: entry.id, additions: [entry] });
    } finally {
      store.close();
    }
  }, malformed);
  const before = await readStore(page);
  const downloads = [];
  page.on('download', download => downloads.push(download));
  await page.locator('#export').click();
  await expect(page.getByRole('status')).toContainText('復元用のバックアップを書き出せません');
  expect(downloads).toHaveLength(0);
  expect(await readStore(page)).toEqual(before);
  await page.getByRole('link', { name: '新版の航海を開く' }).click();
  await page.getByRole('button', { name: '第2回 航路会議へ' }).click();
  const reflection = page.getByLabel('どんな一週間でしたか？');
  await expect(page.getByText('ブラウザのデータを削除せず、以前のバックアップがあれば保管してください。', { exact: false })).toBeVisible();
  await reflection.fill('保持する入力');
  await page.getByRole('button', { name: '会議の内容を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('既存の航路会議の記録を保護するため、保存できません');
  await expect(reflection).toHaveValue('保持する入力');
  expect(await readStore(page)).toEqual(before);
  expect(await page.evaluate(() => localStorage.getItem('quete-de-100-jours'))).toBe(raw);
});

test('the legacy settings lead through manual migration and back to the unchanged original', async ({ page }) => {
  const legacy = { ...makeEntry('legacy', '架空の島').data, step: 'map',
    departedOn: '2026-12-07', names: { adventurer: '架空', fairy: '架空' } };
  const original = JSON.stringify(legacy);
  await page.goto(origin);
  await page.evaluate(raw => localStorage.setItem('quete-de-100-jours', raw), original);
  await page.reload();
  await page.locator('#home').click();
  await page.getByRole('button', { name: '設定' }).click();
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: '航海データを書き出す（JSON）' }).click();
  const buffer = await readFile(await (await downloadEvent).path());
  expect(buffer.toString('utf8')).toBe(original);
  await page.getByRole('button', { name: '新版の航海へ移行・再開' }).click();
  await page.getByLabel('航海データのJSON').setInputFiles({ name: 'legacy.json', mimeType: 'application/json', buffer });
  await expect(page.getByLabel('取り込み後の現在航海').locator('option:checked')).toHaveText('架空の島');
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空の島');
  await page.getByRole('link', { name: '新版の航海を開く' }).click();
  await expect(page.getByRole('heading', { name: '海図' })).toBeVisible();
  await expect(page.getByText('架空の島', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('quete-de-100-jours'))).toBe(original);
});

test('the last council unlocks on DAY 92 and its revised policy applies to DAY 99', async ({ page }) => {
  const entry = makeEntry('main', '架空の島');
  Object.assign(entry.data, {
    step: 'map', departedOn: '2026-12-07', names: { adventurer: '架空', fairy: '架空' },
    councils: { 13: { quests: ['第13週の方針'] } }
  });
  await page.clock.setFixedTime(new Date('2027-03-07T12:00:00'));
  await page.goto(origin + '/import-preview.html');
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([entry], 'main'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空の島');
  await page.getByRole('link', { name: '新版の航海を開く' }).click();
  const council = page.getByRole('button', { name: '第14回 航路会議へ', exact: true });
  await expect(council).toBeDisabled();
  await page.clock.setFixedTime(new Date('2027-03-08T12:00:00'));
  await page.reload();
  await council.click();
  await page.getByText('前週の方針と航海日誌', { exact: true }).click();
  await expect(page.getByText('第13週の方針', { exact: true })).toBeVisible();
  for (const policy of ['第14週の方針', '改訂した第14週の方針']) {
    await page.getByLabel('次週の方針 01').fill(policy);
    await page.getByRole('button', { name: '会議の内容を保存する' }).click();
    await expect(page.locator('#notice')).toContainText('保存しました');
  }
  await page.clock.setFixedTime(new Date('2027-03-15T12:00:00'));
  await page.reload();
  await page.getByRole('button', { name: '朝の航海日誌', exact: true }).click();
  await page.getByRole('button', { name: '朝の航海日誌へ' }).click();
  await expect(page.getByText('改訂した第14週の方針', { exact: true })).toBeVisible();
  await page.getByLabel('今の私', { exact: true }).fill('最後の朝');
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await page.reload();
  await page.getByRole('button', { name: '朝の航海日誌', exact: true }).click();
  await expect(page.getByLabel('今の私', { exact: true })).toHaveValue('最後の朝');
});

test('daily journals work without councils at mid-voyage and DAY 99, including full backup restore', async ({ page, browser }) => {
  const entry = { ...makeEntry('daily', '架空の日常航海'), recordId: 'stable-daily', sourceRecordId: 'parent-daily' };
  Object.assign(entry.data, {
    step: 'map', departedOn: '2026-12-07', names: { adventurer: '架空', fairy: '架空' },
    journals: { '2026-12-08': { gift: '元の贈り物', future: { keep: null } } }
  });
  const other = makeEntry('other', '別の架空航海');
  await page.clock.setFixedTime(new Date('2027-01-25T12:00:00'));
  await page.goto(origin + '/import-preview.html');
  await page.evaluate(raw => localStorage.setItem('quete-de-100-jours', raw), raw);
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([entry, other], 'daily'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空の日常航海');
  const original = await readStore(page);
  await page.getByRole('link', { name: '新版の航海を開く' }).click();
  await expect(page.getByText('DAY 50 / 100', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '朝の航海日誌', exact: true }).click();
  await page.getByRole('button', { name: '朝の航海日誌へ' }).click();
  await page.getByLabel('今の私', { exact: true }).fill('中盤の一言');
  await page.getByLabel('クエスト 01').fill('中盤のクエスト');
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await page.getByRole('button', { name: '海図へ', exact: true }).click();
  await page.getByRole('button', { name: '夜の航海日誌', exact: true }).click();
  await page.getByRole('checkbox', { name: '中盤のクエスト' }).check();
  await page.getByLabel('今日のタイトル', { exact: true }).fill('中盤の夜');
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await page.getByLabel('相棒からもらった言葉（任意）').fill('中盤の贈り物');
  await page.getByRole('button', { name: '贈り物を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');

  await page.clock.setFixedTime(new Date('2027-03-15T12:00:00'));
  await page.reload();
  await expect(page.getByText('DAY 99 / 100', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '夜の航海日誌', exact: true }).click();
  const title = page.getByLabel('今日のタイトル', { exact: true });
  await title.fill('最後の夜');
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await page.getByLabel('日誌の日付').selectOption('50');
  await expect(title).toHaveValue('中盤の夜');
  await expect(page.getByLabel('相棒からもらった言葉（任意）')).toHaveValue('中盤の贈り物');
  await expect(page.getByRole('checkbox', { name: '中盤のクエスト' })).toBeChecked();
  await title.fill('中盤の夜を再編集');
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');

  const saved = await readStore(page);
  const current = saved.voyages.find(voyage => voyage.id === saved.currentId);
  expect(current.data).not.toHaveProperty('councils');
  expect(current.data.journals['2027-01-25'].morning.present).toBe('中盤の一言');
  expect(current.data.journals['2027-01-25'].evening.title).toBe('中盤の夜を再編集');
  expect(current.data.journals['2027-03-15'].evening.title).toBe('最後の夜');
  expect(current.data.journals['2026-12-08']).toEqual(entry.data.journals['2026-12-08']);
  expect(saved.voyages.filter(voyage => voyage.id !== saved.currentId))
    .toEqual(original.voyages.filter(voyage => voyage.id !== original.currentId));
  expect(await page.evaluate(() => localStorage.getItem('quete-de-100-jours'))).toBe(raw);

  await page.goto(origin + '/import-preview.html');
  const downloaded = page.waitForEvent('download');
  await page.locator('#export').click();
  const archive = { name: 'daily.json', mimeType: 'application/json', buffer: await readFile(await (await downloaded).path()) };
  const clean = await browser.newContext();
  try {
    const restore = await clean.newPage();
    await restore.goto(origin + '/import-preview.html');
    const picker = restore.getByLabel('航海データのJSON');
    await picker.setInputFiles(archive);
    await restore.getByRole('button', { name: '取り込む' }).click();
    await expect(restore.getByRole('status')).toContainText('現在の航海：架空の日常航海');
    const restored = await readStore(restore);
    const withoutLocalIds = voyages => voyages.map(({ id, ...voyage }) => voyage)
      .sort((a, b) => a.recordId.localeCompare(b.recordId));
    expect(withoutLocalIds(restored.voyages)).toEqual(withoutLocalIds(saved.voyages));
    expect(restored.voyages.find(voyage => voyage.id === restored.currentId).recordId).toBe(current.recordId);
    await picker.setInputFiles(archive);
    await expect(restore.getByRole('status')).toContainText('すべての航海が登録済みです');
    expect(await readStore(restore)).toEqual(restored);
  } finally {
    await clean.close();
  }
});

test('evening journal omits quest checklist when day has no quests and preserves notes (#31)', async ({ page }) => {
  const entry = { ...makeEntry('empty-quests', '架空の無クエスト航海'), recordId: 'stable-empty-quests', sourceRecordId: 'parent-empty-quests' };
  Object.assign(entry.data, {
    step: 'map',
    departedOn: '2026-12-07',
    names: { adventurer: '架空', fairy: '架空' },
    journals: {
      '2026-12-08': { morning: { quests: ['昨日のクエスト', '', ''] } },
      '2026-12-09': { morning: { quests: ['', '   ', ''] } }
    }
  });
  await page.clock.setFixedTime(new Date('2026-12-09T12:00:00'));
  await page.goto(origin + '/import-preview.html');
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([entry], 'empty-quests'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空の無クエスト航海');

  await page.getByRole('link', { name: '新版の航海を開く' }).click();
  await expect(page.getByText('DAY 3 / 100', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '夜の航海日誌', exact: true }).click();

  await expect(page.getByRole('heading', { name: '今日のクエスト' })).toHaveCount(0);
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  const notes = page.getByLabel('今日について、ひとこと。', { exact: true });
  await expect(notes).toBeVisible();
  await notes.fill('静かな夜');
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');

  await page.reload();
  await page.getByRole('button', { name: '夜の航海日誌', exact: true }).click();
  await expect(page.getByRole('heading', { name: '今日のクエスト' })).toHaveCount(0);
  await expect(page.getByLabel('今日について、ひとこと。', { exact: true })).toHaveValue('静かな夜');

  await page.getByLabel('日誌の日付').selectOption('2');
  await expect(page.getByRole('heading', { name: '今日のクエスト' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: '昨日のクエスト' })).toBeVisible();

  const saved = await readStore(page);
  const current = saved.voyages.find(voyage => voyage.id === saved.currentId);
  expect(current.data.journals['2026-12-09'].evening.notes).toBe('静かな夜');
});

test('FIRST PORT opens on DAY 29, saves with unknown fields preserved, copies confirmed/draft text, and locks on DAY 50 (#15)', async ({ page }) => {
  const entry = { ...makeEntry('port-boundary', '架空の寄港地航海'), recordId: 'stable-port-boundary', sourceRecordId: 'parent-port-boundary' };
  Object.assign(entry.data, {
    step: 'map',
    departedOn: '2026-12-07',
    names: { adventurer: '架空', fairy: '架空' },
    ports: {
      '29': { futurePortNote: 'keep-29' },
      '50': { futureDraft: 'keep-50' }
    }
  });

  // DAY 28: FIRST PORT button is not open yet
  await page.clock.setFixedTime(new Date('2027-01-03T12:00:00'));
  await page.goto(origin + '/import-preview.html');
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([entry], 'port-boundary'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空の寄港地航海');
  await page.getByRole('link', { name: '新版の航海を開く' }).click();
  await expect(page.getByText('DAY 28 / 100', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '⚓ FIRST PORT（DAY29）' })).toBeDisabled();

  // DAY 29: FIRST PORT opens, saves, preserves unknown fields, and copies confirmed vs draft text
  await page.clock.setFixedTime(new Date('2027-01-04T12:00:00'));
  await page.reload();
  await expect(page.getByText('DAY 29 / 100', { exact: true })).toBeVisible();
  const portButton = page.getByRole('button', { name: '⚓ FIRST PORT（DAY29）' });
  const weekFour = page.locator('.port-week').filter({ has: portButton });
  const summary = weekFour.locator('summary');
  await expect(weekFour.locator('.port-footer').getByRole('button', { name: /FIRST PORT/ })).toBeVisible();
  await summary.click();
  await expect(weekFour.locator('details:not([open]) + button')).toBeVisible();
  await expect(portButton).toHaveCount(1);
  await summary.click();
  await expect(weekFour.locator('.port-footer button')).toHaveCount(2);
  await portButton.click();
  await expect(page.getByRole('heading', { name: 'Première escale / FIRST PORT / 最初の寄港地' })).toBeVisible();

  await page.getByLabel('今、私はどこにいる？', { exact: true }).fill('港で深呼吸');
  await page.getByLabel('ここまでの4週間の旅。どんな旅でしたか？ 名前をつけるとしたら、どんな名前をつけますか？', { exact: true }).fill('静かな湾');
  await page.getByRole('button', { name: '保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await expect(page.getByText('保存日：2027-01-04', { exact: true })).toBeVisible();

  const dialog = page.locator('dialog#prompt');
  const promptTextarea = dialog.locator('textarea');
  await page.getByRole('button', { name: '振り返りをコピー' }).click();
  await expect(dialog).toBeVisible();
  await expect(promptTextarea).toHaveValue(/FIRST PORT／最初の寄港地/);
  await expect(promptTextarea).toHaveValue(/節目：2027-01-04（DAY29）/);
  await expect(promptTextarea).toHaveValue(/保存日：2027-01-04/);
  await expect(promptTextarea).toHaveValue(/コピー日：2027-01-04/);
  await expect(promptTextarea).toHaveValue(/港で深呼吸/);
  await expect(promptTextarea).toHaveValue(/静かな湾/);
  await page.locator('#close').click();

  // Dirty draft copy omits savedOn and includes draft text without saving
  await page.getByLabel('小さな芽は、何に育った？', { exact: true }).fill('未保存の下書き');
  await page.getByRole('button', { name: '振り返りをコピー' }).click();
  await expect(dialog).toBeVisible();
  await expect(promptTextarea).toHaveValue(/未保存の下書き/);
  await expect(promptTextarea).toHaveValue(/コピー日：2027-01-04/);
  expect(await promptTextarea.inputValue()).not.toContain('保存日：');
  await page.locator('#close').click();

  const savedStore = await readStore(page);
  const current = savedStore.voyages.find(voyage => voyage.id === savedStore.currentId);
  expect(current.data.ports['29']).toEqual({
    futurePortNote: 'keep-29',
    whereAmI: '港で深呼吸',
    seaName: '静かな湾',
    savedOn: '2027-01-04'
  });
  expect(current.data.ports['50']).toEqual({ futureDraft: 'keep-50' });

  // Crossing DAY 49 -> DAY 50 while open refuses save, preserves draft for copy, and keeps IDB intact
  await page.clock.setFixedTime(new Date('2027-01-24T23:59:50'));
  await page.reload();
  await page.getByRole('button', { name: '⚓ FIRST PORT（DAY29）' }).click();
  await page.getByLabel('小さな芽は、何に育った？', { exact: true }).fill('境界越え下書き');
  await page.clock.setFixedTime(new Date('2027-01-25T00:00:05'));
  await page.getByRole('button', { name: '保存する' }).click();
  await expect(page.getByText('次の寄港日を迎えました。この港ではもう記入できません。入力した内容はコピーして残せます。')).toBeVisible();
  await expect(page.getByRole('button', { name: '保存する' })).toBeHidden();
  await page.getByRole('button', { name: '振り返りをコピー' }).click();
  await expect(promptTextarea).toHaveValue(/境界越え下書き/);
  await expect(promptTextarea).toHaveValue(/コピー日：2027-01-25/);
  await page.locator('#close').click();

  // Reloading on DAY 50 shows read-only view with saved entries and savedOn in copy
  await page.reload();
  await page.getByRole('button', { name: '⚓ FIRST PORT（DAY29）' }).click();
  await expect(page.getByText('この港は閲覧できます。記入期間は終了しました。')).toBeVisible();
  await expect(page.getByRole('button', { name: '保存する' })).toHaveCount(0);
  await expect(page.getByText('港で深呼吸', { exact: true })).toBeVisible();
  await expect(page.getByText('静かな湾', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '振り返りをコピー' }).click();
  await expect(promptTextarea).toHaveValue(/保存日：2027-01-04/);
  await expect(promptTextarea).toHaveValue(/コピー日：2027-01-25/);
  await page.locator('#close').click();

  expect(await readStore(page)).toEqual(savedStore);
});

test('FIRST PORT export and restore round-trips valid ports and rejects malformed port in JSON import (#15)', async ({ page, browser }) => {
  const entry = { ...makeEntry('port-roundtrip', '架空の港往復航海'), recordId: 'stable-port-roundtrip', sourceRecordId: 'parent-port-roundtrip' };
  Object.assign(entry.data, {
    step: 'map',
    departedOn: '2026-12-07',
    names: { adventurer: '架空', fairy: '架空' },
    ports: {
      '29': { whereAmI: '記録済みの港', seaName: '穏やかな海', savedOn: '2027-01-04', futurePortNote: 'keep-29' },
      '50': { futureDraft: 'keep-50' }
    }
  });

  await page.clock.setFixedTime(new Date('2027-01-25T12:00:00'));
  await page.goto(origin + '/import-preview.html');
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([entry], 'port-roundtrip'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空の港往復航海');

  const beforeExport = await readStore(page);
  const downloaded = page.waitForEvent('download');
  await page.locator('#export').click();
  const archive = { name: 'ports-archive.json', mimeType: 'application/json', buffer: await readFile(await (await downloaded).path()) };

  const clean = await browser.newContext();
  try {
    const restore = await clean.newPage();
    await restore.clock.setFixedTime(new Date('2027-01-25T12:00:00'));
    await restore.goto(origin + '/import-preview.html');

    // Malformed port in JSON import is rejected without writing to IDB
    const malformed = { ...makeEntry('bad-port', '不正な港'), recordId: 'stable-bad-port', sourceRecordId: 'parent-bad-port' };
    Object.assign(malformed.data, {
      step: 'map',
      departedOn: '2026-12-07',
      ports: { '29': { savedOn: '2027-02-30' } }
    });
    await restore.getByLabel('航海データのJSON').setInputFiles(fixtureFile([malformed], 'bad-port'));
    await expect(restore.getByRole('status')).toContainText('記録は更新していません');
    expect(await readStore(restore)).toEqual({
      currentId: null,
      generation: 0,
      verificationPending: false,
      voyages: []
    });

    // Valid exported archive restores intact and displays FIRST PORT on DAY 50
    await restore.getByLabel('航海データのJSON').setInputFiles(archive);
    await restore.getByRole('button', { name: '取り込む' }).click();
    await expect(restore.getByRole('status')).toContainText('現在の航海：架空の港往復航海');
    const restored = await readStore(restore);
    const stripLocalId = voyages => voyages.map(({ id, ...rest }) => rest);
    expect(stripLocalId(restored.voyages)).toEqual(stripLocalId(beforeExport.voyages));

    await restore.getByRole('link', { name: '新版の航海を開く' }).click();
    await restore.getByRole('button', { name: '⚓ FIRST PORT（DAY29）' }).click();
    await expect(restore.getByText('保存日：2027-01-04', { exact: true })).toBeVisible();
    await expect(restore.getByText('記録済みの港', { exact: true })).toBeVisible();
    await expect(restore.getByText('穏やかな海', { exact: true })).toBeVisible();
  } finally {
    await clean.close();
  }
});

test('FIRST PORT empty save records savedOn only, rejects blank copy, and renders read-only notice on DAY 50 (#15)', async ({ page }) => {
  const entry = { ...makeEntry('port-empty', '架空の空確定航海'), recordId: 'stable-port-empty', sourceRecordId: 'parent-port-empty' };
  Object.assign(entry.data, {
    step: 'map',
    departedOn: '2026-12-07',
    names: { adventurer: '架空', fairy: '架空' },
    ports: { '50': { futureDraft: 'keep-50' } }
  });

  await page.clock.setFixedTime(new Date('2027-01-04T12:00:00'));
  await page.goto(origin + '/import-preview.html');
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([entry], 'port-empty'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空の空確定航海');
  await page.getByRole('link', { name: '新版の航海を開く' }).click();

  const portButton = page.getByRole('button', { name: '⚓ FIRST PORT（DAY29）', exact: true });
  await expect(portButton).toBeVisible();
  await portButton.click();
  await expect(page.getByRole('heading', { name: 'Première escale / FIRST PORT / 最初の寄港地' })).toBeVisible();

  // Visiting without saving creates no record for DAY 29
  await page.getByRole('button', { name: '海図へ戻る' }).click();
  await expect(page.getByRole('button', { name: '⚓ FIRST PORT（DAY29）', exact: true })).toBeVisible();
  const visited = await readStore(page);
  expect(Object.hasOwn(visited.voyages.find(v => v.id === visited.currentId).data.ports ?? {}, '29')).toBe(false);

  // Blank copy is refused and does not open the prompt dialog
  await portButton.click();
  const dialog = page.locator('dialog#prompt');
  await page.getByRole('button', { name: '振り返りをコピー' }).click();
  await expect(page.locator('#notice')).toContainText('記入された内容はありません。');
  await expect(dialog).toBeHidden();

  // Explicit empty save writes savedOn only and keeps other ports intact
  await page.getByRole('button', { name: '保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存しました');
  await expect(page.getByText('保存日：2027-01-04', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '振り返りをコピー' }).click();
  await expect(page.locator('#notice')).toContainText('記入された内容はありません。');
  await expect(dialog).toBeHidden();

  const savedStore = await readStore(page);
  const current = savedStore.voyages.find(voyage => voyage.id === savedStore.currentId);
  expect(current.data.ports).toEqual({
    '29': { savedOn: '2027-01-04' },
    '50': { futureDraft: 'keep-50' }
  });

  await page.getByRole('button', { name: '海図へ戻る' }).click();
  await expect(page.getByRole('button', { name: '⚓ FIRST PORT（DAY29） 記録済み', exact: true })).toBeVisible();

  // On DAY 50, empty saved record shows read-only empty notice and preserves store
  await page.clock.setFixedTime(new Date('2027-01-25T12:00:00'));
  await page.reload();
  await page.getByRole('button', { name: '⚓ FIRST PORT（DAY29） 記録済み', exact: true }).click();
  await expect(page.getByText('この港は閲覧できます。記入期間は終了しました。')).toBeVisible();
  await expect(page.getByText('保存日：2027-01-04', { exact: true })).toBeVisible();
  await expect(page.getByText('記録済み・記入内容はありません。', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '保存する' })).toHaveCount(0);
  expect(await readStore(page)).toEqual(savedStore);
});

test('FIRST PORT refuses stale save after another tab switches voyage and preserves draft (#15)', async ({ page, context }) => {
  const a = makeEntry('port-a', '架空の港A');
  const b = makeEntry('port-b', '架空の港B');
  for (const entry of [a, b]) Object.assign(entry.data, {
    step: 'map',
    departedOn: '2026-12-07',
    names: { adventurer: '架空', fairy: '架空' }
  });

  await page.clock.setFixedTime(new Date('2027-01-04T12:00:00'));
  await page.goto(origin + '/import-preview.html');
  await page.evaluate(raw => localStorage.setItem('quete-de-100-jours', raw), raw);
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([a, b], 'port-a'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空の港A');
  await page.getByRole('link', { name: '新版の航海を開く' }).click();

  await page.getByRole('button', { name: '⚓ FIRST PORT（DAY29）', exact: true }).click();
  const field = page.getByLabel('今、私はどこにいる？', { exact: true });
  await field.fill('消えてはいけない港の下書き');

  const other = await context.newPage();
  await other.goto(origin + '/import-preview.html');
  await other.getByLabel('航海データのJSON').setInputFiles(fixtureFile([b], 'port-b'));
  await other.getByLabel('取り込み後の現在航海').selectOption({ label: '架空の港B' });
  await other.getByRole('button', { name: '現在の航海を切り替える' }).click();
  await expect(other.getByRole('status')).toContainText('現在の航海：架空の港B');
  const switched = await readStore(other);

  await page.getByRole('button', { name: '保存する' }).click();
  await expect(page.locator('#notice')).toContainText('保存先が変更されたか確認中');
  await expect(field).toHaveValue('消えてはいけない港の下書き');
  await expect(field).toBeEditable();
  expect(await readStore(other)).toEqual(switched);
  expect(await page.evaluate(() => localStorage.getItem('quete-de-100-jours'))).toBe(raw);

  await page.getByRole('button', { name: '振り返りをコピー' }).click();
  const dialog = page.locator('dialog#prompt');
  const promptTextarea = dialog.locator('textarea');
  await expect(dialog).toBeVisible();
  await expect(promptTextarea).toHaveValue(/消えてはいけない港の下書き/);
  await expect(promptTextarea).toHaveValue(/下書き（未保存）/);
  expect(await promptTextarea.inputValue()).not.toContain('保存日：');
  await page.locator('#close').click();

  // Leaving with unsaved draft asks for confirmation before discarding
  await page.getByRole('button', { name: '海図へ戻る' }).click();
  await expect(page.locator('dialog#discard-draft')).toBeVisible();
  await expect(field).toHaveValue('消えてはいけない港の下書き');
});

test('losing response after applied commit retains input and retries with the same operationId (#47)', async ({ page }) => {
  await page.route('**/app/voyage-store.js', async route => {
    const response = await route.fetch();
    const source = await response.text();
    const wrapped = source.replace('export function openVoyageStore(', 'function _openVoyageStore(') + `
export async function openVoyageStore(indexedDB) {
  const store = await _openVoyageStore(indexedDB);
  window.__commitCalls ??= [];
  return {
    ...store,
    async commit(plan) {
      const result = await store.commit(plan);
      if (window.__armCommitFailure) {
        window.__commitCalls.push({
          operationId: plan.operationId,
          expectedGeneration: plan.expectedGeneration,
          result
        });
        if (!window.__commitFailedOnce) {
          window.__commitFailedOnce = true;
          throw new Error('Simulated response loss');
        }
      }
      return result;
    }
  };
}
`;
    await route.fulfill({ response, body: wrapped });
  });

  const a = { ...makeEntry('retry-a', '架空の航海A'), recordId: 'stable-retry-a', sourceRecordId: 'parent-retry-a' };
  const b = { ...makeEntry('retry-b', '架空の航海B'), recordId: 'stable-retry-b', sourceRecordId: 'parent-retry-b' };
  Object.assign(a.data, { step: 'map', departedOn: '2026-12-07', names: { adventurer: '架空A', fairy: '架空A' } });
  Object.assign(b.data, { step: 'map', departedOn: '2026-12-07', names: { adventurer: '架空B', fairy: '架空B' } });

  await page.clock.setFixedTime(new Date('2026-12-08T12:00:00'));
  await page.goto(origin + '/import-preview.html');
  await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([a, b], 'retry-a'));
  await page.getByRole('button', { name: '取り込む' }).click();
  await expect(page.getByRole('status')).toContainText('現在の航海：架空の航海A');
  const before = await readStore(page);
  const otherBefore = before.voyages.find(voyage => voyage.recordId === 'stable-retry-b');

  await page.getByRole('link', { name: '新版の航海を開く' }).click();
  await expect(page.getByText('DAY 2 / 100', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '夜の航海日誌', exact: true }).click();
  const title = page.getByLabel('今日のタイトル', { exact: true });
  await title.fill('応答喪失テスト');

  // First save: commit succeeds in IDB, then response is lost
  await page.evaluate(() => { window.__armCommitFailure = true; });
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toHaveText('保存結果を確認できませんでした。入力を保持しています。同じ内容で再試行できます。');
  await expect(title).toHaveValue('応答喪失テスト');
  await expect(title).toBeEditable();

  const afterFirst = await readStore(page);
  expect(afterFirst.generation).toBe(before.generation + 1);
  expect(afterFirst.voyages.find(voyage => voyage.id === afterFirst.currentId).data.journals['2026-12-08'].evening.title)
    .toBe('応答喪失テスト');
  expect(afterFirst.voyages.find(voyage => voyage.recordId === 'stable-retry-b')).toEqual(otherBefore);

  // Retry without re-entering: reuses operationId and receives already-applied
  await page.getByRole('button', { name: '日誌を保存する' }).click();
  await expect(page.locator('#notice')).toHaveText('保存しました。別のブラウザには保存されません。');

  const calls = await page.evaluate(() => window.__commitCalls);
  expect(calls).toHaveLength(2);
  expect(calls[1].operationId).toBe(calls[0].operationId);
  expect(calls[1].expectedGeneration).toBe(calls[0].expectedGeneration);
  expect(calls.map(call => call.result)).toEqual(['applied', 'already-applied']);

  const afterRetry = await readStore(page);
  expect(afterRetry).toEqual(afterFirst);
});

test.describe('Port navigation on a narrow map (#15)', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 760 } });

  test('keeps one entry, correct council and unchanged records across weeks', async ({ page }) => {
    const entry = makeEntry('map-port', '架空の海図');
    Object.assign(entry.data, {
      step: 'map', departedOn: '2026-12-07', names: { adventurer: '架空', fairy: '架空' },
      ports: { '29': { whereAmI: '架空の港', savedOn: '2027-01-04' } }
    });
    const setDay = day => page.clock.setFixedTime(new Date(2026, 11, 6 + day, 12));
    await setDay(28);
    await page.goto(origin + '/import-preview.html');
    await page.getByLabel('航海データのJSON').setInputFiles(fixtureFile([entry], entry.id));
    await page.getByRole('button', { name: '取り込む' }).click();
    await expect(page.getByRole('status')).toContainText('現在の航海：架空の海図');
    await page.getByRole('link', { name: '新版の航海を開く' }).click();
    await expect(page.getByText('DAY 28 / 100', { exact: true })).toBeVisible();
    const before = await readStore(page);
    await expect(page.getByRole('button', { name: /FIRST PORT/ })).toBeDisabled();
    for (const [week, day] of [[4, 29], [7, 50], [11, 78]]) {
      await setDay(day);
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
      await expect(page.getByText('DAY ' + day + ' / 100', { exact: true })).toBeVisible();
      const row = page.locator('.port-week').filter({ hasText: '第' + week + '週' });
      const summary = row.locator('summary');
      const port = row.getByRole('button', { name: week === 4 ? /FIRST PORT.*記録済み/ : /準備中/ });
      const council = row.getByRole('button', { name: '第' + (week + 1) + '回 航路会議へ' });
      async function checkLayout(open) {
        await expect(port).toHaveCount(1);
        await expect(row.locator(open ? '.port-footer button:last-child' : 'details:not([open]) + button')).toBeVisible();
        for (const size of ['100%', '200%']) {
          await page.evaluate(value => { document.documentElement.style.fontSize = value; }, size);
          const a = await (open ? council : summary).boundingBox();
          const b = await port.boundingBox();
          expect(a.y + a.height <= b.y + 1 || a.x + a.width <= b.x + 1).toBeTruthy();
          expect(b.x).toBeGreaterThanOrEqual(0);
          expect(b.x + b.width).toBeLessThanOrEqual(320);
          expect(await row.evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
        }
      }
      await checkLayout(true);
      await summary.focus();
      await expect(summary).toBeFocused();
      await summary.press('Enter');
      await checkLayout(false);
      await summary.tap();
      await checkLayout(true);
      if (week === 4) {
        await port.focus();
        await expect(port).toBeFocused();
        await port.tap();
        await expect(page.getByLabel('今、私はどこにいる？')).toHaveValue('架空の港');
        await page.getByRole('button', { name: '海図へ戻る' }).tap();
        await checkLayout(true);
      } else {
        await expect(port).toBeDisabled();
      }
      await council.tap();
      await expect(page.getByRole('heading', { name: '第' + (week + 1) + '回 航路会議' })).toBeVisible();
      await page.getByRole('button', { name: '海図へ戻る' }).tap();
      expect(await readStore(page)).toEqual(before);
    }
  });
});
