export const BOARD_SIZE = 4;
export const BOARD_SIZES = [3, BOARD_SIZE, 5];
export const DEFAULT_MINIMUM = 5;
export const MAX_ATTEMPTS = 200;

export const DEMO_BOARD = [...'CATEPOLRMINSBUDG'];
export const DEMO_WORDS = ['CAT', 'CATER', 'TAT'];

const LETTER = /^[A-Z]$/;
const VOWELS = 'AEIOU';
const CONSONANTS = 'BCDFGHJKLMNPQRSTVWXYZ';

function buildNeighbors(size) {
  const tileCount = size ** 2;
  return Array.from({ length: tileCount }, (_, tile) => {
    const row = Math.floor(tile / size);
    const column = tile % size;
    const adjacent = [];

    for (let index = 0; index < tileCount; index += 1) {
      const rowDistance = Math.abs(Math.floor(index / size) - row);
      const columnDistance = Math.abs(index % size - column);
      if (index !== tile && rowDistance <= 1 && columnDistance <= 1) {
        adjacent.push(index);
      }
    }

    return adjacent;
  });
}

const neighborsBySize = new Map(BOARD_SIZES.map(size => [size, buildNeighbors(size)]));

export function getBoardSize(board) {
  return Math.sqrt(board.length);
}

export function canPickTile(path, tile, size = BOARD_SIZE) {
  const neighbors = neighborsBySize.get(size);
  if (!Number.isInteger(tile) || !neighbors?.[tile]) return false;
  if (path.includes(tile)) return false;
  return path.length === 0 || Boolean(neighbors[path.at(-1)]?.includes(tile));
}

export function createDictionary(entries) {
  const words = new Set();
  const prefixes = new Set();

  for (const entry of entries) {
    const word = entry.trim().toUpperCase();
    if (!/^[A-Z]{3,25}$/.test(word) || words.has(word)) continue;

    words.add(word);
    for (let length = 1; length <= word.length; length += 1) {
      prefixes.add(word.slice(0, length));
    }
  }

  return { words, prefixes };
}

export function invalidTiles(board) {
  return board.reduce((invalid, value, index) => {
    if (typeof value !== 'string' || !LETTER.test(value)) invalid.push(index);
    return invalid;
  }, []);
}

export function encodeChallengeBoard(board) {
  const size = getBoardSize(board);
  if (!BOARD_SIZES.includes(size) || invalidTiles(board).length) return '';
  return `LT-${size}-${board.join('')}`;
}

export function decodeChallengeBoard(code) {
  const match = /^LT-([345])-([a-z]{9,25})$/i.exec(code.trim());
  if (!match) return null;
  const [, size, letters] = match;
  return letters.length === Number(size) ** 2 ? [...letters.toUpperCase()] : null;
}

export function parseMinimum(input, dictionarySize) {
  const value = String(input).trim();
  const number = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(number) &&
    number >= 1 && number <= dictionarySize ? number : null;
}

export function solveBoard(board, dictionary) {
  const neighbors = neighborsBySize.get(getBoardSize(board));
  if (!neighbors || invalidTiles(board).length) {
    throw new RangeError('The board needs 9, 16, or 25 letters from A to Z.');
  }

  const visited = Array(board.length).fill(false);
  const path = [];
  const found = new Map();

  function visit(tile, prefix) {
    if (visited[tile]) return;

    visited[tile] = true;
    path.push(tile);
    const word = prefix + board[tile];

    if (dictionary.prefixes.has(word)) {
      if (dictionary.words.has(word) && !found.has(word)) {
        found.set(word, { word, score: word.length, path: [...path] });
      }
      for (const nextTile of neighbors[tile]) visit(nextTile, word);
    }

    path.pop();
    visited[tile] = false;
  }

  for (let tile = 0; tile < board.length; tile += 1) visit(tile, '');

  return [...found.values()].sort((first, second) => {
    return second.score - first.score || first.word.localeCompare(second.word, 'en');
  });
}

export function compareBoardWords(before, after) {
  const previousWords = new Set(before.map(result => result.word));
  const nextWords = new Set(after.map(result => result.word));
  return {
    gained: after.filter(result => !previousWords.has(result.word)),
    lost: before.filter(result => !nextWords.has(result.word)),
  };
}

export function randomBoard(size = BOARD_SIZE) {
  if (!BOARD_SIZES.includes(size)) throw new RangeError('Choose a board size of 3, 4, or 5.');

  const tileCount = size ** 2;
  const vowelCount = Math.round(tileCount * 3 / 8);
  const board = Array.from({ length: tileCount }, (_, index) => {
    const letters = index < vowelCount ? VOWELS : CONSONANTS;
    return letters[Math.floor(Math.random() * letters.length)];
  });

  for (let index = board.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [board[index], board[other]] = [board[other], board[index]];
  }

  return board;
}

export async function generateBoard(minimum, dictionary, nextBoard = randomBoard) {
  if (parseMinimum(minimum, dictionary.words.size) === null) {
    throw new RangeError('The minimum must be a whole number within the dictionary size.');
  }

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const board = nextBoard();
    const results = solveBoard(board, dictionary);
    if (results.length >= minimum) return { board, results, attempt };

    if (attempt % 10 === 0 && attempt < MAX_ATTEMPTS) {
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }

  return null;
}
