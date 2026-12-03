import { useState } from 'react';
import { BoardGrid } from './BoardGrid.jsx';
import { Leaderboard } from './Leaderboard.jsx';
import { PathReplay } from './PathReplay.jsx';
import { canPickTile, getBoardSize, solveBoard } from './puzzle.js';

export function PlayRound({ board, dictionary }) {
  const [nickname, setNickname] = useState('');
  const [selection, setSelection] = useState({ path: [], feedback: null, showHint: false });
  const [foundWords, setFoundWords] = useState([]);
  const [answers] = useState(() => solveBoard(board, dictionary));
  const [ended, setEnded] = useState(false);
  const [selected, setSelected] = useState(null);
  const [step, setStep] = useState(1);

  const { path, feedback, showHint } = selection;
  const size = getBoardSize(board);
  const word = path.map(tile => board[tile]).join('');
  const score = foundWords.reduce((total, found) => total + found.length, 0);
  const missed = answers.filter(answer => !foundWords.includes(answer.word));
  const hintTile = showHint ? missed[0]?.path[0] : undefined;
  const visiblePath = ended ? selected?.path.slice(0, step) ?? [] : path;
  const nextMove = word ? 'Choose the next neighboring tile.' : 'Choose a starting tile.';
  const playerName = nickname.trim();

  function pickTile(tile, tracing = false) {
    setSelection(current => {
      if (canPickTile(current.path, tile, size)) {
        return { path: [...current.path, tile], feedback: null, showHint: false };
      }
      if (tracing) return current;
      const message = current.path.includes(tile) ? 'That tile is already in this word.' : 'Choose a neighboring tile.';
      return { ...current, feedback: { tone: 'warning', message } };
    });
  }

  function undo() {
    setSelection({ path: path.slice(0, -1), feedback: null, showHint: false });
  }

  function clear() {
    setSelection({ path: [], feedback: null, showHint: false });
  }

  function submit() {
    if (!dictionary.words.has(word)) {
      setSelection({ ...selection, feedback: { tone: 'warning', message: `${word} is outside the accepted word list.` } });
      return;
    }
    if (foundWords.includes(word)) {
      setSelection({ path: [], feedback: { tone: 'warning', message: `You already found ${word}.` }, showHint: false });
      return;
    }
    setFoundWords([...foundWords, word]);
    setSelection({ path: [], feedback: { tone: 'success', message: `${word} added for ${word.length} points.` }, showHint: false });
  }

  function showStartingTile() {
    const start = missed[0].path[0];
    const row = Math.floor(start / size) + 1;
    const column = start % size + 1;
    setSelection({
      ...selection,
      showHint: true,
      feedback: { tone: 'hint', message: `Try row ${row}, column ${column}, marked with a question mark.` },
    });
  }

  function endRound() {
    clear();
    setEnded(true);
  }

  function playAgain() {
    clear();
    setFoundWords([]);
    setSelected(null);
    setStep(1);
    setEnded(false);
  }

  function selectMissedWord(answer) {
    setSelected(answer);
    setStep(1);
    document.getElementById('replay-heading')?.focus({ preventScroll: true });
    document.getElementById('round-board')?.scrollIntoView({ block: 'nearest' });
  }

  return (
    <div className="workspace play-workspace">
      <section id="round-board" className="panel board-panel" aria-labelledby="play-heading">
        <div className="play-board-heading">
          <div className="panel-heading">
            <h2 id="play-heading">{ended ? 'Review the board' : 'Find a word'}</h2>
            {!ended && <p>Tap or drag across neighboring tiles. Use each tile once per word.</p>}
          </div>
          <label className="round-nickname">
            Nickname (optional)
            <input value={nickname} maxLength={24} autoComplete="off" spellCheck={false} onChange={event => setNickname(event.target.value)} />
          </label>
        </div>
        <div className="round-readout">
          <p className="round-word" role="status">
            {ended ? 'Round complete' : 'Current word'}
            {!ended && <strong>{word || '—'}</strong>}
          </p>
          <p className="round-score">
            {ended ? 'Final score' : 'Score'}
            <strong>{score} pts</strong>
          </p>
        </div>
        {!ended && (
          <p className="play-feedback" data-tone={feedback?.tone} role="status">
            {feedback?.message || nextMove}
          </p>
        )}
        <BoardGrid
          board={board} visiblePath={visiblePath} hintTile={hintTile}
          onPickTile={ended ? undefined : pickTile} connectPath traceTiles={!ended}
        />
        {ended ? (
          <PathReplay selected={selected} step={step} onStepChange={setStep} />
        ) : (
          <>
            <div className="controls play-controls">
              <button type="button" className="button primary" onClick={submit} disabled={word.length < 3}>Submit</button>
              <button type="button" className="button secondary" onClick={undo} disabled={!path.length}>Undo</button>
              <button type="button" className="button secondary" onClick={clear} disabled={!path.length}>Clear</button>
              <button type="button" className="button secondary" onClick={showStartingTile} disabled={!missed.length || path.length > 0}>Hint</button>
              <button type="button" className="button secondary end-round" onClick={endRound}>End Round</button>
            </div>
          </>
        )}
      </section>
      <section className="panel results-panel" aria-labelledby="your-words-heading">
        <div className="panel-heading">
          <h2 id="your-words-heading">Your Words</h2>
          {ended && playerName && <p className="round-player">Player: <bdi>{playerName}</bdi></p>}
        </div>
        {foundWords.length ? (
          <ul className="result-list">
            {foundWords.map(found => (
              <li className="played-word" key={found}>
                <span className="result-word">{found}</span>
                <span className="points">{found.length} pts</span>
              </li>
            ))}
          </ul>
        ) : <p className="status">{ended ? 'No words submitted.' : 'Submitted words will appear here.'}</p>}
        {ended && (
          <div className="missed-words">
            <div className="results-heading">
              <h3>Missed Words</h3>
              <span className="count">Found {foundWords.length} of {answers.length}</span>
            </div>
            {missed.length ? (
              <ul className="result-list" aria-label="Missed words">
                {missed.map(answer => (
                  <li key={answer.word}>
                    <button
                      type="button" className="result-button" aria-pressed={selected === answer}
                      onClick={() => selectMissedWord(answer)}
                    >
                      <span className="result-word">{answer.word}</span>
                      <span className="points">{answer.score} pts</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="status">{answers.length ? 'You found every word.' : 'This board has no accepted words.'}</p>}
            <div className="controls">
              <button type="button" className="button primary" onClick={playAgain}>Play Again</button>
            </div>
            <Leaderboard board={board} nickname={playerName} points={score} />
          </div>
        )}
      </section>
    </div>
  );
}
