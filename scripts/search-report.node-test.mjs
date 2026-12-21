import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readChart, report } from './search-report.mjs';

const end = '2026-12-18';
const header = '\uFEFF날짜,클릭수,노출수,CTR';
const rows = Array.from({ length: 56 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 11, 18 - i)).toISOString().slice(0, 10);
  return date + (i === 0 ? ',28,"1,000",2.8%' : ',0,0,0%');
});

test('두 기간의 날짜를 나누고 클릭률을 합계로 계산한다', () => {
  const dates = readChart([header, ...rows].join('\r\n'));
  const result = report(end, {}, {}, new Map([['google', dates]]));
  assert.match(result, /2026-10-24 ~ 2026-11-20 .* 2026-11-21 ~ 2026-12-18/);
  assert.ok(result.includes('Google 검색 클릭 | 0 | 28 | +28'));
  assert.ok(result.includes('Google 검색 클릭률 | 미확인 | 2.80% | 미확인'));
  assert.ok(result.includes('Google AI 노출 | 미확인 | 미확인 | 미확인'));
});

test('인용, 방문자, AI 노출을 서로 더하지 않고 자료가 없는 경우를 구분한다', () => {
  const result = report(
    end,
    { bingCitations: 3, googleAiClicks: 1, googleAiImpressions: 10 },
    {
      bingCitations: 0,
      googleAiClicks: 1,
      googleAiImpressions: 20,
      chatgptVisitors: 2,
    },
  );
  assert.ok(result.includes('Bing AI 인용 | 3 | 0 | -3'));
  assert.ok(result.includes('ChatGPT에서 온 방문자 | 미확인 | 2 | 미확인'));
  assert.ok(result.includes('Google AI 클릭률 | 10.00% | 5.00% | -5.00%p'));
});

test('비교에 필요한 날짜가 빠졌거나 여러 번 집계되면 거부한다', () => {
  const dates = readChart(['Date,Clicks,Impressions', ...rows].join('\n'));
  const charts = new Map([['googleAi', dates]]);
  assert.throws(() => report(end, {}, { googleAiClicks: 1 }, charts), /중복/);
  dates.delete(end);
  assert.throws(() => report(end, {}, {}, charts), /자료가 없습니다/);
  assert.throws(() => readChart([header, rows[0], rows[0]].join('\n')), /중복/);
  assert.throws(() => readChart('Pages,Clicks,Impressions'), /CSV/);
  assert.throws(() => report('2026-02-29'), /종료일/);
  assert.throws(() => report(end, { bingCitations: -1 }), /정수/);
  assert.throws(() => report(end, { typo: 0 }), /지표/);
});
