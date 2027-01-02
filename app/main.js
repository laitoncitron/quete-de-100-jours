import { islands, rules, fairyName } from './content.js';
import { dateForDay, localDate, voyageDay, journalAvailable, readVoyage, restartVoyage, updateVoyage, withJournal, lastJournalDay, storageKey, VoyageReadError, isReadableVoyage, journalFormChanges } from './model.js';
import { buildPrompt } from './prompt-builder.js';
import { routeFormats } from './prompts.js';
import { canOpenCouncil, councilForJournalDay, councilPeriod, previousCouncilWeek } from './council.js';
import { confirmedQuestsForJournal, hasEditableCouncil, UneditableCouncilError, withCouncil } from './voyage-council-transaction.js';
import { firstPortDay, canEditFirstPort, hasReadableFirstPort, UneditablePortError, withFirstPort } from './voyage-port-transaction.js';
import { firstPortCopyText, firstPortSections } from './port-content.js';
import { celebrate } from './celebration.js';
import { prepareVoyageSave } from './voyage-save-plan.js';
import { openVoyageStore, VoyageStoreConflict } from './voyage-store.js';

const byId = id => document.getElementById(id);
const app = byId('app');
const home = byId('home');
const dialog = byId('prompt');
const promptText = byId('promptText');
const notice = byId('notice');
const restartDialog = byId('restart-dialog');
const restartCancel = byId('restart-cancel');
const storageRiskMessage = '航海の記録は、今お使いのブラウザに保存されます。別の端末やブラウザには引き継がれません。ブラウザのデータを削除すると、航海の記録が失われることがあります。設定から航海データをJSONファイルに書き出せます。設定の移行メニューから新版に取り込めます。';
// Set to false to release the council preview without the DAY 9 preview.
const dayNinePreviewEnabled = true;
const copyOnlyNotice = '入力はアプリに保存されません。画面を離れる前にコピーし、メモなどに貼り付けて残してください。';
const useNewStorage = new URLSearchParams(location.search).get('storage') === 'v2';
const latestJournalDay = useNewStorage ? councilPeriod(14).lastDay : lastJournalDay;
const showsDayNinePreview = !useNewStorage && dayNinePreviewEnabled;
let voyageStore;
let activeSnapshot;
let pendingSave;
let saving = false;
let voyage;
let voyageReadFailed = false;
let refreshMapDate;
let mapDateTimer;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, action, style = '') {
  const node = element('button', text, style);
  node.type = 'button';
  node.disabled = !action;
  if (action) node.addEventListener('click', () => runVoyageAction(action));
  return node;
}

function field(label, value = '', { single = false, placeholder = '' } = {}) {
  const wrapper = element('label', label);
  const input = element(single ? 'input' : 'textarea');
  input.value = value;
  input.placeholder = placeholder;
  wrapper.append(input);
  return { wrapper, input, value: () => input.value.trim() };
}

function confirmDiscard(next, ...fields) {
  const initialValues = fields.map(field => field.value());
  return () => {
    if (fields.every((field, index) => field.value() === initialValues[index])) {
      next();
      return;
    }
    const dialog = byId('discard-draft');
    byId('discard-confirm').onclick = () => {
      dialog.close();
      runVoyageAction(next);
    };
    dialog.showModal();
  };
}

byId('discard-cancel').onclick = () => byId('discard-draft').close();

function actions(...buttons) {
  const row = element('div', undefined, 'actions');
  row.append(...buttons);
  app.append(row);
}

function page(title, subtitle, style = '') {
  refreshMapDate = undefined;
  clearTimeout(mapDateTimer);
  app.className = style;
  const heading = element('h1', title);
  heading.tabIndex = -1;
  app.replaceChildren(heading);
  if (subtitle) app.append(element('p', subtitle, 'center'));
  home.hidden = voyage?.step !== 'map';
  home.onclick = () => runVoyageAction(ship);
  heading.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  notice.textContent = '';
}

const voyageReadMessage = '保存済みのデータを保護するため、更新と初期化を停止しました。入力中の内容があれば手元に控え、ページを再読み込みしてください。';

function protectVoyage() {
  voyageReadFailed = true;
  byId('restart').disabled = true;
  home.hidden = true;
  refreshMapDate = undefined;
  clearTimeout(mapDateTimer);
  notice.textContent = voyageReadMessage;
}

function runVoyageAction(action) {
  if (voyageReadFailed || saving) return;
  try {
    action();
  } catch {
    protectVoyage();
  }
}

function save(update, next, { showConfirmation = false } = {}) {
  if (voyageReadFailed) return false;
  if (useNewStorage) return saveToNewStore(update, next, showConfirmation);
  try {
    voyage = updateVoyage(localStorage, update);
  } catch (error) {
    if (error instanceof VoyageReadError) {
      protectVoyage();
      return false;
    }
    notice.textContent = '保存できませんでした。ブラウザの保存設定や空き容量を確認してください。';
    return false;
  }
  next?.();
  if (showConfirmation) {
    notice.textContent = '保存しました。別のブラウザには保存されません。';
  }
  return true;
}

async function saveToNewStore(update, next, showConfirmation) {
  if (saving) return false;
  saving = true;
  notice.textContent = '';
  try {
    const data = update(voyage);
    const { plan, retry } = prepareVoyageSave(data, activeSnapshot, pendingSave);
    pendingSave = retry;
    await voyageStore.commit(plan);
    activeSnapshot = { ...activeSnapshot, generation: plan.expectedGeneration + 1 };
    voyage = data;
    pendingSave = undefined;
    next?.();
    if (showConfirmation) notice.textContent = '保存しました。別のブラウザには保存されません。';
    return true;
  } catch (error) {
    if (error instanceof UneditablePortError) {
      notice.textContent = '既存の寄港地の記録を保護するため、保存できません。入力はこの画面に残っています。';
      return false;
    }
    if (error instanceof UneditableCouncilError) {
      notice.textContent = '既存の航路会議の記録を保護するため、保存できません。入力はこの画面に残っています。';
      return false;
    }
    notice.textContent = error instanceof VoyageStoreConflict
      ? '保存先が変更されたか確認中です。入力を手元に控え、再読み込みして最新の航海を確認してください。'
      : '保存結果を確認できませんでした。入力を保持しています。同じ内容で再試行できます。';
    return false;
  } finally {
    saving = false;
  }
}

function patch(values, next) {
  return save(current => ({ ...current, ...values }), next);
}

function advance(step, values = {}) {
  patch({ ...values, step }, resume);
}

