import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoundQuestions, exportScoreSummary, parseHistory, questionsToReview, reviewAnswer, roundSizes, score, selectQuestions, summarize, timeLeft } from './game.ts';
import { levels, questions } from './questions.ts';
import type { Level, Question } from './questions.ts';
import { useHistory } from './storage.ts';

type Round = { id: string; items: Question[]; position: number; answers: Record<string, number>;
  book: string; level: string; timed: boolean; deadline: number | null; finished: boolean };
const books = [...new Set(questions.map(item => item.book))];
const secondsPerQuestion = 25;

function downloadJson(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [book, setBook] = useState('');
  const [level, setLevel] = useState<'' | Level>('');
  const [size, setSize] = useState<typeof roundSizes[number]>(10);
  const [timed, setTimed] = useState(false);
  const [reviewOnly, setReviewOnly] = useState(false);
  const [round, setRound] = useState<Round>();
  const recordedRound = useRef<string | undefined>(undefined);
  const roundHeading = useRef<HTMLHeadingElement>(null);
  const answerFeedback = useRef<HTMLDivElement>(null);
  const answerChoices = useRef<HTMLDivElement>(null);
  const shouldFocusFeedback = useRef(false);
  const [clock, setClock] = useState(Date.now);
  const { history, record, retryPending, restoreHistory, pendingCount, saving, storageError } = useHistory();
  const [backupError, setBackupError] = useState('');

  async function importBackup(file: File) {
    setBackupError('');
    try {
      if (file.size > 400_000) throw new Error();
      const text = new TextDecoder('utf-8', {fatal:true}).decode(await file.arrayBuffer());
      await restoreHistory(parseHistory(text));
    } catch {
      setBackupError('Backup inválido. Nenhum registro foi alterado.');
    }
  }
  const pool = selectQuestions(questions, book, level);
  const question = round?.items[round.position];
  const answer = question && round ? round.answers[question.id] : undefined;
  const left = timeLeft(round?.deadline ?? null, clock);
  const stats = summarize(history);
  const step = !round ? 'setup' : round.finished ? 'result' : round.position;
  const previousStep = useRef(step);

  useLayoutEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    roundHeading.current?.focus();
  }, [step]);

  useLayoutEffect(() => {
    if (answer === undefined || !shouldFocusFeedback.current) return;
    shouldFocusFeedback.current = false;
    answerFeedback.current?.focus();
  }, [answer]);
  const reviewItems = round?.finished && reviewOnly ? questionsToReview(round.items, round.answers) : round?.items;

  useEffect(() => {
    if (round?.deadline == null) return;
    const timer = window.setInterval(() => setClock(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, [round?.deadline]);
  useEffect(() => {
    if (!question || left !== 0) return;
    // Expiration disables the answer buttons. Preserve focus everywhere else.
    if (answerChoices.current?.contains(document.activeElement)) shouldFocusFeedback.current = true;
    setRound(previous => previous && previous.items[previous.position].id === question.id && previous.deadline !== null
      ? { ...previous, answers: { ...previous.answers, [question.id]: -1 }, deadline: null } : previous);
  }, [question, left]);

  useEffect(() => {
    if (!round || round.position !== round.items.length - 1 || answer === undefined
      || recordedRound.current === round.id) return;
    // The round is complete even while the last answer's explanation remains open.
    recordedRound.current = round.id;
    void record({ id: round.id, at: new Date().toISOString(), correct: score(round.items, round.answers),
      total: round.items.length, book: round.book, level: round.level });
  }, [round, answer, record]);

  function start() {
    setReviewOnly(false);
    const now = Date.now();
    setClock(now);
    setRound({ id: crypto.randomUUID(), items: createRoundQuestions(pool, size), position: 0, answers: {}, book, level, timed, deadline: timed ? now + secondsPerQuestion * 1000 : null, finished: false });
  }

  function choose(chosen: number) {
    if (!question || answer !== undefined) return;
    shouldFocusFeedback.current = true;
    setRound(previous => {
      if (!previous || previous.items[previous.position].id !== question.id || question.id in previous.answers) return previous;
      const value = previous.deadline !== null && Date.now() >= previous.deadline ? -1 : chosen;
      return { ...previous, answers: { ...previous.answers, [question.id]: value }, deadline: null };
    });
  }

  function advance() {
    if (!round || !question || answer === undefined || round.finished) return;
    if (round.position < round.items.length - 1) {
      const now = Date.now();
      setClock(now);
      setRound({ ...round, position: round.position + 1, deadline: round.timed ? now + secondsPerQuestion * 1000 : null });
      return;
    }
    setRound({ ...round, finished: true });
  }

  return <div className="split">
    <section className="panel stack" id="rodada" tabIndex={-1}>
      {!round && <form className="form" onSubmit={e => { e.preventDefault(); if (pool.length) start(); }}>
        <h2 ref={roundHeading} tabIndex={-1}>Configurar rodada</h2>
        <div className="two collapse">
          <label>Livro<select value={book} onChange={e => setBook(e.target.value)}><option value="">Todos os livros</option>{books.map(item => <option key={item}>{item}</option>)}</select></label>
          <label>Dificuldade<select value={level} onChange={e => setLevel(e.target.value as typeof level)}><option value="">Todas as dificuldades</option>{levels.map(item => <option key={item}>{item}</option>)}</select></label>
        </div>
        <label>Perguntas por rodada<select value={size} onChange={e => {
          const nextSize = roundSizes.find(item => String(item) === e.target.value);
          if (nextSize !== undefined) setSize(nextSize);
        }}>{roundSizes.map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="check"><input type="checkbox" checked={timed} onChange={e => setTimed(e.target.checked)} /> Cronômetro de {secondsPerQuestion} segundos por pergunta</label>
        <p className="muted">{Math.min(pool.length, size)} pergunta(s) nesta rodada · {pool.length} no filtro.</p>
        <button className="primary" disabled={!pool.length}>Começar quiz</button>
      </form>}
      {round?.finished && <>
        <h2 ref={roundHeading} tabIndex={-1}>Resultado da rodada</h2><p className="quiz-score" role="status">{score(round.items, round.answers)} de {round.items.length}</p>
        <label className="check"><input type="checkbox" checked={reviewOnly} onChange={e => setReviewOnly(e.target.checked)} /> Mostrar só perguntas a revisar</label>
        {reviewOnly && !reviewItems?.length && <p className="muted" role="status">Nenhuma pergunta a revisar nesta rodada.</p>}
        <ul className="list">{reviewItems?.map(item => {
          const review = reviewAnswer(item, round.answers[item.id]);
          return <li className="subtle" key={item.id}>
            <strong>{review.correct ? 'Acertou' : 'Revisar'} · {item.reference}</strong>
            <p>{item.prompt}</p>
            <p className="muted">Sua resposta: {review.selectedOption ?? (review.expired ? 'Tempo esgotado' : 'Sem resposta')}</p>
            {!review.correct && <p>Resposta correta: {review.correctOption}</p>}
            <small>{item.reasoning}</small>
          </li>;
        })}</ul>
        <button className="primary" onClick={() => setRound(undefined)}>Jogar outra rodada</button>
      </>}
      {round && !round.finished && question && <>
        <div className="row between"><span>{round.position + 1} de {round.items.length} · {question.level}</span>
          {left !== null && <span className={'tag ' + (left <= 5 ? 'error' : '')} aria-label="Tempo restante">{left} s</span>}
        </div>
        <progress aria-label="Perguntas percorridas" value={round.position + Number(answer !== undefined)} max={round.items.length} />
        <h2 ref={roundHeading} tabIndex={-1}>{question.prompt}</h2>
        <div ref={answerChoices} className="two collapse">{question.options.map((option, index) => <button
          className={'selection ' + (answer !== undefined && question.answer === index ? 'correct-answer' : '')}
          key={option} disabled={answer !== undefined} onClick={() => choose(index)}>{option}</button>)}</div>
        {answer !== undefined && <>
          <div ref={answerFeedback} className="subtle" role="status" tabIndex={-1}>
            <strong>{answer === -1 ? 'Tempo esgotado' : answer === question.answer ? 'Resposta correta' : 'Resposta incorreta'} · {question.options[question.answer]}</strong>
            <p>{question.reasoning}</p><small>{question.reference}</small>
          </div>
          <button className="primary" onClick={advance}>{round.position === round.items.length - 1 ? 'Ver resultado' : 'Próxima pergunta'}</button>
        </>}
      </>}
      {storageError && <p role="alert" className="error">{storageError}</p>}
      {pendingCount > 0 && <button type="button" disabled={saving} onClick={() => void retryPending()}>
        Tentar salvar pendências
      </button>}
    </section>
    <aside className="stack">
      <section className="panel stack" id="desempenho" tabIndex={-1}>
        <h2>Seu desempenho</h2>
        <div className="three">
          <div className="stat">Rodadas<strong>{stats.rounds}</strong></div>
          <div className="stat">Perguntas<strong>{stats.total}</strong></div>
          <div className="stat">Acertos<strong>{stats.average}%</strong></div>
        </div>
        <button disabled={!history.length} onClick={() => downloadJson(exportScoreSummary(history), 'quiz-desempenho.json')}>
          Baixar resumo do desempenho
        </button>
        <button disabled={!history.length} onClick={() => downloadJson(JSON.stringify(history, null, 2), 'quiz-historico.json')}>Baixar backup do histórico</button>
        <label>Restaurar e mesclar backup<input type="file" accept=".json,application/json" disabled={saving} onChange={e => {const file=e.target.files?.[0]; e.target.value=''; if(file) void importBackup(file);}} /></label>
        <p className="muted">O backup completo inclui datas, livros e resultados. Guarde-o em local privado.</p>
        {backupError && <p role="alert" className="error">{backupError}</p>}
        <p className="muted">Banco inicial com {questions.length} perguntas comentadas.</p>
      </section>
      <section className="panel stack" id="historico" tabIndex={-1}>
        <h2>Histórico</h2>
        {!history.length && <p className="muted">Complete uma rodada para registrar sua pontuação.</p>}
        <ul className="list">{history.map(attempt => <li key={attempt.id} className="subtle">
          <strong>{attempt.correct}/{attempt.total} · {attempt.book || 'Todos os livros'}</strong>
          <p className="muted">{new Date(attempt.at).toLocaleDateString('pt-BR')}{attempt.level && ' · ' + attempt.level}</p>
        </li>)}</ul>
      </section>
    </aside>
  </div>;
}
