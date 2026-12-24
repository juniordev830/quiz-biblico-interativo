import { useEffect, useState } from 'react';
import { mergePendingHistory, prependAttempt, readHistory } from './game.ts';
import type { Attempt } from './game.ts';

const historyKey = 'quiz-v1';
const readError = 'Não foi possível ler o histórico local. Os dados anteriores foram preservados.';

function loadHistory() {
  try {
    return { history: readHistory(localStorage, historyKey), error: '' };
  } catch {
    return { history: [], error: readError };
  }
}

export function useHistory() {
  const [saved, setSaved] = useState(loadHistory);
  const [session, setSession] = useState<Attempt[]>([]);
  const [writesInFlight, setWritesInFlight] = useState(0);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === historyKey || event.key === null) setSaved(loadHistory());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  async function save(attempts: Attempt[], merge: (current: Attempt[]) => Attempt[]) {
    setWritesInFlight(count => count + 1);
    const completed = new Set(attempts.map(item => item.id));
    function write() {
      const current = readHistory(localStorage, historyKey);
      const next = merge(current);
      if (next !== current) localStorage.setItem(historyKey, JSON.stringify(next));
    }
    try {
      // All updated tabs use the same origin-wide lock around read + write.
      if (navigator.locks) await navigator.locks.request(historyKey, write);
      else write();
      setSession(previous => previous.filter(item => !completed.has(item.id)));
    } catch {
      // Leave the attempts in this session, including when the read itself failed.
    } finally {
      setSaved(loadHistory());
      setWritesInFlight(count => count - 1);
    }
  }

  function record(attempt: Attempt) {
    setSession(previous => prependAttempt(previous, attempt));
    return save([attempt], current => prependAttempt(current, attempt));
  }

  const ids = new Set(saved.history.map(item => item.id));
  const pending = session.filter(item => !ids.has(item.id));
  const saving = writesInFlight > 0;

  function restoreHistory(attempts: Attempt[]) {
    setSession(previous => mergePendingHistory(previous, attempts));
    return save(attempts, current => mergePendingHistory(current, attempts));
  }

  function retryPending() {
    if (!pending.length || saving) return;
    return save(pending, current => mergePendingHistory(current, pending));
  }

  const pendingError = pending.length && !saving
    ? (pending.length === 1 ? '1 rodada pendente' : pending.length + ' rodadas pendentes')
      + ' no histórico local. As pendências ficam disponíveis nesta sessão.'
    : '';
  return {
    history: mergePendingHistory(saved.history, pending), record, retryPending, restoreHistory,
    pendingCount: pending.length, saving,
    storageError: [saved.error, pendingError].filter(Boolean).join(' '),
  };
}