byId('restart').onclick = () => {
  if (voyageReadFailed || useNewStorage) return;
  const departed = Boolean(voyage?.departedOn);
  byId('restart-title').textContent = departed
    ? '現在の航海を終了して、新しく始めますか？'
    : '現在の旅の準備をやり直しますか？';
  byId('restart-warning').textContent = departed
    ? 'これまでの航海日誌や目的地、航路会議など、現在の旅の記録がすべて削除されます。現在のバージョンでは、宝箱への保存やバックアップ・復元はできません。削除した記録は元に戻せません。'
    : 'これまでに入力した島の願いや目的地など、旅の準備の記録が削除されます。削除した記録は元に戻せません。';
  restartCancel.textContent = departed ? '航海を続ける' : '準備を続ける';
  restartDialog.showModal();
};

restartCancel.onclick = () => restartDialog.close();
byId('restart-confirm').onclick = () => {
  restartDialog.close();
  if (voyageReadFailed || useNewStorage) return;
  try {
    voyage = restartVoyage(localStorage);
  } catch (error) {
    if (error instanceof VoyageReadError) {
      protectVoyage();
      return;
    }
    notice.textContent = '航海を初期化できませんでした。ブラウザの保存設定を確認してください。';
    return;
  }
  runVoyageAction(resume);
};

function requireFields(...fields) {
  const empty = fields.find(field => !field.value());
  if (!empty) return true;
  notice.textContent = '入力してから進んでください。';
  empty.input.focus();
  return false;
}

function promptButton(label, id, options = () => ({}), title = '相棒への相談案') {
  return button(label, () => {
    showCopyText(title, buildPrompt(id, voyage, options()));
  }, 'consult');
}

function showCopyText(title, text) {
  dialog.querySelector('h2').textContent = title;
  promptText.value = text;
  byId('copy-status').textContent = '';
  dialog.showModal();
}

function illustration(id, options, label = 'イラスト用プロンプト') {
  return promptButton(label, id, options, 'イラスト用プロンプト');
}

byId('close').onclick = () => dialog.close();
byId('copy').onclick = async () => {
  const status = byId('copy-status');
  try {
    await navigator.clipboard.writeText(promptText.value);
    status.textContent = 'コピーしました。';
  } catch {
    promptText.focus();
    promptText.select();
    promptText.setSelectionRange(0, promptText.value.length);
    status.textContent = '本文を選択しました。端末のコピー操作でコピーしてください。';
  }
};
function intro() {
  page('Quête de 100 jours', '100日間の航海');
  app.append(element('p', '始まりを祝う。\n途中を楽しむ。\n到着を祝う。\n旅を宝物にする。', 'panel center'));
  actions(button('旅の準備を始める', () => advance('preparation')));
  app.append(promptButton('相棒に相談', 'P01'));
}

function preparation() {
  page('旅の準備を始める前に');
  app.append(
    element('p', '初日は、航海の目的地を決めるために1時間ほどかかります。時間は目安です。ご自分のペースで進めてください。'),
    element('p', 'よければ、お気に入りの飲み物を用意して、ゆっくり旅の準備を楽しみましょう。'),
    element('p', storageRiskMessage, 'panel')
  );
  actions(button('六つの島を巡る', () => advance('islands')),
    button('戻る', () => advance('intro'), 'secondary'));
  app.append(promptButton('相棒に相談', 'P01'));
}

function tiles(items) {
  const grid = element('div', undefined, 'grid');
  for (const [name, icon, open] of items) {
    const tile = button(name, open, 'tile');
    const decoration = element('span', icon);
    decoration.setAttribute('aria-hidden', 'true');
    tile.prepend(decoration);
    grid.append(tile);
  }
  app.append(grid);
}

function islandList() {
  page('六つの島を巡る');
  app.append(element('p', '100日後、どんな世界にいたいですか？\n六つの島を、心向くまま巡ってみましょう。\nすべての島を訪れなくても、大丈夫。', 'multiline'));
  tiles(islands.map(([name, icon], index) => [name, icon, () => islandPage(index)]));
  actions(button('今の私へ', () => advance('present')),
    button('戻る', () => advance('preparation'), 'secondary'));
  app.append(promptButton('相棒に相談', 'P01'));
}

function islandPage(index) {
  const [name, , question, hint] = islands[index];
  page(name, question);
  const note = field('100日後のあなた', voyage.islands[index], { placeholder: '思い浮かんだことを、自由に書いてみましょう。' });
  app.append(element('p', hint, 'muted'), note.wrapper);
  actions(button('保存して島の一覧へ', () => save(current => ({
    ...current, islands: { ...current.islands, [index]: note.value() }
  }), islandList, { showConfirmation: true })), button('戻る', confirmDiscard(islandList, note), 'secondary'));
  app.append(promptButton('相棒に相談', 'P02', () => ({ island: index })));
}

function presentPage() {
  page('今の私', '今は、どんな私だと思っている？');
  const present = field('今の私（必須）', voyage.present);
  app.append(present.wrapper);
  actions(button('目的地を考える', () => {
    if (requireFields(present)) advance('destination', { present: present.value() });
  }), button('六つの島へ戻る', confirmDiscard(() => advance('islands'), present), 'secondary'));
  app.append(promptButton('相棒に相談', 'P03'));
}

function disclosure(title, ...children) {
  const details = element('details');
  details.append(element('summary', title), ...children);
  return details;
}

function destinationPage() {
  page('私が目指す島', '巡った島を見渡してみましょう。');
  const records = disclosure('六つの島の記録', ...islands.map(([name], index) => {
    const detail = disclosure(name, element('p', voyage.islands[index] || '未記入', 'multiline'));
    detail.open = true;
    return detail;
  }));
  records.open = true;
  const saved = voyage.destination ?? {};
  const future = field('100日後の未来／どんな自分で、どんなことを実現していますか？', saved.future,
    { placeholder: '島で見つけた願いを組み合わせても、全く新しいことでも。' });
  const why = field('なぜ、その未来を目指したいのですか？', saved.why, { placeholder: 'あなたにとって大切な理由。' });
  const name = field('目的地となる島に、名前をつけましょう。', saved.name, { single: true, placeholder: '島の名前' });
  const tagline = field('旅のキャッチコピー（任意）', saved.tagline, { single: true, placeholder: '今回の旅を、ひとことで。' });
  app.append(records, element('p', '今、どの島が気になっていますか？\n100日後、どんな自分でいたいですか？\n願いを組み合わせたり、引き算したり、新しい願いを加えたり。\nあなただけの目的地を見つけてみましょう。', 'multiline'),
    future.wrapper, why.wrapper, name.wrapper, tagline.wrapper);
  actions(button('目的地を決める', () => {
    if (requireFields(future, name)) {
      advance('names', { destination: { future: future.value(), why: why.value(), name: name.value(), tagline: tagline.value() },
        names: voyage.names ?? { adventurer: '', fairy: fairyName() } });
    }
  }), button('今の私へ戻る', confirmDiscard(() => advance('present'), future, why, name, tagline), 'secondary'));
  app.append(promptButton('相棒に相談', 'P04'));
}

