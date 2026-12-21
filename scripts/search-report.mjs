import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const metrics = {
  googleClicks: 'Google 검색 클릭',
  googleImpressions: 'Google 검색 노출',
  googleAiClicks: 'Google AI 클릭',
  googleAiImpressions: 'Google AI 노출',
  bingCitations: 'Bing AI 인용',
  chatgptVisitors: 'ChatGPT에서 온 방문자',
  perplexityVisitors: 'Perplexity에서 온 방문자',
};

function offset(date, days) {
  const value = new Date(date + 'T00:00:00Z');
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(value.getTime()) ||
    value.toISOString().slice(0, 10) !== date
  )
    throw Error('종료일을 YYYY-MM-DD 형식으로 확인하세요.');
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function validateTotals(values) {
  if (!values || typeof values !== 'object' || Array.isArray(values))
    throw Error('기간별 합계는 JSON 객체로 입력하세요.');
  for (const [key, count] of Object.entries(values)) {
    if (!Object.hasOwn(metrics, key))
      throw Error('알 수 없는 지표가 있습니다. 입력 양식을 확인하세요.');
    if (count !== null && (!Number.isSafeInteger(count) || count < 0)) {
      throw Error(key + ' 값은 0 이상의 정수 또는 null이어야 합니다.');
    }
  }
}

// Search Console의 날짜별 차트에서 앞 세 열만 사용한다. 검색어와 페이지 목록은 받지 않는다.
export function readChart(csv) {
  const [header, ...rows] = csv.trim().split(/\r?\n/);
  const columns = header
    .split(',')
    .slice(0, 3)
    .map((s) => s.replaceAll('"', '').trim().toLowerCase());
  if (
    !['date,clicks,impressions', '날짜,클릭수,노출수'].includes(
      columns.join(','),
    )
  ) {
    throw Error('날짜, 클릭수, 노출수 순서의 Google 차트 CSV가 필요합니다.');
  }
  const dates = new Map();
  for (const row of rows) {
    const fields = row.match(
      /^(?:"(\d{4}-\d{2}-\d{2})"|(\d{4}-\d{2}-\d{2})),("[\d,]+"|\d+),("[\d,]+"|\d+)(?:,|$)/,
    );
    if (!fields)
      throw Error('Google 차트에 잘못된 날짜 또는 집계 값이 있습니다.');
    const date = offset(fields[1] ?? fields[2], 0);
    if (dates.has(date)) throw Error(date + ' 날짜가 중복됩니다.');
    const values = fields.slice(3).map((field) => {
      const number = field.replaceAll('"', '');
      if (!/^(\d+|\d{1,3}(,\d{3})+)$/.test(number))
        throw Error(date + ' 숫자 형식이 잘못되었습니다.');
      return Number(number.replaceAll(',', ''));
    });
    dates.set(date, values);
  }
  return dates;
}

function period(end, manual, charts) {
  validateTotals(manual);
  const result = { ...manual };
  for (const [prefix, dates] of charts) {
    let clicks = 0;
    let impressions = 0;
    for (let i = 0; i < 28; i++) {
      const day = offset(end, -i);
      if (!dates.has(day))
        throw Error(prefix + ' 차트에 ' + day + ' 자료가 없습니다.');
      const [c, n] = dates.get(day);
      clicks += c;
      impressions += n;
    }
    if (
      result[prefix + 'Clicks'] != null ||
      result[prefix + 'Impressions'] != null
    ) {
      throw Error(prefix + ' 합계와 차트가 중복됩니다. 하나만 입력하세요.');
    }
    result[prefix + 'Clicks'] = clicks;
    result[prefix + 'Impressions'] = impressions;
  }
  validateTotals(result);
  return result;
}

export function report(end, previous = {}, current = {}, charts = new Map()) {
  const prevEnd = offset(end, -28);
  const before = period(prevEnd, previous, charts);
  const after = period(end, current, charts);
  const lines = [
    '| 지표 | ' +
      offset(end, -55) +
      ' ~ ' +
      prevEnd +
      ' | ' +
      offset(end, -27) +
      ' ~ ' +
      end +
      ' | 증감 |',
    '| --- | ---: | ---: | ---: |',
  ];
  function add(label, a, b, rate = false) {
    const format = (n) =>
      n == null
        ? '미확인'
        : rate
          ? n.toFixed(2) + '%'
          : n.toLocaleString('ko-KR');
    const diff = a == null || b == null ? null : b - a;
    const delta =
      diff == null
        ? '미확인'
        : (diff > 0 ? '+' : '') +
          (rate ? diff.toFixed(2) + '%p' : format(diff));
    lines.push('| ' + [label, format(a), format(b), delta].join(' | ') + ' |');
  }
  for (const [key, label] of Object.entries(metrics)) {
    add(label, before[key], after[key]);
    if (key.endsWith('Impressions')) {
      const rate = (row) => {
        const clicks = row[key.replace('Impressions', 'Clicks')];
        return row[key] && clicks != null ? (clicks / row[key]) * 100 : null;
      };
      add(label.replace('노출', '클릭률'), rate(before), rate(after), true);
    }
  }
  return lines.join('\n');
}

function run(end) {
  if (!end || end === '--help') {
    console.log(
      'node scripts/search-report.mjs YYYY-MM-DD\n마지막 집계일 기준 28일씩 비교합니다. artifacts/search 아래에 기간 종료일별 JSON 또는 날짜별 CSV를 두세요.',
    );
    console.log(
      JSON.stringify(
        Object.fromEntries(Object.keys(metrics).map((key) => [key, null])),
        null,
        2,
      ),
    );
    return;
  }
  const previous = offset(end, -28);
  const folder = path.resolve(import.meta.dirname, '../artifacts/search');
  function read(file) {
    const location = path.join(folder, file);
    return fs.existsSync(location)
      ? fs.readFileSync(location, 'utf8')
      : undefined;
  }
  function totals(date) {
    const data = read(date + '.json');
    if (data === undefined) return {};
    try {
      return JSON.parse(data);
    } catch {
      throw Error(date + '.json 파일 형식을 확인하세요.');
    }
  }
  const charts = new Map();
  for (const key of ['google', 'googleAi']) {
    const csv = read(key + '.csv');
    if (csv !== undefined) charts.set(key, readChart(csv));
  }
  console.log(report(end, totals(previous), totals(end), charts));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    run(process.argv[2]);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
