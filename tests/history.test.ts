import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportScoreSummary, mergePendingHistory, parseHistory, prependAttempt, readHistory } from '../src/game.ts';

const attempt = { id: 'a1', at: '2026-11-19T00:00:00.000Z', book: 'João', level: '', correct: 3, total: 4 };

test('o histórico válido continua legível', () => {
  assert.deepEqual(parseHistory(JSON.stringify([attempt])), [attempt]);
});

test('pontuação inconsistente e IDs duplicados não são carregados', () => {
  for (const value of [{}, [null], [attempt, attempt], [{ ...attempt, correct: 9 }]]) {
    assert.throws(() => parseHistory(JSON.stringify(value)), /Histórico inválido/);
  }
});

test('novas rodadas preservam ordem, limite e não duplicam IDs', () => {
  const stored = Array.from({ length: 100 }, (_, index) => ({ ...attempt, id: String(index) }));
  assert.equal(prependAttempt(stored, stored[10]), stored);
  const next = prependAttempt(stored, attempt);
  assert.deepEqual(next, [attempt, ...stored.slice(0, 99)]);
  assert.equal(stored.length, 100);
});

test('storage ausente inicia vazio, mas registro inválido não vira histórico vazio', () => {
  assert.deepEqual(readHistory({ getItem: () => null }, 'quiz-v1'), []);
  assert.throws(() => readHistory({ getItem: () => '{}' }, 'quiz-v1'), /Histórico inválido/);
});

test('retomar uma rodada antiga mantém a nova primeiro e preserva IDs já gravados', () => {
  const older = { ...attempt, id: 'ficticia-a', at: '2040-02-02T12:00:00Z', book: 'Categoria fictícia A' };
  const newer = { ...attempt, id: 'ficticia-b', at: '2040-02-02T12:10:00Z', book: 'Categoria fictícia B' };
  assert.deepEqual(mergePendingHistory([newer], [older, { ...newer, correct: 0 }, older]), [newer, older]);
  const saved = [newer, older];
  assert.equal(mergePendingHistory(saved, [older, newer]), saved);
});

test('retomar pendências conserva as cem mais recentes pelo horário', () => {
  const current = Array.from({ length: 100 }, (_, index) => ({
    ...attempt, id: 'ficticia-' + index, book: 'Categoria fictícia',
    at: new Date(Date.UTC(2040, 0, 1) + (100 - index) * 1000).toISOString(),
  }));
  const between = { ...current[80], id: 'ficticia-entre', at: new Date(Date.parse(current[80].at) + 500).toISOString() };
  const ancient = { ...between, id: 'ficticia-antiga', at: '2039-12-31T00:00:00Z' };
  assert.deepEqual(mergePendingHistory(current, [ancient, between]),
    [...current.slice(0, 80), between, ...current.slice(80, 99)]);
  assert.equal(current.length, 100);
});

test('o resumo exportado contém apenas totais e a taxa ponderada', () => {
  const records = [attempt, { ...attempt, id: 'a2', book: 'Marcos', correct: 1, total: 2 }];
  assert.deepEqual(JSON.parse(exportScoreSummary(records)), { rodadas: 2, perguntas: 6, percentualAcertos: 67 });
  assert.deepEqual(JSON.parse(exportScoreSummary([])), { rodadas: 0, perguntas: 0, percentualAcertos: 0 });
});

test('registro tardio não expulsa rodada mais recente ao atingir o limite', () => {
  const records = Array.from({length:100}, (_, i) => ({...attempt, id:'r'+i,
    at: new Date(Date.UTC(2040, 0, 1, 0, 0, 100-i)).toISOString()}));
  const old = {...attempt, id:'old', at:'2039-12-31T00:00:00Z'};
  assert.deepEqual(prependAttempt(records, old), records);
});

test('histórico armazenado rejeita amplificação e totais impossíveis sem apagar a origem', () => {
  const malformed = [
    Array.from({length:101}, (_, i) => ({...attempt, id:String(i)})),
    [{...attempt, total: Number.MAX_SAFE_INTEGER}],
    [{...attempt, book: 'x'.repeat(100001)}],
    [{...attempt, book: 'x'.repeat(129)}],
    [{...attempt, id:'x\x00'}],
  ];
  for (const data of malformed) assert.throws(() => parseHistory(JSON.stringify(data)), /Histórico inválido/);
});

test('backup aceito contém somente campos conhecidos, não metadados adicionais', () => {
  assert.deepEqual(parseHistory(JSON.stringify([{...attempt, extra:'PRIVADO_FICTICIO'}])), [attempt]);
});