function namesPage() {
  page('妖精への招待状', '旅をともにする、小さな相棒を迎えましょう。');
  const adventurer = field('冒険者の名前', voyage.names.adventurer, { single: true });
  const fairy = field('妖精の名前', voyage.names.fairy, { single: true });
  const names = () => ({ adventurer: adventurer.value(), fairy: fairy.value() });
  app.append(adventurer.wrapper, fairy.wrapper, button('おまかせ', () => {
    fairy.input.value = fairyName(fairy.value());
  }, 'secondary'), element('p', '招待状を外部AIに渡せます。AIを使うかどうかは自由です。'));
  actions(button('未来への招待状へ', () => {
    if (requireFields(adventurer, fairy)) advance('toast', { names: names() });
  }), button('目的地へ戻る', confirmDiscard(() => advance('destination'), adventurer, fairy), 'secondary'));
  app.append(promptButton('招待状を表示', 'fairy', () => ({ names: names() }), '妖精への招待状'));
}

function toast() {
  page('未来への招待状', 'Invitation au voyage');
  app.append(destinationCard(), element('h2', '願いが叶った未来の私'),
    element('p', voyage.destination.future, 'panel'),
    element('p', '未来の自分に「おめでとう！」と声をかけましょう。よければ、お気に入りの飲み物で乾杯。'));
  actions(button('おめでとう！', () => celebrate(byId('celebrate')), 'gold'));
  actions(button('航海の7つのルールへ', () => advance('rules')),
    button('妖精への招待状へ戻る', () => advance('names'), 'secondary'));
  app.append(element('h2', '未来の風景を描いてみよう。'),
    element('p', 'あなたが目指す島には、どんな風景が広がっているのでしょう。\n絵を描いたり、好きな写真を集めたり、相棒にイラストを描いてもらったり。\n上手に描く必要はありません。\nまだ見ぬ世界を、少しだけ鮮やかに思い描いてみませんか？', 'multiline'),
    illustration('P05', undefined, 'イラスト用プロンプトをコピー'),
    element('p', '絵を描くことも、自由な選択です。', 'muted'));
}

function ruleList(editable = false) {
  const list = element('section');
  let restoreEditor;
  (voyage.rules ?? rules).forEach(([title, description], index) => {
    const card = element('section', undefined, 'rule');
    const heading = element('h3', (index + 1) + ' · ' + title + (editable && !index ? ' 🔒' : ''));
    const contents = [heading];
    if (description) contents.push(element('p', description, 'multiline'));
    if (editable && index) {
      contents.push(button('✎ 編集', () => {
        restoreEditor?.();
        const rule = field('ルール（必須）', title, { single: true });
        const detail = field('説明（任意）', description);
        const cancel = () => {
          card.replaceChildren(...contents);
          restoreEditor = undefined;
        };
        restoreEditor = cancel;
        card.replaceChildren(heading, rule.wrapper, detail.wrapper,
          button('反映する', () => {
            if (!requireFields(rule)) return;
            save(current => ({
              ...current,
              rules: (current.rules ?? rules).map((item, i) => i === index ? [rule.value(), detail.value()] : item)
            }), rulesPage);
          }),
          button('キャンセル', cancel, 'secondary'));
        rule.input.focus();
      }, 'secondary'));
    }
    card.append(...contents);
    list.append(card);
  });
  return list;
}

function rulesPage() {
  page('航海の7つのルール', 'Les sept règles de navigation');
  const today = localDate();
  app.append(element('p', 'あなたらしい旅のために、七つの約束を。\n最初の約束を除いて、自由に書き換えられます。', 'multiline'),
    element('p', '出港予定日 ' + today + ' ／ DAY 100 ' + dateForDay(today, 100)), ruleList(true));
  actions(button('航海の誓いへ', () => advance('oath')),
    button('未来への招待状へ戻る', () => advance('toast'), 'secondary'));
}

function oath() {
  page('航海の誓い', 'Le serment du voyage');
  app.append(element('p', '七つの約束を胸に、私だけの旅へ。', 'center'),
    element('p', voyage.names.adventurer + ' と ' + voyage.names.fairy + '\n出港日 ' + localDate(), 'panel center'));
  actions(button('出港', () => {
    let started = false;
    save(current => {
      if (current.departedOn) return current;
      started = true;
      return { ...current, rules: current.rules ?? rules, departedOn: localDate(), step: 'departed' };
    }, () => {
      resume();
      if (started) celebrate(byId('celebrate'));
    });
  }, 'gold'), button('ルールへ戻る', () => advance('rules'), 'secondary'));
}

function departed() {
  page('Bon voyage !', 'DAY 1 / 100');
  app.append(element('p', 'まだ見ぬ世界へ、あなただけの航海を。', 'center'));
  actions(button('第1回の航路会議へ', () => advance('council')));
}

function destinationCard(editable = false, showDetails = false) {
  const destination = voyage.destination;
  const card = element('section', undefined, 'panel');
  const taglineText = element('p', destination.tagline);
  taglineText.hidden = !destination.tagline;
  card.append(element('small', 'MY DESTINATION'), element('h2', destination.name), taglineText);
  if (editable) {
    const tagline = field('旅のキャッチコピー（任意）', destination.tagline, { single: true });
    const editor = element('div');
    editor.hidden = true;
    const edit = button('✎ キャッチコピーを編集', () => {
      editor.hidden = false;
      edit.hidden = true;
      tagline.input.focus();
    }, 'secondary');
    function closeEditor() {
      editor.hidden = true;
      edit.hidden = false;
    }
    editor.append(tagline.wrapper, button('キャッチコピーを保存', () => save(current => ({
      ...current, destination: { ...current.destination, tagline: tagline.value() }
    }), () => {
      taglineText.textContent = voyage.destination.tagline;
      taglineText.hidden = !voyage.destination.tagline;
      closeEditor();
    }, { showConfirmation: true })), button('キャンセル', () => {
      tagline.input.value = voyage.destination.tagline;
      closeEditor();
    }, 'secondary'));
    card.append(edit, editor);
  }
  if (showDetails) {
    card.append(disclosure('目的地の記録', element('p', destination.future), element('p', destination.why)));
  }
  return card;
}

