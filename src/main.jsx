import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BoardGrid } from './BoardGrid.jsx';
import { Dashboard } from './Dashboard.jsx';
import { FriendChallenge } from './FriendChallenge.jsx';
import { OneTileChallenge } from './OneTileChallenge.jsx';
import { PlayRound } from './PlayRound.jsx';
import { PathReplay } from './PathReplay.jsx';
import {
  BOARD_SIZE, BOARD_SIZES, DEFAULT_MINIMUM, DEMO_BOARD, DEMO_WORDS, MAX_ATTEMPTS,
  createDictionary, decodeChallengeBoard, generateBoard, getBoardSize, invalidTiles, parseMinimum, randomBoard, solveBoard,
} from './puzzle.js';
import wordList from './words.txt';

const dictionary = createDictionary(wordList.trim().split('\n'));
const demoDictionary = createDictionary(DEMO_WORDS);
const linkedCode = new URLSearchParams(window.location.search).get('challenge');
const linkedBoard = linkedCode ? decodeChallengeBoard(linkedCode) : null;
const screens = {
  Dashboard: '',
  Solver: 'Edit the letters, solve this board, or generate a new one.',
  Play: 'Find words on the current board and replay any you missed.',
  Challenge: 'Change one letter and see which words you unlock.',
  'Friend Challenge': 'Create a custom board and send it to a friend.',
  About: '',
};

const screenIcons = { Dashboard: '◫', Solver: '▦', Play: '▷', Challenge: '↔', 'Friend Challenge': '↗', About: 'ⓘ' };
const screenTitles = { Challenge: 'One-Tile Challenge', About: 'About WordQuest' };

function BoardGenerator({ size, minimum, busy, minimumError, status, onSizeChange, onMinimumChange, onGenerate }) {
  return (
    <section className="panel" aria-labelledby="generator-heading">
      <div className="panel-heading">
        <h2 id="generator-heading">Generate a board</h2>
      </div>
      <form className="generator-form" onSubmit={event => { event.preventDefault(); onGenerate(); }}>
        <div className="generator-fields">
          <label>
            New board size
            <select value={size} disabled={busy} onChange={event => onSizeChange(Number(event.target.value))}>
              {BOARD_SIZES.map(option => <option key={option} value={option}>{option} × {option}</option>)}
            </select>
          </label>
          <label>
            Minimum words
            <input
              type="text" inputMode="numeric" value={minimum} disabled={busy}
              onChange={event => onMinimumChange(event.target.value)}
              aria-invalid={minimumError || undefined}
              aria-describedby={minimumError ? 'generator-status' : undefined}
            />
          </label>
        </div>
        <button className="button secondary" type="submit" disabled={busy}>
          {busy ? 'Generating…' : 'Generate'}
        </button>
      </form>
      <p id="generator-status" className={minimumError ? 'status error' : 'status'} role="status">{status}</p>
    </section>
  );
}

function matchesWordLength(word, lengthFilter) {
  if (lengthFilter === 'all') return true;
  return lengthFilter === '5+' ? word.length >= 5 : word.length === Number(lengthFilter);
}

