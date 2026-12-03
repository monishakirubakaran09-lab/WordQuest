export function PathReplay({ selected, step, onStepChange }) {
  function move(delta) {
    onStepChange(current => Math.max(1, Math.min(selected.path.length, current + delta)));
  }

  return (
    <section className="replay" aria-labelledby="replay-heading">
      <div className="replay-heading">
        <h2 id="replay-heading" tabIndex={-1}>Path Replay</h2>
        {selected && <span className="step-count">Step {step} of {selected.path.length}</span>}
      </div>
      <p className="replay-sequence" aria-live="polite" aria-atomic="true">
        {selected ? (
          <>
            <span className="sr-only">{selected.word}, step {step} of {selected.path.length}. </span>
            {Array.from(selected.word.slice(0, step)).join(' → ')}
          </>
        ) : 'Select a result to step through its tiles.'}
      </p>
      <div className="replay-actions">
        <button type="button" className="button compact" onClick={() => move(-1)} disabled={!selected || step <= 1}>
          Previous
        </button>
        <button type="button" className="button compact" onClick={() => move(1)} disabled={!selected || step >= selected.path.length}>
          Next
        </button>
      </div>
    </section>
  );
}