function threeFields(prefix, values, placeholder) {
  return Array.from({ length: 3 }, (_, index) =>
    field(prefix + ' 0' + (index + 1), values?.[index], { placeholder }));
}

function council() {
  page('✧ 航路会議', 'Le conseil de navigation');
  app.append(element('p', '01 / 14　 DAY 2 – 8', 'council-number center'), destinationCard(true),
    element('h2', '最初の一週間'),
    element('p', 'さあ、明日から新しい旅の日々が始まります。\nこの一週間、何を大切にして過ごしたいですか？\n心がけたいこと、やってみたいこと、楽しみにしていること。\n小さなことでも大丈夫。自由に選んでみましょう。', 'multiline'));
  const fields = threeFields('NEXT QUEST', voyage.week?.quests, '大切にしたいこと・やりたいこと');
  const quests = () => fields.map(field => field.value());
  app.append(...fields.map(field => field.wrapper), element('p', 'すべて埋めなくても、大丈夫。', 'muted'),
    element('p', '遠くの島を目指しながら、\nまずは目の前の一週間を。', 'center multiline'));
  actions(button('航路を決める', () => {
    if (voyage.step === 'map') patch({ week: { ...voyage.week, quests: quests() } }, map);
    else advance('goodnight', { week: { quests: quests() } });
  }));
  app.append(promptButton('✒ ' + voyage.names.fairy + 'に相談', 'week'),
    element('h2', 'この一週間の航路を描く'), element('p', 'あなたの暮らしに、旅の風景を添えてみませんか？'));
  actions(...Object.keys(routeFormats).map(format =>
    illustration('P08', () => ({ week: quests(), format }), format)));
}

function goodnight() {
  page('QUÊTE DE 100 JOURS', 'Bonne nuit.', 'nightpage');
  const scene = element('div', undefined, 'night-scene');
  scene.setAttribute('aria-hidden', 'true');
  scene.append(element('span', '✦　·　✧'), element('span', '⛵'), element('span', '✧　🏮　✦'));
  app.append(scene, element('p', 'DAY 1 / 100', 'center'),
    element('p', '今日は、新しい旅が始まった日。\n目的の島を見つけ、小さな相棒を迎え、あなたは新しい海へと漕ぎ出しました。\n明日から、どんな風景に出会えるでしょう。\nまた明日、船の上で。', 'center multiline'),
    element('p', voyage.names.adventurer + 'と' + voyage.names.fairy + 'の100日間の旅', 'center'));
  actions(button('おやすみなさい', () => advance('map'), 'night'));
}

function previewPage(title, subtitle, fields) {
  page(title, subtitle);
  home.onclick = confirmDiscard(ship, ...fields);
  app.append(element('p', copyOnlyNotice, 'panel'), ...fields.map(field => field.wrapper));
}

function councilPreview(number = 2) {
  if (!canOpenCouncil(number, voyageDay(voyage.departedOn))) return map();
  const { firstDay, lastDay } = councilPeriod(number);
  const title = '第' + number + '回 航路会議';
  const periodLabel = 'DAY ' + firstDay + '–' + lastDay;
  const saved = useNewStorage ? voyage.councils?.[number] : undefined;
  const editable = !useNewStorage || hasEditableCouncil(voyage, number);
  const savedQuests = useNewStorage && editable ? saved?.quests ?? [] : [];
  const reflection = field('どんな一週間でしたか？', typeof saved?.reflection === 'string' ? saved.reflection : '');
  const quests = threeFields('次週の方針', savedQuests, '大切にしたいこと・やりたいこと');
  const previous = previousCouncilWeek(number, voyage.departedOn, voyage.journals, confirmedQuestsForJournal(voyage, firstDay - 1));
  const fields = [reflection, ...quests];
  if (useNewStorage) {
    page(title, periodLabel);
    const leave = confirmDiscard(ship, ...fields);
    home.onclick = () => runVoyageAction(leave);
    if (!editable) app.append(element('p', '航路会議の記録を読み取れないため、この会議は保存できません。既存の記録は変更していません。現在、この状態の記録を退避する機能は利用できません。ブラウザのデータを削除せず、以前のバックアップがあれば保管してください。', 'panel'));
    app.append(disclosure('振り返りのヒント（4L）',
      element('p', '心に留まった問いだけ、自由に書いてみましょう。'),
      ...[
        ['LIKED', '今週良かったことは？', 'この一週間、どんなことが嬉しかった？ 何を楽しめた？'],
        ['LEARNED', '今週手に入れたものは？', '新しく気づいたこと、知ったことは？'],
        ['LACKED', '足らないと感じたことは？', '何に引っかかった？', '本当はどうしたかった？',
          'うまくいかなかったと思ったことの中に、実は大切だったことや、役に立っていたことはある？'],
        ['LONGED FOR', 'これから、どんなことをもっと味わいたい？']
      ].map(([label, ...questions]) =>
        element('p', [label, ...questions].join('\n'), 'multiline'))));
    app.append(...fields.map(field => field.wrapper));
  } else {
    previewPage('第2回 航路会議（プレビュー）', 'DAY 9–15', fields);
  }
  const records = previous.entries.map(({ day, date, morning, evening }) =>
    disclosure('DAY ' + day + '　' + date, ...[
      ['朝', morning && [morning.present, morning.wish, ...(morning.quests ?? []), morning.priority]],
      ['夜', evening && [evening.title, evening.notes, evening.treasure, evening.memory]]
    ].filter(([, values]) => values?.some(Boolean)).map(([label, values]) =>
      element('p', [label, ...values.filter(Boolean)].join('\n'), 'multiline'))));
  const previousDetails = disclosure('前週の方針と航海日誌',
    ...previous.quests.map(quest => element('p', quest, 'multiline')), ...records);
  if (useNewStorage) {
    const destination = voyage.destination ?? {};
    const card = element('section', undefined, 'panel');
    if (destination.name?.trim()) card.append(element('h2', destination.name, 'multiline'));
    if (destination.tagline?.trim()) card.append(element('p', destination.tagline, 'multiline'));
    if (card.childElementCount) card.prepend(element('small', 'MY DESTINATION'));
    app.querySelector('h1').nextElementSibling.after(...(card.childElementCount ? [card] : []), previousDetails);
  } else {
    app.querySelector('h1').after(previousDetails);
  }
  if (useNewStorage) {
    const treasures = previous.entries
      .filter(({ evening }) => evening?.treasure?.trim())
      .map(({ day, date, evening }) => element('p',
        'DAY ' + day + '　' + date + '\n' + evening.treasure, 'multiline'));
    previousDetails.after(disclosure('前週の小さな宝物',
      ...(treasures.length ? treasures : [
        element('p', 'まだ、この一週間の宝物は記録されていません。')
      ])));
  }
  const week = () => quests.map(quest => quest.value());
  if (useNewStorage) {
    const initial = fields.map(field => field.input.value);
    actions(button('会議の内容を保存する', async () => {
      const [reflectionText, ...questTexts] = fields.map(field => field.input.value);
      const nextQuests = [...savedQuests];
      questTexts.forEach((value, index) => {
        if (value !== initial[index + 1]) nextQuests[index] = value;
      });
      const questsChanged = questTexts.some((value, index) => value !== initial[index + 1]);
      const completeQuests = Array.from(nextQuests, value => value ?? '');
      for (const field of fields) field.input.readOnly = true;
      try {
        await save(current => withCouncil(current, {
          number,
          reflection: reflectionText === initial[0] ? undefined : reflectionText,
          quests: questsChanged ? completeQuests : undefined
        }), () => councilPreview(number), { showConfirmation: true });
      } finally {
        for (const field of fields) field.input.readOnly = false;
      }
    }));
  }
  actions(button('会議の内容をコピー', () => showCopyText('会議の内容', [
    title + '　' + periodLabel,
    '振り返り\n' + reflection.value(),
    '次週の方針\n' + week().filter(Boolean).join('\n')
  ].join('\n\n'))));
  app.append(element('p', 'イラスト用プロンプトには、この画面の入力を使います。'));
  actions(...Object.keys(routeFormats).map(format =>
    illustration('P08', () => ({ councilNumber: number, week: week(), format }), format)));
  actions(button('海図へ戻る', confirmDiscard(map, reflection, ...quests), 'secondary'));
}

