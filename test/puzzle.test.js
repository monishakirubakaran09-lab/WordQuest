import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  DEMO_BOARD, DEMO_WORDS, MAX_ATTEMPTS, canPickTile, compareBoardWords, createDictionary,
  decodeChallengeBoard, encodeChallengeBoard, generateBoard, invalidTiles, parseMinimum, randomBoard, solveBoard,
} from '../src/puzzle.js';

test('the demo returns CATER and CAT, and rejects TAT with one T tile', () => {
  assert.deepEqual(solveBoard(DEMO_BOARD, createDictionary(DEMO_WORDS)), [
    { word: 'CATER', score: 5, path: [0, 1, 2, 3, 7] },
    { word: 'CAT', score: 3, path: [0, 1, 2] },
  ]);
});

test('friend challenge codes preserve grid size and letter order', () => {
  for (const board of [[...'CATBBUDOG'], DEMO_BOARD, [...'ABCDEFGHIJKLMNOPQRSTUVWXY']]) {
    const code = encodeChallengeBoard(board);
    assert.deepEqual(decodeChallengeBoard(` ${code.toLowerCase()} `), board);
  }
  assert.equal(encodeChallengeBoard([...DEMO_BOARD.slice(1), '']), '');
  assert.equal(decodeChallengeBoard('LT-5-CATEPOLRMINSBUDG'), null);
  assert.equal(decodeChallengeBoard('LT-3-CAT!BUDOG'), null);
  assert.equal(decodeChallengeBoard('LT-2-CATS'), null);
});

test('the bundled dictionary accepts BUDS on the demo board', () => {
  const entries = readFileSync(new URL('../src/words.txt', import.meta.url), 'utf8').split('\n');
  const dictionary = createDictionary(entries);
  const results = solveBoard(DEMO_BOARD, dictionary);

  assert.deepEqual(results.find(result => result.word === 'BUDS'), {
    word: 'BUDS', score: 4, path: [12, 13, 14, 11],
  });
  assert.ok(!results.some(result => result.word === 'TAT'));
});

test('one-tile comparison reports gained and lost words and keeps the gained path', () => {
  const dictionary = createDictionary(['CAT', 'CATER', 'CATS']);
  const baseline = solveBoard(DEMO_BOARD, dictionary);
  const edited = [...DEMO_BOARD];
  edited[3] = 'S';
  assert.deepEqual(compareBoardWords(baseline, solveBoard(edited, dictionary)), {
    gained: [{ word: 'CATS', score: 4, path: [0, 1, 2, 3] }],
    lost: [{ word: 'CATER', score: 5, path: [0, 1, 2, 3, 7] }],
  });
});

test('diagonals are valid, row edges do not wrap, and paths are deduplicated', () => {
  const diagonal = [...'CXXXXAXXXXTXRXXX'];
  assert.deepEqual(solveBoard(diagonal, createDictionary(['CAT'])), [
    { word: 'CAT', score: 3, path: [0, 5, 10] },
  ]);
  assert.deepEqual(solveBoard([...'XXXC ATXX XXXX XXXX'.replaceAll(' ', '')], createDictionary(['CAT'])), []);
  assert.deepEqual(
    solveBoard([...'TATX ATAX XXXX XXXX'.replaceAll(' ', '')], createDictionary(['TAT', 'ATA']))
      .map(result => result.word),
    ['ATA', 'TAT'],
  );
});

test('play permits adjacent fresh tiles and rejects reused tiles and row wrapping', () => {
  assert.equal(canPickTile([], 0), true);
  assert.equal(canPickTile([0], 5), true);
  assert.equal(canPickTile([0, 5], 1), true);
  assert.equal(canPickTile([0, 5], 0), false);
  assert.equal(canPickTile([0], 2), false);
  assert.equal(canPickTile([3], 4), false);
  assert.equal(canPickTile([], 16), false);
});

test('solver and Play use the correct neighboring tiles on 3×3 and 5×5 boards', () => {
  assert.deepEqual(solveBoard([...'CXXXAXXXT'], createDictionary(['CAT'])), [
    { word: 'CAT', score: 3, path: [0, 4, 8] },
  ]);
  assert.equal(canPickTile([0, 4], 8, 3), true);
  assert.equal(canPickTile([2], 3, 3), false);
  assert.equal(canPickTile([4], 5, 5), false);
  assert.equal(canPickTile([18], 24, 5), true);

  const word = 'ABCDEFGHIJKLMNOPQRSTUVWXY';
  const board = [...'ABCDEJIHGFKLMNOTSRQPUVWXY'];
  assert.deepEqual(solveBoard(board, createDictionary([word])), [
    { word, score: 25, path: [0, 1, 2, 3, 4, 9, 8, 7, 6, 5, 10, 11, 12, 13, 14, 19, 18, 17, 16, 15, 20, 21, 22, 23, 24] },
  ]);
});

test('random boards use the chosen size and contain only letters', () => {
  for (const size of [3, 4, 5]) {
    const board = randomBoard(size);
    assert.equal(board.length, size ** 2);
    assert.deepEqual(invalidTiles(board), []);
  }
  assert.throws(() => randomBoard(6), RangeError);
});

test('generation rejects three unique words and accepts exactly five', async () => {
  const dictionary = createDictionary(['CAT', 'CATER', 'ATE', 'DOG', 'DIG']);
  const secondBoard = [...'CATEXXXRDOGOXIGX'];
  assert.equal(solveBoard(DEMO_BOARD, dictionary).length, 3);
  assert.equal(solveBoard(secondBoard, dictionary).length, 5);
  const candidates = [DEMO_BOARD, secondBoard];
  const generated = await generateBoard(5, dictionary, () => candidates.shift());
  assert.equal(generated.attempt, 2);
  assert.equal(generated.board, secondBoard);
  assert.equal(generated.results.length, 5);
});

test('generation stops after 200 failed candidates', async () => {
  const dictionary = createDictionary(['CAT', 'CATER', 'ATE', 'DOG', 'DIG']);
  let attempts = 0;
  const generated = await generateBoard(5, dictionary, () => {
    attempts += 1;
    return DEMO_BOARD;
  });
  assert.equal(generated, null);
  assert.equal(attempts, MAX_ATTEMPTS);
  assert.equal(attempts, 200);
});

test('blank and invalid tiles and invalid generation minimums are rejected', () => {
  const invalid = [...DEMO_BOARD];
  invalid[0] = '';
  invalid[7] = '7';
  assert.deepEqual(invalidTiles(invalid), [0, 7]);
  assert.throws(() => solveBoard(invalid, createDictionary(DEMO_WORDS)), RangeError);
  for (const input of ['', '0', '-2', '1.5', '1e2', '6']) {
    assert.equal(parseMinimum(input, 5), null);
  }
  assert.equal(parseMinimum(' 5 ', 5), 5);
});
