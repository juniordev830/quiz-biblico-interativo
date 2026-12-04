import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseHistory, prependAttempt, readHistory } from '../src/game.ts';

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
