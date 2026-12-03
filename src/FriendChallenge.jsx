import { useRef, useState } from 'react';
import { BoardGrid } from './BoardGrid.jsx';
import { BOARD_SIZES, decodeChallengeBoard, encodeChallengeBoard, getBoardSize, invalidTiles } from './puzzle.js';

export function FriendChallenge({ board, onPlay, invalidLink }) {
  const [draft, setDraft] = useState(board);
  const [code, setCode] = useState('');
  const [incomingCode, setIncomingCode] = useState('');
  const [showTileErrors, setShowTileErrors] = useState(false);
  const [joinError, setJoinError] = useState(false);
  const [copyMessage, setCopyMessage] = useState('');
  const codeField = useRef(null);
  const linkField = useRef(null);
  const size = getBoardSize(draft);
  const errors = showTileErrors ? invalidTiles(draft) : [];
  const address = new URL(window.location.href);
  const canCreateLink = address.protocol === 'https:' || address.protocol === 'http:';
  const isLocalLink = ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(address.hostname);
  address.search = '';
  address.hash = '';
  address.searchParams.set('challenge', code);

  function updateDraft(nextBoard) {
    setDraft(nextBoard);
    setCode('');
    setCopyMessage('');
  }

  function changeSize(event) {
    const nextSize = Number(event.target.value);
    updateDraft(Array(nextSize ** 2).fill(''));
    setShowTileErrors(false);
  }

  function editTile(index, value) {
    const letter = /^[a-z]$/i.test(value) ? value.toUpperCase() : value;
    updateDraft(draft.map((tile, position) => position === index ? letter : tile));
  }

  function createCode(event) {
    event.preventDefault();
    const nextCode = encodeChallengeBoard(draft);
    setShowTileErrors(!nextCode);
    setCode(nextCode);
    setCopyMessage('');
    if (!nextCode) document.getElementById(`tile-${invalidTiles(draft)[0]}`)?.focus();
  }

  async function copyShareValue(field, label) {
    try {
      await navigator.clipboard.writeText(field.value);
      setCopyMessage(`${label} copied.`);
    } catch {
      field.focus();
      field.select();
      setCopyMessage(`Copy the selected ${label.toLowerCase()}.`);
    }
  }

  function joinChallenge(event) {
    event.preventDefault();
    const challengeBoard = decodeChallengeBoard(incomingCode);
    setJoinError(!challengeBoard);
    if (challengeBoard) onPlay(challengeBoard);
  }

  return (
    <div className="workspace">
      <section className="panel" aria-labelledby="create-challenge-heading">
        <div className="panel-heading">
          <h2 id="create-challenge-heading">Create a board</h2>
          <p>Choose a grid size and edit the letters, then share your board.</p>
        </div>
        <form className="friend-form" onSubmit={createCode}>
          <label>
            Grid size
            <select className="friend-size" value={size} onChange={changeSize}>
              {BOARD_SIZES.map(option => <option key={option} value={option}>{option} × {option}</option>)}
            </select>
          </label>
          <BoardGrid board={draft} visiblePath={[]} invalid={errors} onCellChange={editTile} />
          <p id="board-status" className="status error friend-tile-status" role="status">
            {errors.length > 0 && 'Enter one letter from A to Z in each highlighted tile.'}
          </p>
          <button type="submit" className="button primary">Create challenge</button>
        </form>
        {code && (
          <div className="friend-form">
            {canCreateLink && (
              <>
                <label>
                  Challenge link
                  <input className="challenge-code" ref={linkField} value={address.href} readOnly onFocus={event => event.currentTarget.select()} />
                </label>
                {isLocalLink && <p className="friend-status">This link opens on this device. Share the code below with friends until WordQuest is hosted online.</p>}
                <div className="friend-actions">
                  <button type="button" className="button primary" onClick={() => copyShareValue(linkField.current, 'Link')}>Copy link</button>
                  <button type="button" className="button secondary" onClick={() => onPlay(draft)}>Try this board</button>
                </div>
              </>
            )}
            <details className="challenge-code-option" open={!canCreateLink || undefined}>
              <summary>Share a code instead</summary>
              <div className="friend-form">
                <label>
                  Your challenge code
                  <input className="challenge-code" ref={codeField} value={code} readOnly onFocus={event => event.currentTarget.select()} />
                </label>
                <div className="friend-actions">
                  <button type="button" className="button secondary" onClick={() => copyShareValue(codeField.current, 'Code')}>Copy code</button>
                  {!canCreateLink && <button type="button" className="button secondary" onClick={() => onPlay(draft)}>Try this board</button>}
                </div>
              </div>
            </details>
            <p className="friend-status" role="status">{copyMessage}</p>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="join-challenge-heading">
        <div className="panel-heading">
          <h2 id="join-challenge-heading">Play a friend’s board</h2>
          <p>Paste the code your friend sent you to start a new round.</p>
        </div>
        {invalidLink && <p className="status error" role="status">This challenge link is invalid. Ask your friend for the full link or paste their code below.</p>}
        <form className="friend-form" onSubmit={joinChallenge}>
          <label>
            Friend’s challenge code
            <input
              className="challenge-code" value={incomingCode} placeholder="LT-4-CATEPOLRMINSBUDG"
              autoComplete="off" spellCheck={false} aria-invalid={joinError || undefined}
              aria-describedby={joinError ? 'join-feedback' : undefined}
              onChange={event => { setIncomingCode(event.target.value); setJoinError(false); }}
            />
          </label>
          <button type="submit" className="button primary">Play challenge</button>
          <p id="join-feedback" className="friend-status error" role="status">
            {joinError && 'That code is invalid. Paste the full challenge code and try again.'}
          </p>
        </form>
      </section>
    </div>
  );
}
