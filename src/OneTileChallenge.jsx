import { useState } from 'react';
import { BoardGrid } from './BoardGrid.jsx';
import { PathReplay } from './PathReplay.jsx';
import { DEFAULT_MINIMUM, compareBoardWords, generateBoard, getBoardSize, randomBoard, solveBoard } from './puzzle.js';

export function OneTileChallenge({ board: solverBoard, dictionary }) {
  const [solverWords] = useState(() => solveBoard(solverBoard, dictionary));
  const [generated, setGenerated] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [gridStatus, setGridStatus] = useState('');
  const [tile, setTile] = useState(null);
  const [letter, setLetter] = useState('');
  const [comparison, setComparison] = useState(null);
  const [selected, setSelected] = useState(null);
  const [step, setStep] = useState(1);

  const board = generated?.board ?? solverBoard;
  const originalWords = generated?.results ?? solverWords;
  const size = getBoardSize(board);
  const chosen = tile !== null;
  const sameLetter = chosen && letter === board[tile];
  const canCompare = chosen && Boolean(letter) && !sameLetter;
  const net = comparison ? comparison.wordCount - originalWords.length : 0;
  const netLabel = net > 0 ? `+${net}` : net;

  function setChallengeGrid(nextGrid) {
    setGenerated(nextGrid);
    setTile(null);
    setLetter('');
    setComparison(null);
    setSelected(null);
    setStep(1);
  }

  async function generateGrid() {
    setGenerating(true);
    setGridStatus('');
    try {
      const nextGrid = await generateBoard(DEFAULT_MINIMUM, dictionary, () => randomBoard(size));
      if (nextGrid) setChallengeGrid(nextGrid);
      setGridStatus(nextGrid ? 'New challenge grid ready.' : 'No playable grid found. Try again.');
    } finally {
      setGenerating(false);
    }
  }

  function pickTile(index) {
    if (tile === index) return;
    setTile(index);
    setLetter('');
    setComparison(null);
    setSelected(null);
  }

  function editLetter(value) {
    setLetter(value.replace(/[^a-z]/gi, '').slice(0, 1).toUpperCase());
    setComparison(null);
    setSelected(null);
  }

  function compare(event) {
    event.preventDefault();
    if (!canCompare) return;
    const editedBoard = [...board];
    editedBoard[tile] = letter;
    const words = solveBoard(editedBoard, dictionary);
    setComparison({ board: editedBoard, wordCount: words.length, ...compareBoardWords(originalWords, words) });
    setSelected(null);
    setStep(1);
  }

  function replay(word) {
    setSelected(word);
    setStep(1);
    document.getElementById('replay-heading')?.focus({ preventScroll: true });
    document.getElementById('challenge-board')?.scrollIntoView({ block: 'nearest' });
  }

  return (
    <div className="workspace">
      <section id="challenge-board" className="panel board-panel" aria-labelledby="swap-heading">
        <div className="panel-heading">
          <div className="results-heading">
            <h2 id="swap-heading">{comparison ? 'Board after swap' : 'Pick a tile'}</h2>
            <span className="count">{size} × {size}</span>
          </div>
          <p>
            {chosen
              ? `Row ${Math.floor(tile / size) + 1}, column ${tile % size + 1} · ${board[tile]}${comparison ? ` → ${letter}` : ''}`
              : 'Choose the letter you want to replace.'}
          </p>
        </div>
        <div className="controls">
          <button type="button" className="button secondary" onClick={generateGrid} disabled={generating}>
            {generating ? 'Generating…' : 'New challenge grid'}
          </button>
          {generated && (
            <button type="button" className="button secondary" disabled={generating} onClick={() => {
              setChallengeGrid(null);
              setGridStatus('Solver grid restored.');
            }}>
              Use Solver grid
            </button>
          )}
        </div>
        <p className="status" role="status">{gridStatus || (generated ? 'Using a separate challenge grid.' : 'Starting from the Solver grid.')}</p>
        <div className="challenge-grid">
          <BoardGrid
            board={comparison?.board ?? board} visiblePath={selected?.path.slice(0, step) ?? []}
            markedTile={tile} onPickTile={pickTile} connectPath
          />
        </div>
        <form className="swap-form" onSubmit={compare}>
          <label>
            Replacement letter
            <input
              value={letter} maxLength={1} disabled={!chosen} autoComplete="off" autoCapitalize="characters"
              spellCheck={false} onChange={event => editLetter(event.target.value)}
              aria-invalid={sameLetter || undefined} aria-describedby={sameLetter ? 'swap-feedback' : undefined}
            />
          </label>
          <button className="button primary" type="submit" disabled={!canCompare || generating}>Compare</button>
        </form>
        {sameLetter && <p id="swap-feedback" className="status">Choose a different letter.</p>}
        {comparison && <PathReplay selected={selected} step={step} onStepChange={setStep} />}
      </section>

      <section className="panel" aria-labelledby="comparison-heading">
        <div className="panel-heading"><h2 id="comparison-heading">Word comparison</h2></div>
        <dl className="swap-totals" aria-live="polite">
          <div><dt>Original</dt><dd>{originalWords.length}</dd></div>
          <div><dt>After swap</dt><dd>{comparison?.wordCount ?? '—'}</dd></div>
          <div><dt>Net change</dt><dd>{comparison ? netLabel : '—'}</dd></div>
        </dl>
        {!comparison && <p className="status">Compare a swap to see which words change.</p>}
        {comparison?.gained.length > 0 && <p className="status">Select a gained word to replay its path.</p>}
        {comparison && (
          <div className="swap-results">
            <section aria-labelledby="gained-heading">
              <h3 id="gained-heading">Words gained <span className="count">+{comparison.gained.length}</span></h3>
              {comparison.gained.length > 0 ? (
                <ul className="result-list" aria-label="Words gained">
                  {comparison.gained.map(word => (
                    <li key={word.word}>
                      <button
                        type="button" className="result-button" aria-pressed={selected === word}
                        onClick={() => replay(word)}
                      >
                        <span className="result-word">{word.word}</span><span className="points">{word.score} pts</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="status">No words gained.</p>}
            </section>
            <section aria-labelledby="lost-heading">
              <h3 id="lost-heading">Words lost <span className="count">−{comparison.lost.length}</span></h3>
              {comparison.lost.length > 0 ? (
                <ul className="result-list" aria-label="Words lost">
                  {comparison.lost.map(({ word }) => <li className="played-word" key={word}>{word}</li>)}
                </ul>
              ) : <p className="status">No words lost.</p>}
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
