import { useState } from 'react';

export function Leaderboard({ board, nickname, points }) {
  const [scores, setScores] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const endpoint = `/api/leaderboard/${board.join('')}`;

  async function requestScores(save = false) {
    setBusy(true);
    setMessage('');
    let saved = false;
    try {
      if (save) {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nickname, points }),
        });
        if (!response.ok) throw new Error('Score submission failed');
        saved = true;
      }

      const response = await fetch(endpoint, { cache: 'no-store' });
      if (!response.ok) throw new Error('Leaderboard request failed');
      setScores(await response.json());
      if (saved) setMessage('Score submitted. Your best score for this board is kept.');
    } catch {
      setMessage(saved ? 'Score submitted. Refresh the leaderboard to see the latest rankings.' : 'Couldn’t reach the leaderboard. Open WordQuest from its FastAPI server to use it.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="leaderboard" aria-labelledby="leaderboard-heading">
      <h3 id="leaderboard-heading">Board leaderboard</h3>
      <p className="status">Best scores for this exact grid. Use a nickname to submit yours.</p>
      <div className="friend-actions">
        <button type="button" className="button secondary" onClick={() => requestScores()} disabled={busy}>
          {scores ? 'Refresh scores' : 'View scores'}
        </button>
        <button type="button" className="button secondary" onClick={() => requestScores(true)} disabled={busy || !nickname}>
          Submit score
        </button>
      </div>
      <p className="status" role="status">{busy ? 'Loading leaderboard…' : message}</p>
      {scores?.length > 0 && (
        <ol className="leaderboard-scores">
          {scores.map(({ nickname: name, points: score }) => (
            <li key={name}><bdi>{name}</bdi><span className="points">{score} pts</span></li>
          ))}
        </ol>
      )}
      {scores?.length === 0 && <p className="status">No scores yet for this board.</p>}
    </section>
  );
}