function dayNinePreview() {
  if (!showsDayNinePreview || voyageDay(voyage.departedOn) < 9) return map();
  const date = dateForDay(voyage.departedOn, 9);
  const morning = field('朝の航海日誌', '', { placeholder: '今の私、今日やりたいこと' });
  const evening = field('夜の航海日誌', '', { placeholder: '今日を振り返って' });
  previewPage('航海日誌（コピー用）', date + ' ／ DAY 9', [morning, evening]);
  actions(button('日誌をコピー', () => showCopyText('DAY 9 の航海日誌',
    date + ' ／ DAY 9\n\n朝の航海日誌\n' + morning.value() + '\n\n夜の航海日誌\n' + evening.value())));
  actions(button('海図へ戻る', confirmDiscard(map, morning, evening), 'secondary'));
}

function canOpenTodayJournal(day) {
  return (day >= 2 && day <= latestJournalDay) || (day === 9 && showsDayNinePreview);
}

function openTodayJournal(openSavedJournal) {
  const day = voyageDay(voyage.departedOn);
  if (!canOpenTodayJournal(day)) return map();
  return day === 9 && showsDayNinePreview ? dayNinePreview() : openSavedJournal(day);
}

function firstPort() {
  if (!useNewStorage || voyageDay(voyage.departedOn) < firstPortDay) return map();
  page('Première escale / FIRST PORT / 最初の寄港地', 'DAY29 / 100・第1〜4週（DAY2〜29）', 'portpage');
  app.append(element('p', '船を降りて、ここまでの航路を眺めよう。'),
    element('p', 'まだ、行き先を決め直さなくていい。見えてきたものを、よく見よう。'),
    element('p', 'すべて埋めなくても、大丈夫。'), destinationCard());
  const back = () => map(4);
  if (!hasReadableFirstPort(voyage)) {
    app.append(element('p', '寄港地の記録を読み取れないため、更新できません。既存の記録は変更していません。現在、この状態の記録を退避する機能は利用できません。ブラウザのデータを削除せず、以前のバックアップがあれば保管してください。', 'panel'));
    actions(button('海図へ戻る', back, 'secondary'));
    return;
  }

  let saved = voyage.ports?.[firstPortDay];
  const savedDate = element('p', saved?.savedOn ? '保存日：' + saved.savedOn : '', 'muted');
  savedDate.hidden = !saved?.savedOn;
  app.append(savedDate);
  const fields = [];
  const editable = canEditFirstPort(voyage.departedOn);
  if (!editable) app.append(element('p', 'この港は閲覧できます。記入期間は終了しました。', 'muted'));
  const hasSavedText = firstPortSections.some(section => section.fields.some(({ key }) =>
    typeof saved?.[key] === 'string' && saved[key].trim()));
  if (!editable && saved && !hasSavedText) {
    app.append(element('p', '記録済み・記入内容はありません。', 'panel'));
  }
  if (editable || hasSavedText) {
    for (const section of firstPortSections) {
      app.append(element('h2', section.title));
      for (const { key, title, label, hint } of section.fields) {
        if (editable) {
          if (title) app.append(element('h3', title));
          if (hint) app.append(element('p', hint, 'muted multiline'));
          const entry = field(label, saved?.[key] ?? '');
          fields.push({ key, input: entry.input, initial: entry.input.value });
          app.append(entry.wrapper);
        } else if (typeof saved[key] === 'string' && saved[key].trim()) {
          app.append(element('h3', label), element('p', saved[key], 'multiline'));
        }
      }
    }
  }

  const dirty = () => fields.some(field => field.input.value !== field.initial);
  const copyValues = () => fields.length ? Object.fromEntries(fields.map(({ key, input, initial }) =>
    [key, input.value === initial ? saved?.[key] : input.value])) : saved;
  const leave = next => () => {
    if (!dirty()) return next();
    const discard = byId('discard-draft');
    byId('discard-confirm').onclick = () => { discard.close(); runVoyageAction(next); };
    discard.showModal();
  };
  home.onclick = () => runVoyageAction(leave(ship));

  const boundary = element('p', '', 'panel');
  boundary.hidden = true;
  app.append(boundary);
  let saveButton;
  if (editable) {
    saveButton = button('保存する', async () => {
      if (!canEditFirstPort(voyage.departedOn)) {
        refreshMapDate?.();
        return;
      }
      const changes = Object.fromEntries(fields.filter(field => field.input.value !== field.initial)
        .map(({ key, input }) => [key, input.value]));
      for (const field of fields) field.input.readOnly = true;
      try {
        await save(current => withFirstPort(current, { changes }), () => {
          saved = voyage.ports[firstPortDay];
          savedDate.textContent = '保存日：' + saved.savedOn;
          savedDate.hidden = false;
          for (const field of fields) field.initial = field.input.value;
        }, { showConfirmation: true });
      } finally {
        refreshMapDate?.();
      }
    }, 'accent');
  }

  const copy = button('振り返りをコピー', () => {
    const text = firstPortCopyText({ departedOn: voyage.departedOn, values: copyValues(),
      savedOn: dirty() ? undefined : saved?.savedOn, draft: dirty() || !saved });
    if (!text) {
      notice.textContent = '記入された内容はありません。';
      return;
    }
    showCopyText('寄港地の振り返り', text);
  }, 'secondary');
  if (editable || saved) actions(...(saveButton ? [saveButton] : []), copy);
  actions(button('海図へ戻る', leave(back), 'secondary'));

  refreshMapDate = () => {
    const now = new Date();
    const day = voyageDay(voyage.departedOn, localDate(now));
    const allowed = editable && canEditFirstPort(voyage.departedOn, localDate(now));
    if (saveButton) saveButton.hidden = !allowed;
    for (const field of fields) field.input.readOnly = !allowed || saving;
    const canRevisit = !editable && canEditFirstPort(voyage.departedOn, localDate(now));
    boundary.hidden = allowed || (!editable && !canRevisit);
    if (canRevisit) {
      boundary.textContent = '記入期間内です。編集する場合は海図からこの港を開き直してください。';
    } else if (!allowed && editable) {
      boundary.textContent = day >= 50
        ? '次の寄港日を迎えました。この港ではもう記入できません。入力した内容はコピーして残せます。'
        : 'この港はDAY29から記入できます。入力した内容はコピーして残せます。';
    }
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    clearTimeout(mapDateTimer);
    mapDateTimer = setTimeout(refreshMapDate, midnight.getTime() - now.getTime());
  };
  refreshMapDate();
}

