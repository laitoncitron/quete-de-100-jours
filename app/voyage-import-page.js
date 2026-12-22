import { UneditableCouncilError } from './voyage-council-transaction.js';
import { UneditablePortError } from './voyage-port-transaction.js';
import { VoyageProvenanceConflict } from './voyage-import-plan.js';
import { commitImport, parseImportFile, previewImport } from './voyage-import-preview.js';
import { writeVoyageArchiveEnvelope } from './voyage-import-v2.js';
import { openVoyageStore, VoyageStoreConflict } from './voyage-store.js';

const byId = id => document.getElementById(id);
const file = byId('file');
const status = byId('status');
const section = byId('preview');
const current = byId('current');
const confirm = byId('confirm');
let store;
let archive;
let preview;
let operationId;

function setBusy(busy) {
  for (const id of ['file', 'confirm', 'cancel', 'current', 'export']) byId(id).disabled = busy;
}

function resetPreview() {
  section.hidden = true;
  archive = preview = operationId = undefined;
}

function voyageName(voyage) {
  return voyage.data.destination?.name || '準備中の航海';
}

async function renderPreview() {
  preview = await previewImport(store, archive);
  operationId = crypto.randomUUID();
  const count = preview.additions.length;
  const skipped = preview.entries.length - count;
  byId('counts').textContent = '追加 ' + count + ' 件、登録済み ' + skipped + ' 件';
  byId('records').replaceChildren(...preview.entries.map((entry, index) => {
    const item = document.createElement('li');
    const voyage = archive.voyages[index];
    const kind = { duplicate: '登録済み', conflict: '同じ元IDの別記録として追加', unidentified: '出典未確定・別航海として追加', new: '追加' };
    const journals = Object.keys(voyage.data.journals).length;
    item.textContent = voyageName(voyage) + '（日誌のある日 ' + journals + ' 日）— ' + kind[entry.kind];
    return item;
  }));

  const voyages = [...preview.existingVoyages, ...preview.additions];
  current.replaceChildren(new Option('現在の航海を維持', ''),
    ...voyages.map(voyage => new Option(voyageName(voyage), voyage.id)));
  if (preview.existingVoyages.length === 0) {
    current.value = preview.suggestedCurrentId ?? (count === 1 ? preview.additions[0].id : '');
    current.options[0].textContent = '現在にする航海を選ぶ';
  }
  confirm.hidden = count === 0;
  confirm.textContent = count === 0 ? '現在の航海を切り替える' : '取り込む';
  if (count === 0) {
    await commitImport(store, preview, undefined, operationId);
    if (skipped === 0) {
      resetPreview();
      file.value = '';
      status.textContent = '取り込める航海がありません。現在の記録は変更されていません。';
      return;
    }
    status.textContent = 'すべての航海が登録済みです。新しく追加する記録はありません。';
  }
  section.hidden = false;
}

current.onchange = () => {
  if (preview?.additions.length === 0) {
    confirm.hidden = !current.value || current.value === preview.currentId;
  }
};

file.onchange = async () => {
  resetPreview();
  status.textContent = '';
  if (!file.files.length) return;
  setBusy(true);
  try {
    archive = parseImportFile(await file.files[0].text());
    store ??= await openVoyageStore(indexedDB);
    await renderPreview();
  } catch (error) {
    resetPreview();
    file.value = '';
    if (error instanceof UneditableCouncilError) {
      status.textContent = '航路会議の記録を保持できない形式です。記録は更新していません。';
      return;
    }
    if (error instanceof UneditablePortError) {
      status.textContent = '寄港地の記録を保持できない形式です。記録は更新していません。';
      return;
    }
    status.textContent = error instanceof VoyageProvenanceConflict
      ? '同じ記録IDの取り込み元を確認できませんでした。記録は更新していません。'
      : 'ファイルを検証できないか、保存状態を確認できませんでした。記録は更新していません。';
  } finally {
    setBusy(false);
  }
};

byId('cancel').onclick = () => {
  resetPreview();
  file.value = '';
  status.textContent = '取り込みを取り消しました。';
};

confirm.onclick = async () => {
  if (!preview || confirm.hidden) return;
  const selected = current.value || undefined;
  if (preview.existingVoyages.length === 0 && preview.additions.length && !selected) {
    status.textContent = '現在にする航海を選んでください。';
    return;
  }
  setBusy(true);
  try {
    const count = preview.additions.length;
    const result = await commitImport(store, preview, selected, operationId);
    const snapshot = await store.read();
    const active = snapshot.voyages.find(voyage => voyage.id === snapshot.currentId);
    resetPreview();
    file.value = '';
    status.textContent = result === 'unchanged'
      ? 'すべての航海が登録済みです。新しく追加する記録はありません。'
      : '追加 ' + count + ' 件。現在の航海：' + (active ? voyageName(active) : '未選択');
  } catch (error) {
    if (error instanceof VoyageStoreConflict) {
      section.hidden = true;
      try {
        await renderPreview();
        if (preview?.additions.length) {
          status.textContent = '保存状態が変わりました。内容と現在航海の指定を確認し直してください。';
        }
      } catch {
        status.textContent = '保存状態を確認できません。現在の記録は表示を更新せず保護しています。';
      }
    } else {
      status.textContent = '取り込み結果を確認できませんでした。同じ操作を再試行できます。';
    }
  } finally {
    setBusy(false);
  }
};

byId('export').onclick = async () => {
  setBusy(true);
  try {
    store ??= await openVoyageStore(indexedDB);
    const { voyages, currentId, verificationPending } = await store.read();
    if (verificationPending) throw new Error('Voyage storage is awaiting verification');
    const source = writeVoyageArchiveEnvelope({ voyages, currentId });
    parseImportFile(source);
    const url = URL.createObjectURL(new Blob([source], { type: 'application/json' }));
    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = 'quete-voyages-v2.json';
      document.body.append(link);
      try { link.click(); } finally { link.remove(); }
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    status.textContent = '書き出しを開始しました。ファイルが保存されたことをご確認ください。';
  } catch {
    status.textContent = '一部の記録を確認できないため、復元用のバックアップを書き出せません。既存の記録は変更していません。';
  } finally {
    setBusy(false);
  }
};