function ResultsList({
  results, selectedWord, demoMode, busy, lengthFilter,
  onSelectWord, onFullDictionary, onLengthChange,
}) {
  const count = results?.length ?? 0;
  const visibleResults = results?.filter(({ word }) => matchesWordLength(word, lengthFilter)) ?? [];
  const countLabel = lengthFilter === 'all' || count === 0
    ? `${count} ${count === 1 ? 'word' : 'words'}`
    : `${visibleResults.length} of ${count} words`;

  return (
    <section className="panel results-panel" aria-labelledby="results-heading">
      <div className="panel-heading results-heading">
        <div>
          <h2 id="results-heading">Results</h2>
          <p>Select a word to replay its path.</p>
        </div>
        {results && <span className="count" role="status">{countLabel}</span>}
      </div>
      {demoMode && (
        <div className="dictionary-mode">
          <span>Demo dictionary</span>
          <button type="button" className="text-button" onClick={onFullDictionary} disabled={busy}>
            Use full dictionary
          </button>
        </div>
      )}
      {count > 0 ? (
        <>
          <label className="word-length-filter">
            Word length
            <select value={lengthFilter} disabled={busy} onChange={event => onLengthChange(event.target.value)}>
              <option value="all">All lengths</option>
              <option value="3">3 letters</option>
              <option value="4">4 letters</option>
              <option value="5+">5+ letters</option>
            </select>
          </label>
          {visibleResults.length > 0 ? (
            <>
              <div className="result-labels" aria-hidden="true"><span>Word</span><span>Score</span></div>
              <ul className="result-list" aria-label="Found words">
                {visibleResults.map(({ word, score }) => (
                  <li key={word}>
                    <button
                      type="button" className="result-button" aria-pressed={word === selectedWord}
                      onClick={() => onSelectWord(word)}
                    >
                      <span className="result-word">{word}</span>
                      <span className="points">{score} pts</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="status">No words of this length. Choose another length to see more results.</p>}
        </>
      ) : (
        <div className="empty-results">
          <div className="empty-icon" aria-hidden="true"><span /></div>
          <h3>{results ? 'No words found' : 'Ready to solve'}</h3>
          <p>{results ? 'Try changing a few tiles or generating a fresh board.' : 'Solve the board to see the words hidden in its tiles.'}</p>
        </div>
      )}
      <div className="result-footer">One point per letter</div>
    </section>
  );
}

function App() {
  const [board, setBoard] = useState(linkedBoard ?? DEMO_BOARD);
  const [newBoardSize, setNewBoardSize] = useState(linkedBoard ? getBoardSize(linkedBoard) : BOARD_SIZE);
  const [minimum, setMinimum] = useState(String(DEFAULT_MINIMUM));
  const [results, setResults] = useState(null);
  const [lengthFilter, setLengthFilter] = useState('all');
  const [selectedWord, setSelectedWord] = useState(null);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState('');
  const [generatorStatus, setGeneratorStatus] = useState('');
  const [invalid, setInvalid] = useState([]);
  const [minimumError, setMinimumError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [screen, setScreen] = useState(linkedBoard ? 'Play' : linkedCode === null ? 'Dashboard' : 'Friend Challenge');
  const [invalidLink, setInvalidLink] = useState(linkedCode !== null && !linkedBoard);

  const boardSize = getBoardSize(board);
  const selected = results?.find(result => result.word === selectedWord);
  const visiblePath = selected?.path.slice(0, step) ?? [];

  function resetReplay() {
    setSelectedWord(null);
    setStep(0);
  }

  function openScreen(name) {
    setInvalidLink(false);
    if (name !== 'Play') {
      setScreen(name);
      if (name === 'About') window.scrollTo(0, 0);
      return;
    }

    const errors = invalidTiles(board);
    setInvalid(errors);
    if (errors.length) {
      setStatus('Enter one letter from A to Z in each highlighted tile first.');
      document.getElementById(`tile-${errors[0]}`)?.focus();
      setScreen('Solver');
      return;
    }
    setStatus('');
    setScreen(name);
  }

  function editTile(index, value) {
    const letter = /^[a-z]$/.test(value) ? value.toUpperCase() : value;
    setBoard(current => current.map((tile, position) => position === index ? letter : tile));
    setResults(null);
    resetReplay();
    setInvalid([]);
    setStatus('');
    if (!minimumError) setGeneratorStatus('');
  }

  function editNewBoardSize(value) {
    setNewBoardSize(value);
    if (!minimumError) setGeneratorStatus('');
  }

  function editMinimum(value) {
    setMinimum(value);
    setMinimumError(false);
    setGeneratorStatus('');
  }

  function solve() {
    const errors = invalidTiles(board);
    setInvalid(errors);

    if (errors.length) {
      setStatus('Enter one letter from A to Z in each highlighted tile.');
      document.getElementById(`tile-${errors[0]}`)?.focus();
      return;
    }

    const found = solveBoard(board, demoMode ? demoDictionary : dictionary);
    setResults(found);
    resetReplay();
    setStatus(`Found ${found.length} ${found.length === 1 ? 'word' : 'words'}.`);
  }

  async function generate() {
    const target = parseMinimum(minimum, dictionary.words.size);
    setMinimumError(target === null);

    if (target === null) {
      setGeneratorStatus(`Enter a whole number from 1 to ${dictionary.words.size.toLocaleString('en')} for Minimum words.`);
      return;
    }

    setBusy(true);
    setGeneratorStatus('Searching for a board…');
    try {
      const generated = await generateBoard(target, dictionary, () => randomBoard(newBoardSize));
      if (generated) {
        setBoard(generated.board);
        setResults(generated.results);
        setInvalid([]);
        setStatus('');
        resetReplay();
        setDemoMode(false);
        const wordCount = generated.results.length;
        const wordLabel = wordCount === 1 ? 'word' : 'words';
        setGeneratorStatus(`Generated a board with ${wordCount} ${wordLabel} on attempt ${generated.attempt}.`);
      } else {
        setGeneratorStatus(`No board met the minimum after ${MAX_ATTEMPTS} attempts. Try again or lower the minimum.`);
      }
    } finally {
      setBusy(false);
    }
  }

  function selectWord(word) {
    setSelectedWord(word);
    setStep(1);
  }

  function changeWordLength(value) {
    setLengthFilter(value);
    if (selectedWord && !matchesWordLength(selectedWord, value)) resetReplay();
  }

  function showDemo() {
    setScreen('Solver');
    setBoard(DEMO_BOARD);
    setNewBoardSize(BOARD_SIZE);
    setLengthFilter('all');
    setResults(solveBoard(DEMO_BOARD, demoDictionary));
    setDemoMode(true);
    setInvalid([]);
    setMinimumError(false);
    setGeneratorStatus('');
    selectWord('CATER');
    setStatus('CATER demo loaded. Use Next to trace the word.');
    window.scrollTo(0, 0);
  }

  function useFullDictionary() {
    setDemoMode(false);
    setResults(null);
    resetReplay();
    setInvalid([]);
    setStatus('Full dictionary ready. Select Solve to find words.');
  }

  function playChallenge(challengeBoard) {
    setBoard(challengeBoard);
    setNewBoardSize(getBoardSize(challengeBoard));
    setResults(null);
    setLengthFilter('all');
    resetReplay();
    setInvalid([]);
    setStatus('');
    setGeneratorStatus('');
    setMinimumError(false);
    setDemoMode(false);
    setInvalidLink(false);
    setScreen('Play');
    window.scrollTo(0, 0);
  }

  return (
    <div className="site">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          <span>WordQuest</span>
        </div>
        <nav className="workspace-nav" aria-label="WordQuest workspaces">
          {Object.keys(screens).map(name => (
            <button
              key={name} type="button"
              aria-current={screen === name ? 'page' : undefined}
              disabled={busy}
              onClick={() => openScreen(name)}
            >
              <span className="nav-icon" aria-hidden="true">{screenIcons[name]}</span>
              {name === 'Friend Challenge' ? 'Friends' : name}
            </button>
          ))}
        </nav>
      </aside>

      <main className={screen === 'Play' ? 'screen play-screen' : 'screen'}>
        {screen !== 'Dashboard' && (
          <header className="intro">
            <h1>{screenTitles[screen] ?? screen}</h1>
            {screens[screen] && <p>{screens[screen]}</p>}
          </header>
        )}

        {screen === 'Dashboard' && (
          <Dashboard
            board={board} onOpenSolver={() => setScreen('Solver')}
            onOpenPlay={() => openScreen('Play')} onLoadDemo={showDemo}
            onOpenChallenge={() => openScreen('Challenge')}
          />
        )}
        {screen === 'Play' && (
          <PlayRound board={board} dictionary={dictionary} />
        )}
        {screen === 'Friend Challenge' && (
          <FriendChallenge board={board} onPlay={playChallenge} invalidLink={invalidLink} />
        )}
        {screen === 'About' && (
          <div className="workspace about-content">
            <section className="panel panel-heading">
              <h2>How to play</h2>
              <p>Tap or drag across neighboring tiles, including diagonals, to spell words. Use each tile once per word and earn one point per letter.</p>
              <button type="button" className="button primary" onClick={() => openScreen('Play')}>Play a round</button>
            </section>
            <section className="panel panel-heading">
              <h2>Challenge a friend</h2>
              <p>Build a grid and share its link or code so you can both play the same board. After your round, use a nickname to submit a score to the board’s leaderboard when it’s available.</p>
              <button type="button" className="button secondary" onClick={() => openScreen('Friend Challenge')}>Create a challenge</button>
            </section>
          </div>
        )}
        {screen === 'Challenge' && (invalidTiles(board).length ? (
          <section className="panel">
            <p className="status">Fill each tile on the active board before comparing a swap.</p>
            <button type="button" className="button secondary" onClick={() => openScreen('Solver')}>Open Solver</button>
          </section>
        ) : <OneTileChallenge board={board} dictionary={dictionary} />
        )}
        {screen === 'Solver' && (
          <div className="workspace">
            <section className="panel board-panel" aria-labelledby="board-heading">
              <div className="panel-heading">
                <div className="results-heading">
                  <h2 id="board-heading">Letter board</h2>
                  <span className="count">{boardSize} × {boardSize}</span>
                </div>
                <p>Select any tile to change its letter.</p>
              </div>
              <div className="controls">
                <button className="button primary" type="button" onClick={solve} disabled={busy}>Solve</button>
              </div>
              <p id="board-status" className={invalid.length ? 'status error' : 'status'} role="status">
                {status}
              </p>
              <BoardGrid
                board={board} visiblePath={visiblePath} invalid={invalid}
                busy={busy} onCellChange={editTile}
              />
              <PathReplay
                selected={selected} step={step}
                onStepChange={setStep}
              />
            </section>

            <div className="solver-side">
              <BoardGenerator
                size={newBoardSize} minimum={minimum} busy={busy} minimumError={minimumError}
                status={generatorStatus} onSizeChange={editNewBoardSize} onMinimumChange={editMinimum}
                onGenerate={generate}
              />
              <ResultsList
                results={results} selectedWord={selectedWord} demoMode={demoMode} busy={busy} lengthFilter={lengthFilter}
                onSelectWord={selectWord} onFullDictionary={useFullDictionary} onLengthChange={changeWordLength}
              />
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