function map(returnWeek) {
  page('海図');
  const dayCount = element('p', '', 'day-count center');
  const lockedMessage = element('p', '朝と夜の日誌は、翌日の DAY 2 から開けます。', 'center');
  app.append(destinationCard(true, true), dayCount, lockedMessage);

  const morning = button('朝の航海日誌', () => openTodayJournal(openMorning), 'accent');
  const evening = button('夜の航海日誌', () => openTodayJournal(day => journal('evening', day)), 'night');
  actions(morning, evening);

  const cells = [];
  const weeks = [];
  const councilPreviews = [];
  let firstPortControl;
  for (let week = 1; week <= 14; week++) {
    const first = 2 + (week - 1) * 7;
    const grid = element('div', undefined, 'days');
    const councilLabel = week === 1 ? '航路会議 ✓' : '航路会議・準備中';
    const hasCouncil = week > 1 && (useNewStorage || week === 2);
    const councilCell = hasCouncil
      ? button(useNewStorage ? '第' + week + '回 航路会議' : '航路会議プレビュー', () => councilPreview(week))
      : button(councilLabel, week === 1 ? council : null, week === 1 ? 'saved' : '');
    if (hasCouncil) councilPreviews.push({ number: week, control: councilCell });
    grid.append(councilCell);
    for (let day = first; day < first + 7; day++) {
      const date = dateForDay(voyage.departedOn, day);
      const record = voyage.journals[date];
      const saved = record?.morning || record?.evening || record?.gift;
      const preview = day === 9 && showsDayNinePreview;
      const cell = button('DAY ' + day + (preview ? '（コピー用）' : saved ? ' ✓' : ''),
        preview ? dayNinePreview : () => journalEntry(day));
      if (saved) cell.classList.add('saved');
      cells.push({ day, cell });
      grid.append(cell);
    }
    const group = disclosure('第' + week + '週　DAY ' + first + '–' + (first + 6), grid);
    let nextCouncil;
    if (week === 1 || (useNewStorage && week < 14)) {
      const number = week + 1;
      nextCouncil = button(useNewStorage ? '第' + number + '回 航路会議へ' : '第2回 航路会議プレビューへ',
        () => councilPreview(number), 'secondary');
      councilPreviews.push({ number, control: nextCouncil });
      group.append(nextCouncil);
    } else if (week < 14) group.append(element('p', '次の航路会議へ（準備中）', 'muted'));
    weeks.push(group);
    if (useNewStorage && [4, 7, 11].includes(week)) {
      const port = week === 4
        ? button('⚓ FIRST PORT（DAY29）', firstPort, 'secondary')
        : button('⚓ 寄港地（DAY' + (week === 7 ? '50' : '78') + '・準備中）', null, 'secondary');
      if (week === 4) firstPortControl = port;
      const row = element('div', undefined, 'port-week');
      const footer = element('div', undefined, 'port-footer');
      footer.append(nextCouncil);
      group.append(footer);
      row.append(group);
      // Keep one control so date and saved-state updates follow it.
      function placePort() {
        const target = group.open ? footer : row;
        if (port.parentNode !== target) target.append(port);
      }
      group.addEventListener('toggle', placePort);
      placePort();
      app.append(row);
    } else {
      if ([4, 7, 11].includes(week)) group.append(element('p', '⚓ 寄港地（準備中）', 'muted'));
      app.append(group);
    }
  }

  let displayedDate;
  let displayedWeek;
  refreshMapDate = () => {
    const now = new Date();
    const today = localDate(now);
    if (today !== displayedDate) {
      displayedDate = today;
      const currentDay = voyageDay(voyage.departedOn, today);
      dayCount.textContent = 'DAY ' + currentDay + ' / 100';
      morning.disabled = evening.disabled = !canOpenTodayJournal(currentDay);
      lockedMessage.hidden = canOpenTodayJournal(currentDay);
      lockedMessage.textContent = currentDay === 1
        ? '朝と夜の日誌は、翌日の DAY 2 から開けます。'
        : '当日の日誌は準備中です。過去の日誌は海図の日付から開けます。';
      if (firstPortControl) {
        firstPortControl.disabled = currentDay < firstPortDay;
        const recorded = hasReadableFirstPort(voyage) && Object.hasOwn(voyage.ports ?? {}, firstPortDay);
        firstPortControl.textContent = '⚓ FIRST PORT（DAY29）' + (recorded ? ' 記録済み' : '');
      }
      for (const { number, control } of councilPreviews) control.disabled = !canOpenCouncil(number, currentDay);
      for (const { day, cell } of cells) {
        cell.disabled = day === 9 && showsDayNinePreview
          ? currentDay < 9
          : !canOpenJournal(day, today);
        cell.classList.toggle('current', day === currentDay);
        if (day === currentDay) cell.setAttribute('aria-current', 'date');
        else cell.removeAttribute('aria-current');
      }
      const week = Math.max(1, Math.ceil((Math.min(currentDay, 99) - 1) / 7));
      if (week !== displayedWeek) weeks[week - 1].open = true;
      displayedWeek = week;
    }
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    clearTimeout(mapDateTimer);
    mapDateTimer = setTimeout(refreshMapDate, midnight.getTime() - now.getTime());
  };
  refreshMapDate();
  if (returnWeek === 4) {
    weeks[3].open = true;
    weeks[3].scrollIntoView({ block: 'start' });
  }
}

