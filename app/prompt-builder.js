import { prompts, routeFormats } from './prompts.js';
import { dateForDay, localDate } from './model.js';
import { islands } from './content.js';
import { confirmedQuestsForJournal } from './voyage-council-transaction.js';
import { councilPeriod } from './council.js';

const list = values => (values ?? []).filter(Boolean).map(value => '- ' + value).join('\n');

function fill(template, fields, pattern = /\{([^{}]+)\}/g) {
  if (!fields['キャッチコピー']) {
    template = template.replace(/^旅のキャッチコピー：\{キャッチコピー\}\n/gm, '')
      .replace(/\n## 旅のキャッチコピー\n+\{キャッチコピー\}\n/g, '')
      .replace(/^.*\{キャッチコピー\}.*\n/gm, '');
  }
  return template.replace(pattern, (_, key) => fields[key] || '未記入');
}

export function buildPrompt(id, voyage, options = {}) {
  const destination = voyage.destination ?? {};
  const day = options.day;
  const date = day ? dateForDay(voyage.departedOn, day) : '';
  const record = voyage.journals?.[date] ?? {};
  const morning = options.morning ?? record.morning ?? {};
  const evening = options.evening ?? record.evening ?? {};
  const period = id === 'P08' ? councilPeriod(options.councilNumber ?? 1) : null;
  if (id === 'P08' && !period) throw new RangeError('Invalid council number');
  const week = id === 'P06' && day !== undefined
    ? confirmedQuestsForJournal(voyage, day)
    : options.week ?? (period && period.number > 1 ? [] : voyage.week?.quests);
  const names = options.names ?? voyage.names ?? {};
  if (id === 'fairy') {
    const template = voyage.departedOn ? prompts.fairy : prompts.fairy.replace('出航日：', '出港予定日：');
    return fill(template, {
      名前: names.adventurer,
      妖精の名前: names.fairy,
      日付: voyage.departedOn ?? localDate(),
      島の名前: destination.name,
      '100日後の状態': destination.future,
      この旅をする理由: destination.why
    }, /［([^］]+)］/g);
  }
  const island = islands[options.island] ?? [];
  let template = prompts[id];
  if (id === 'P07' && !morning.quests?.some(quest => quest?.trim())) {
    template = template
      .replace('### 今日のクエスト\n\n{今日のクエストとチェック結果}\n\n', '')
      .replace('- 今日のクエストとチェック結果\n', '');
  }
  return fill(template, {
    島の名前: id === 'P02' ? island[0] : destination.name,
    島の問いかけ: island[2],
    島ごとのヒント: island[3],
    六つの島の記録: islands.map(([name], index) => name + '：' + (voyage.islands[index] || '未記入')).join('\n'),
    今の私の記録: voyage.present,
    '100日後の未来の記録': destination.future,
    キャッチコピー: destination.tagline,
    妖精名: names.fairy,
    日付: date,
    航海日数: day,
    今週のクエスト: list(week),
    体の点数: morning.body,
    心の点数: morning.mind,
    '今の気持ち・体調': morning.present,
    夜に望む気持ち: morning.wish,
    今日のクエスト: list(morning.quests),
    今日大切にしたいこと: morning.priority,
    夜に望んでいた気持ち: morning.wish,
    夜の体の点数: evening.body,
    夜の心の点数: evening.mind,
    今日のクエストとチェック結果: list(morning.quests?.map((quest, index) =>
      quest?.trim() && quest + '（' + (evening.checked?.[index] === quest ? '取り組んだ' : '未チェック') + '）')),
    クエストについての自由記述: evening.notes,
    今日の小さな宝物: evening.treasure,
    覚えておきたいこと: evening.memory,
    今日のタイトル: evening.title,
    回数: period?.number,
    開始日: id === 'P08' ? dateForDay(voyage.departedOn, period.firstDay) : '',
    終了日: id === 'P08' ? dateForDay(voyage.departedOn, period.lastDay) : '',
    開始日数: period?.firstDay,
    終了日数: period?.lastDay,
    次の一週間のクエスト: list(week),
    形式別の指示: routeFormats[options.format]
  });
}
