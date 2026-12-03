import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BOARD_SIZE, DEMO_BOARD, DEMO_WORDS, createDictionary, solveBoard } from './puzzle.js';

const dictionary = createDictionary(DEMO_WORDS);

function BoardGrid({ letters }) {
  const rows = Array.from({ length: BOARD_SIZE }, (_, row) => {
    const start = row * BOARD_SIZE;
    return letters.slice(start, start + BOARD_SIZE);
  });

  return (
    <table className="board" aria-label="4 by 4 letter board">
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {row.map((letter, columnIndex) => <td key={columnIndex}>{letter}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ResultsList({ results }) {
  return (
    <section className="panel results" aria-labelledby="results-heading">
      <h2 id="results-heading">Results</h2>
      <p className="result-status" role="status">
        {results === null
          ? 'Select Solve to see the words on this board.'
          : `${results.length} ${results.length === 1 ? 'word' : 'words'} found`}
      </p>
      {results?.length > 0 && (
        <ul className="word-list">
          {results.map(({ word, score }) => (
            <li key={word}>
              <strong>{word}</strong>
              <span>{score} pts</span>
            </li>
          ))}
        </ul>
      )}
      <p className="scoring">One point per letter.</p>
    </section>
  );
}

function App() {
  const [results, setResults] = useState(null);

  function handleSolve() {
    setResults(solveBoard(DEMO_BOARD, dictionary));
  }

  return (
    <main>
      <header>
        <p className="eyebrow">Fast Batch Hackathon</p>
        <h1>Word Hunt Solver</h1>
        <p>Connect neighboring letters to form words. Each tile can be used once per word.</p>
      </header>
      <div className="workspace">
        <section className="panel puzzle" aria-labelledby="board-heading">
          <h2 id="board-heading">Letter board</h2>
          <BoardGrid letters={DEMO_BOARD} />
          <p className="dictionary"><strong>Word list</strong> {DEMO_WORDS.join(', ')}</p>
          <button type="button" onClick={handleSolve}>Solve</button>
        </section>
        <ResultsList results={results} />
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