function ship() {
  page('My Ship／私の船', 'あなたと' + voyage.names.fairy + 'の、小さな船。');
  tiles([
    ['航海日誌', '✎', canOpenTodayJournal(voyageDay(voyage.departedOn))
      ? () => openTodayJournal(journalEntry) : null],
    ['7つのルール', '◇', () => {
      page('航海の7つのルール');
      app.append(ruleList());
    }],
    ['海図', '✧', map],
    [voyage.names.fairy + 'の居場所', '✦', () => {
      page(voyage.names.fairy + 'の居場所');
      app.append(promptButton('招待状を表示', 'fairy', undefined, '妖精への招待状'));
    }],
    ['宝箱（準備中）', '▣', null],
    ['設定', '⚙', settings]
  ]);
}

function exportVoyage() {
  let url;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) {
      notice.textContent = '書き出せる航海データがありません。';
      return;
    }
    JSON.parse(raw);
    url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
    const link = element('a');
    link.href = url;
    link.download = 'quete-de-100-jours-' + localDate() + '.json';
    document.body.append(link);
    try {
      link.click();
    } finally {
      link.remove();
    }
    notice.textContent = 'ダウンロードを開始しました。ファイルが保存されたことをご確認ください。';
  } catch {
    notice.textContent = '航海データを書き出せませんでした。';
  } finally {
    if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function settings() {
  page('設定');
  if (useNewStorage) {
    app.append(element('p', '新版の航海はこのブラウザに保存されます。', 'panel'));
    actions(button('航海データの取り込み・書き出し', () => { location.href = './import-preview.html'; }));
    return;
  }
  app.append(element('p', storageRiskMessage, 'panel'));
  app.append(element('p', '新版へ移るには、まず今の航海のJSONを書き出し、新版で取り込んでください。', 'panel'));
  actions(button('航海データを書き出す（JSON）', exportVoyage, 'secondary'),
    button('新版の航海へ移行・再開', () => { location.href = './import-preview.html'; }));
}

function canOpenJournal(day, today) {
  return journalAvailable(voyage.departedOn, day, today, latestJournalDay);
}

function journalEntry(day) {
  page('航海日誌', 'DAY ' + day + ' / 100');
  const available = canOpenJournal(day);
  if (!available) app.append(element('p', '朝と夜の日誌は、翌日の DAY 2 から開けます。', 'center'));
  actions(button('朝の航海日誌', available ? () => openMorning(day) : null, 'accent'),
    button('夜の航海日誌', available ? () => journal('evening', day) : null, 'night'),
    button('海図へ', map, 'secondary'));
}

function openMorning(day) {
  if (!canOpenJournal(day)) return;
  const date = dateForDay(voyage.departedOn, day);
  if (voyage.journals[date]?.morningRulesSeen) {
    journal('morning', day);
    return;
  }
  page('航海の7つのルール', 'DAY ' + day + ' / 100');
  app.append(ruleList());
  actions(button('朝の航海日誌へ', async () => {
    // The rules screen is also usable if browser storage is temporarily unavailable.
    if (!await save(current => withJournal(current, date, 'morningRulesSeen', true), () => journal('morning', day))) {
      if (voyageReadFailed || useNewStorage) return;
      journal('morning', day);
      notice.textContent = 'ルールの確認を保存できませんでした。日誌の保存時にもう一度お試しください。';
    }
  }, 'accent'), button('海図へ戻る', map, 'secondary'));
}

function score(label, initial) {
  let value = initial ?? null;
  const group = element('fieldset');
  const grid = element('div', undefined, 'score');
  const buttons = Array.from({ length: 10 }, (_, i) => button(String(i + 1), () => {
    value = value === i + 1 ? null : i + 1;
    refresh();
  }));
  function refresh() {
    buttons.forEach((item, index) => item.setAttribute('aria-pressed', String(index + 1 === value)));
  }
  refresh();
  grid.append(...buttons);
  group.append(element('legend', label), element('div', '低い', 'muted'), grid, element('div', '高い', 'muted right'));
  return { group, value: () => value };
}

function journal(kind, day) {
  if (!canOpenJournal(day)) return;
  const morning = kind === 'morning';
  const date = dateForDay(voyage.departedOn, day);
  const record = voyage.journals[date] ?? {};
  page(morning ? 'Bonjour.' : 'Bonsoir.', morning ? '今日も、新しい海へ。' : '今日の航路を、そっと綴る。', morning ? 'morningpage' : 'nightpage');
  app.querySelector('h1').before(element('p', 'おかえりなさい。', 'center muted'));

  const dateLabel = element('label', '日誌の日付');
  const select = element('select');
  for (let d = 2; canOpenJournal(d); d++) {
    const option = element('option', dateForDay(voyage.departedOn, d) + '　DAY ' + d + ' / 100');
    option.value = d;
    select.append(option);
  }
  select.value = day;
  dateLabel.append(select);
  app.append(dateLabel);
  if (morning) app.append(morningVoyageContext(day));
  const body = morning ? morningForm(record) : eveningForm(record);
  let savedValues = body.values();
  let savedBody = JSON.stringify(savedValues);
  let gift;
  let savedGift = record.gift ?? '';
  function move(next) {
    if (voyageReadFailed || saving) {
      select.value = day;
      return;
    }
    const dirty = savedBody !== JSON.stringify(body.values()) || (gift && savedGift !== gift.value());
    if (!dirty || window.confirm('保存していない入力を破棄して移動しますか？')) {
      runVoyageAction(next);
    } else {
      select.value = day;
    }
  }
  select.onchange = () => move(() => morning ? openMorning(Number(select.value)) : journal(kind, Number(select.value)));
  // Route the header button through the same unsaved-input check as the date selector.
  home.onclick = () => move(ship);
  actions(button('日誌を保存する', () => {
    const values = body.values();
    save(current => {
      const fields = useNewStorage
        ? journalFormChanges(current.journals[date]?.[kind], savedValues, values)
        : values;
      const updated = withJournal(current, date, kind, fields);
      return morning ? withJournal(updated, date, 'morningRulesSeen', true) : updated;
    }, () => {
      savedValues = values;
      savedBody = JSON.stringify(values);
    }, { showConfirmation: true });
  }, morning ? 'accent' : 'night'), button('海図へ', () => move(map), 'secondary'));
  app.append(illustration(morning ? 'P06' : 'P07', () => ({ day, [kind]: body.values() })));
  if (!morning) {
    const card = element('section', undefined, 'gift');
    gift = field('相棒からもらった言葉（任意）', savedGift, { placeholder: 'またいつか、読み返したい言葉をここに。' });
    card.append(element('h2', '相棒からの贈り物'),
      element('p', '今日、' + voyage.names.fairy + 'からもらった心に残る言葉は？'),
      gift.wrapper, button('贈り物を保存する', () => {
        const value = gift.value();
        save(current => withJournal(current, date, 'gift', value), () => { savedGift = value; }, {
          showConfirmation: true
        });
      }));
    app.append(card);
  }
}

function morningVoyageContext(day) {
  const card = destinationCard();
  if (useNewStorage && day >= 9 && !hasEditableCouncil(voyage, councilForJournalDay(day).number)) {
    card.append(element('p', '航路会議の記録を読み取れないため、今週の方針を表示できません。', 'panel'));
    return card;
  }
  const priorities = confirmedQuestsForJournal(voyage, day);
  if (priorities.length) {
    const list = element('ul');
    list.append(...priorities.map(quest => element('li', quest)));
    card.append(element('h3', '今週、大切にしたいこと'), list);
  }
  return card;
}

function morningForm(record) {
  const saved = record.morning ?? {};
  const body = score('体の調子', saved.body);
  const mind = score('心の調子', saved.mind);
  const present = field('今の私', saved.present);
  const wish = field('今夜、どんな私になっていると嬉しい？', saved.wish, {
    placeholder: '今日の終わりの自分を、自由に思い描いてみましょう。'
  });
  const quests = threeFields('クエスト', saved.quests, '今日やること・やりたいこと');
  const priority = field('今日の私が大切にすること', saved.priority);
  app.append(body.group, mind.group, present.wrapper, wish.wrapper, ...quests.map(field => field.wrapper), priority.wrapper);
  return { values: () => ({
    body: body.value(), mind: mind.value(), present: present.value(), wish: wish.value(),
    quests: quests.map(field => field.value()), priority: priority.value()
  }) };
}

function eveningForm(record) {
  const saved = record.evening ?? {};
  const body = score('夜の体の調子', saved.body);
  const mind = score('夜の心の調子', saved.mind);
  const notes = field('今日について、ひとこと。', saved.notes, {
    placeholder: 'できたこと、途中のこと、予定を変えた理由など。自由に書いてみましょう。'
  });
  const treasure = field('今日の小さな宝物', saved.treasure);
  const memory = field('覚えておきたいこと', saved.memory);
  const title = field('今日のタイトル', saved.title, { single: true });
  const progress = element('progress');
  const count = element('p', '', 'muted');
  const quests = record.morning?.quests ?? [];
  const checks = quests.map((quest, index) => {
    if (!quest?.trim()) return null;
    const label = element('label', undefined, 'check');
    const input = element('input');
    input.type = 'checkbox';
    input.checked = saved.checked?.[index] === quest;
    input.onchange = refreshProgress;
    label.append(input, document.createTextNode(quest));
    return { label, input };
  });
  function refreshProgress() {
    const total = checks.filter(Boolean).length;
    const done = checks.filter(check => check?.input.checked).length;
    progress.max = total || 1;
    progress.value = done;
    count.textContent = done + ' / ' + total;
  }
  refreshProgress();
  progress.setAttribute('aria-label', 'クエストの取り組み状況');
  const morningWish = record.morning?.wish;
  if (morningWish?.trim()) {
    app.append(element('h2', '今朝、思い描いたこと'), element('p', morningWish, 'panel'));
  }
  app.append(body.group, mind.group);
  if (checks.some(Boolean)) {
    app.append(element('h2', '今日のクエスト'),
      element('p', '朝、決めたことはどうだった？\n少しでも取り組めたら、チェックしよう。', 'multiline'),
      ...checks.filter(Boolean).map(check => check.label), progress, count);
  }
  app.append(notes.wrapper, element('p', '書きたいことがあれば。', 'muted'),
    treasure.wrapper, memory.wrapper, title.wrapper);
  return { values: () => ({
    body: body.value(), mind: mind.value(),
    checked: quests.map((quest, index) => {
      if (checks[index]) return checks[index].input.checked ? quest : '';
      return quest && saved.checked?.[index] === quest ? quest : '';
    }),
    notes: notes.value(), treasure: treasure.value(), memory: memory.value(), title: title.value()
  }) };
}

const screens = {
  intro, preparation, islands: islandList, present: presentPage, destination: destinationPage,
  names: namesPage, toast, rules: rulesPage, oath, departed, council, goodnight, map
};

function resume() {
  (screens[voyage.step] ?? (voyage.departedOn ? map : intro))();
}

window.addEventListener('pageshow', () => refreshMapDate?.());
window.addEventListener('focus', () => refreshMapDate?.());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshMapDate?.();
});

try {
  if (useNewStorage) {
    byId('restart').disabled = true;
    voyageStore = await openVoyageStore(indexedDB);
    activeSnapshot = await voyageStore.read();
    if (activeSnapshot.verificationPending) throw new VoyageReadError('Verification pending');
    const active = activeSnapshot.voyages.find(item => item.id === activeSnapshot.currentId);
    if (!active) {
      page('新版の航海を選んでください');
      actions(button('航海データの取り込み', () => { location.href = './import-preview.html'; }));
    } else {
      if (!isReadableVoyage(active.data)) throw new VoyageReadError('Unsupported voyage data');
      voyage = active.data;
      resume();
    }
  } else {
    voyage = readVoyage(localStorage);
    resume();
  }
} catch {
  voyage = undefined;
  page('航海を読み込めませんでした');
  protectVoyage();
}
