import { useRef } from 'react';
import { getBoardSize } from './puzzle.js';

function linkStyle(from, to, size) {
  const row = Math.floor(to / size) - Math.floor(from / size);
  const column = (to % size) - (from % size);
  return {
    '--link-angle': `${Math.atan2(row, column)}rad`,
    '--link-length': row && column ? Math.SQRT2 : 1,
  };
}

export function BoardGrid({
  board, visiblePath, invalid = [], busy, onCellChange, onPickTile,
  hintTile, connectPath, traceTiles = false, markedTile,
}) {
  const gesture = useRef(null);
  const picking = Boolean(onPickTile);
  const classes = ['board-grid'];
  if (traceTiles) classes.push('board-picking');
  if (connectPath) classes.push('connected-board');
  const size = getBoardSize(board);
  const dimensions = `${size} by ${size}`;
  const label = onCellChange ? `Editable ${dimensions} board` : `${dimensions} letter board`;

  function startGesture(event) {
    const tile = event.target.closest('button[data-tile]');
    if (!tile || !event.isPrimary || event.button !== 0) return;

    const index = Number(tile.dataset.tile);
    gesture.current = { pointerId: event.pointerId, lastTile: index };
    event.currentTarget.setPointerCapture(event.pointerId);
    onPickTile(index);
  }

  function traceGesture(event) {
    const active = gesture.current;
    if (active?.pointerId !== event.pointerId) return;

    // Capture keeps the gesture on the board, so look up the tile under the pointer.
    const grid = event.currentTarget;
    const target = grid.ownerDocument.elementFromPoint(event.clientX, event.clientY);
    const tile = target?.closest('button[data-tile]');
    if (!tile || !grid.contains(tile)) return;

    const index = Number(tile.dataset.tile);
    if (index === active.lastTile) return;
    active.lastTile = index;
    onPickTile(index, true);
  }

  function stopGesture(event) {
    if (gesture.current?.pointerId === event.pointerId) gesture.current = null;
  }

  return (
    <div
      className={classes.join(' ')} role="group" aria-label={label}
      data-size={size} style={{ '--columns': size }}
      onPointerDown={traceTiles ? startGesture : undefined}
      onPointerMove={traceTiles ? traceGesture : undefined}
      onPointerUp={traceTiles ? stopGesture : undefined}
      onPointerCancel={traceTiles ? stopGesture : undefined}
      onLostPointerCapture={traceTiles ? stopGesture : undefined}
    >
      {board.map((letter, index) => {
        const step = visiblePath.indexOf(index) + 1;
        const current = step > 0 && step === visiblePath.length;
        const hasError = invalid.includes(index);
        const row = Math.floor(index / size) + 1;
        const column = index % size + 1;
        const position = `Row ${row}, column ${column}`;
        const hinted = index === hintTile;
        const marked = index === markedTile;
        const tileClass = current ? 'tile-current' : step ? 'tile-visited' : undefined;
        const nextTile = connectPath && step ? visiblePath[step] : undefined;

        return (
          <div className="tile" key={index}>
            {nextTile !== undefined && <span className="tile-link" style={linkStyle(index, nextTile, size)} aria-hidden="true" />}
            {picking ? (
              <button
                type="button" className={hinted ? 'tile-hint' : tileClass || (marked ? 'tile-swap' : undefined)}
                data-tile={index}
                aria-label={`${letter}, ${position}${step ? `, step ${step}` : ''}${hinted ? ', hint' : ''}${marked ? ', swap tile' : ''}`}
                aria-pressed={traceTiles ? step > 0 : marked}
                onClick={event => { if (!traceTiles || event.detail === 0) onPickTile(index); }}
              >
                {letter}
              </button>
            ) : (
              <input
                id={`tile-${index}`}
                className={tileClass}
                aria-label={`${position}${step ? `, replay step ${step}` : ''}`}
                aria-invalid={hasError || undefined}
                aria-describedby={hasError ? 'board-status' : undefined}
                value={letter} maxLength={1} autoComplete="off" spellCheck={false}
                autoCapitalize="characters" disabled={busy} readOnly={!onCellChange}
                tabIndex={onCellChange ? undefined : -1}
                onFocus={onCellChange && (event => event.currentTarget.select())}
                onChange={onCellChange && (event => onCellChange(index, event.target.value))}
              />
            )}
            {step > 0 && <span className="tile-number" aria-hidden="true">{step}</span>}
            {hinted && <span className="tile-number hint-mark" aria-hidden="true">?</span>}
            {marked && !step && <span className="tile-number" aria-hidden="true">↔</span>}
          </div>
        );
      })}
    </div>
  );
}
