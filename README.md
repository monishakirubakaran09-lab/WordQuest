# WordQuest

WordQuest is a word-hunt game built with React and FastAPI. Solve letter grids, generate new puzzles, and challenge friends to beat your score on a shared leaderboard.

Open `output/Word Hunt.html` in a browser. The standalone file includes React, the styles, and the dictionary and runs offline.

- **Dashboard** shows the active board and shortcuts to Solver and Play. `App` holds both the board and the current workspace in React state.
- **Solve** finds unique words on the current board. Editing a tile clears the results and replay.
- **Word length** filters Solver results to all words, exactly 3 letters, exactly 4 letters, or 5 or more letters.
- **One-Tile Challenge** starts from the active Solver grid. **New challenge grid** generates a separate grid of the same size with at least five words. **Use Solver grid** restores the starting grid for the challenge. Compare runs the solver with the full dictionary and shows the new total, words gained, and words lost. Select a gained word to replay it.
- **Friends** lets you set a grid size, edit the letters, and copy a challenge link that opens the board in Play. The URL query carries the grid size and letters in row order. To share clickable links across devices, publish `dist/index.html` on a static host and create the link from that address. A localhost link opens on the same device. **Share a code instead** works between offline copies of WordQuest.
- **Generate** uses the selected **New board size** (3 × 3, 4 × 4, or 5 × 5) and accepts the first board that meets **Minimum words**. The defaults are 4 × 4 and 5 words. The active board changes once generation succeeds. After 200 misses, it keeps the current board.
- **Path Replay** begins when you select a result. Use **Previous** and **Next** to change the highlighted step.
- **Play** starts a round on the current board. Tap, drag, or keyboard-select neighboring tiles. The board connects the selected tiles in order. Submit dictionary words for one point per letter. Use Undo to remove the last tile or Clear to start another word. With an empty selection, **Hint** highlights the starting tile of an unfound word. **End Round** shows the score, word count, and missed words. Select a missed word to replay its path or choose **Play Again** for a clean round on the same board. Leaving Play also ends the round.

## Viva

Choose **Load CATER demo** on the Dashboard to open Solver with the board `CATE / POLR / MINS / BUDG` and the test list `CAT, CATER, TAT`. Follow **C → A → T → E** across the first row and go down to **R** in row 2, column 4. CATER scores 5, CAT scores 3, and TAT would need a second T tile. Play uses the full dictionary on every board.

`App` owns the board, minimum, results, selection, replay step, and feedback with `useState`. Child components receive these values as props and send actions back through callbacks. The plain JavaScript solver marks a tile on entry, checks whether the letters match a dictionary prefix, and unmarks it on return so another branch can use it. The generator runs that same solver on each candidate.

In `PlayRound.jsx`, `path` stores tile indexes in click order and `foundWords` stores accepted submissions. The current word comes from reading letters at those indexes. The score comes from adding the lengths of the accepted words. `canPickTile` uses the same neighbor list as the solver.

Play Mode runs the solver once when a round starts. The words the player has not submitted provide the hint and missed words. Path Replay reads the saved tile indexes for the selected word.

The optional nickname appears in the round summary. `PlayRound` stores it with `useState`, keeps it for **Play Again**, and clears it when the player leaves Play.

## Shared leaderboard

From the project folder, run:

```sh
npm run build
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn server:app --port 8001
```

Open [localhost:8001](http://localhost:8001/). After **End Round**, choose **View scores** or enter a nickname and choose **Submit score**. The backend groups scores by the exact grid and keeps the best score per nickname. `GET /api/leaderboard/{board}` reads the top ten. `POST /api/leaderboard/{board}` saves a score. Scores are supplied by the browser for casual play, and nicknames are shared labels.

The FastAPI server serves both the built page and the API from the same address. Deploy it to a Python host with persistent disk storage if friends should share scores. Set `LETTERTRAIL_DB` to the SQLite file path on that disk. Static and offline copies can still play the game.

## Build and test

```sh
npm ci
npm test
npm run build
```

The build writes a standalone page to `dist/index.html`. The bundled English dictionary in `src/words.txt` combines the original Webster's Second `web2` entries with lowercase entries from the British and American large word lists in the [English Speller Database 2026.02.25 release](https://github.com/en-wl/wordlist-diff/tree/rel-2026.02.25). It contains 277,095 unique ASCII words of 3–25 letters, stored in uppercase. See [the word list license](src/words-license.txt).
