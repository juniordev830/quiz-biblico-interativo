import { useEffect, useState } from 'react';
import { prependAttempt, readHistory } from './game.ts';
import type { Attempt } from './game.ts';

const historyKey = 'quiz-v1';
const readError = 'Não foi possível ler o histórico local. Os dados anteriores foram preservados.';
const writeError = 'Não foi possível salvar no histórico local. A rodada fica disponível nesta sessão.';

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
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === historyKey || event.key === null) setSaved(loadHistory());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  async function record(attempt: Attempt) {
    setSession(previous => prependAttempt(previous, attempt));
    function write() {
      const current = readHistory(localStorage, historyKey);
      const next = prependAttempt(current, attempt);
      if (next !== current) localStorage.setItem(historyKey, JSON.stringify(next));
    }
    try {
      // All updated tabs use the same origin-wide lock around read + write.
      if (navigator.locks) await navigator.locks.request(historyKey, write);
      else write();
      setSaved(loadHistory());
      setSession(previous => previous.filter(item => item.id !== attempt.id));
    } catch {
      setSaveFailed(true);
    }
  }

  const ids = new Set(saved.history.map(item => item.id));
  const history = [...session.filter(item => !ids.has(item.id)), ...saved.history].slice(0, 100);
  return { history, record, storageError: [saved.error, saveFailed ? writeError : ''].filter(Boolean).join(' ') };
}
