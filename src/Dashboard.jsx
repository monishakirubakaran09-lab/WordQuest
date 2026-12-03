import { BoardGrid } from './BoardGrid.jsx';
import { getBoardSize } from './puzzle.js';

export function Dashboard({ board, onOpenSolver, onOpenPlay, onLoadDemo, onOpenChallenge }) {
  const size = getBoardSize(board);
  return (
    <div className="dashboard">
      <section className="dashboard-hero" aria-labelledby="dashboard-title">
        <div className="hero-copy">
          <h1 id="dashboard-title">WordQuest<span>.</span></h1>
          <p>Find words by connecting neighboring letters. Play the current board or make a new puzzle in Solver.</p>
          <button type="button" className="button hero-button" onClick={onOpenPlay}>
            Play this board <span aria-hidden="true">↗</span>
          </button>
        </div>
        <section className="board-preview" aria-labelledby="current-board">
          <div className="results-heading">
            <h2 id="current-board">Current board</h2>
            <span>{size} × {size}</span>
          </div>
          <BoardGrid board={board} visiblePath={[]} />
        </section>
      </section>

      <div className="dashboard-actions">
        <section className="panel dashboard-action">
          <span className="action-icon" aria-hidden="true">▦</span>
          <h2>Solver workspace</h2>
          <p>Edit the grid, find every accepted word, or generate a new board.</p>
          <button type="button" className="button secondary" onClick={onOpenSolver}>
            Open Solver <span aria-hidden="true">↗</span>
          </button>
        </section>
        <section className="panel dashboard-action">
          <span className="action-icon action-icon-replay" aria-hidden="true">↳</span>
          <h2>CATER demo</h2>
          <p>Follow a five-tile word from the top row to its final letter.</p>
          <button type="button" className="button secondary" onClick={onLoadDemo}>
            Load CATER demo <span aria-hidden="true">↗</span>
          </button>
        </section>
        <section className="panel dashboard-action">
          <span className="action-icon" aria-hidden="true">↔</span>
          <h2>One-Tile Challenge</h2>
          <p>Swap one letter and see which words it unlocks.</p>
          <button type="button" className="button secondary" onClick={onOpenChallenge}>
            Open Challenge <span aria-hidden="true">↗</span>
          </button>
        </section>
      </div>
    </div>
  );
}
