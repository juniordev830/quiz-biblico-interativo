import type { Level, Question } from './questions.ts';

export type Attempt = { id: string; at: string; correct: number; total: number; book: string; level: string };
function validText(value: unknown, limit: number) {
  return typeof value === 'string' && value.length <= limit && !/[\u0000-\u001f\u007f-\u009f\ud800-\udfff]/u.test(value);
}

export function parseHistory(raw: string): Attempt[] {
  if (raw.length > 100_000) throw new Error('Histórico inválido.');
  const history: unknown = JSON.parse(raw);
  if (!Array.isArray(history) || history.length > 100 || !history.every((attempt: Partial<Attempt> | null) =>
    attempt && typeof attempt.id === 'string' && attempt.id.length > 0 && validText(attempt.id, 64)
    && typeof attempt.at === 'string' && validText(attempt.at, 48) && Number.isFinite(Date.parse(attempt.at))
    && validText(attempt.book, 128) && validText(attempt.level, 32)
    && typeof attempt.total === 'number' && Number.isSafeInteger(attempt.total) && attempt.total > 0 && attempt.total <= 20
    && typeof attempt.correct === 'number' && Number.isSafeInteger(attempt.correct)
    && attempt.correct >= 0 && attempt.correct <= attempt.total
  ) || new Set(history.map(attempt => attempt.id)).size !== history.length) {
    throw new Error('Histórico inválido.');
  }
  return history.map(({id, at, book, level, correct, total}) => ({id, at, book, level, correct, total}));
}

export function readHistory(storage: Pick<Storage, 'getItem'>, key: string): Attempt[] {
  const raw = storage.getItem(key);
  return raw === null ? [] : parseHistory(raw);
}

export function prependAttempt(history: Attempt[], attempt: Attempt): Attempt[] {
  return history.some(item => item.id === attempt.id) ? history : [attempt, ...history].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 100);
}

export function mergePendingHistory(history: Attempt[], pending: readonly Attempt[]): Attempt[] {
  const ids = new Set(history.map(item => item.id));
  const additions = pending.filter(item => {
    if (ids.has(item.id)) return false;
    ids.add(item.id);
    return true;
  });
  if (!additions.length) return history;
  return [...history, ...additions].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 100);
}

export const selectQuestions = (questions: Question[], book: string, level: '' | Level) =>
  questions.filter(question => (!book || question.book === book) && (!level || question.level === level));

export function shuffle<T>(items: T[], random = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

export const roundSizes = [5, 10, 20] as const;

export function createRoundQuestions(pool: Question[], size: typeof roundSizes[number], random = Math.random) {
  return shuffle(pool, random).slice(0, size).map(item => {
    const options = shuffle(item.options, random);
    return { ...item, options, answer: options.indexOf(item.options[item.answer]) };
  });
}

export function score(questions: Question[], answers: Record<string, number>) {
  return questions.reduce((total, question) => total + Number(answers[question.id] === question.answer), 0);
}

export function questionsToReview(questions: Question[], answers: Record<string, number>) {
  return questions.filter(question => answers[question.id] !== question.answer);
}

export function reviewAnswer(question: Question, answer: number | undefined) {
  return {
    correctOption: question.options[question.answer],
    selectedOption: answer === undefined ? undefined : question.options[answer],
    expired: answer === -1,
    correct: answer === question.answer,
  };
}

export function summarize(history: Attempt[]) {
  const total = history.reduce((sum, item) => sum + item.total, 0);
  const correct = history.reduce((sum, item) => sum + item.correct, 0);
  return { rounds: history.length, total, average: total ? Math.round(correct * 100 / total) : 0 };
}

export function exportScoreSummary(history: Attempt[]): string {
  const { rounds, total, average } = summarize(history);
  return JSON.stringify({ rodadas: rounds, perguntas: total, percentualAcertos: average }, null, 2) + '\n';
}

export function timeLeft(deadline: number | null, now: number) {
  return deadline === null ? null : Math.max(0, Math.ceil((deadline - now) / 1000));
}
