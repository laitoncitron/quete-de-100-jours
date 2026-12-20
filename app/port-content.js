import { dateForDay, isCalendarDate, localDate } from './model.js';
import { firstPortDay } from './voyage-port-transaction.js';

export const firstPortSections = [
  { title: 'Sillage / LOOKING BACK / 港から、航跡を眺めて', fields: [
    { key: 'whereAmI', title: 'WHERE AM I?', label: '今、私はどこにいる？',
      hint: '今、何が起きている？\n気になっていることや、大切そうなことは？\n100日後の地図と比べて、今どんな景色が見えていますか？' },
    { key: 'growing', title: "WHAT'S GROWING?", label: '小さな芽は、何に育った？',
      hint: '小さかったけれど、大きくなってきたものはありますか？' },
    { key: 'found', title: 'WHAT DID I FIND?', label: '旅に出たからこそ、見つけたもの',
      hint: '予想外だったことは？\n出航前に想像していたことと、違っていたことは？' }
  ] },
  { title: 'Bagages / PACKING FOR THE NEXT VOYAGE / 次の海へ、荷造りを', fields: [
    { key: 'supply', title: 'SUPPLY', label: '次の航海に積みたいもの' },
    { key: 'leaveAtPort', title: 'LEAVE AT PORT', label: 'この港に置いていくもの' }
  ] },
  { title: 'Nommer cette mer / NAME THIS SEA / この海に、名前を。', fields: [
    { key: 'seaName', label: 'ここまでの4週間の旅。どんな旅でしたか？ 名前をつけるとしたら、どんな名前をつけますか？' }
  ] }
];

// savedOn is supplied only when copying a confirmed record, not an unsaved draft.
export function firstPortCopyText({ departedOn, values, copiedOn = localDate(), savedOn, draft = false } = {}) {
  if (!isCalendarDate(departedOn) || !isCalendarDate(copiedOn) ||
      (savedOn !== undefined && !isCalendarDate(savedOn))) {
    throw new TypeError('Invalid port copy date');
  }
  const sections = [];
  for (const { fields } of firstPortSections) {
    for (const { key, label } of fields) {
      const value = values?.[key];
      if (typeof value === 'string' && value.trim()) sections.push(label + '\n' + value);
    }
  }
  if (!sections.length) return '';
  const heading = [
    'FIRST PORT／最初の寄港地',
    '節目：' + dateForDay(departedOn, firstPortDay) + '（DAY29）',
    '対象期間：第1〜4週（DAY2〜29）',
    ...(draft ? ['下書き（未保存）'] : savedOn === undefined ? [] : ['保存日：' + savedOn]),
    'コピー日：' + copiedOn
  ].join('\n');
  return [heading, ...sections].join('\n\n');
}
