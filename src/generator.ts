import { Blob, Level } from './types';

const COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];

interface Point {
  r: number;
  c: number;
}

// A simple deterministic PRNG
function mulberry32(a: number) {
  return function() {
    var t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

export function generateLevel(difficulty: number, seed?: number, isClearMode?: boolean): Level {
  let random = Math.random;
  if (seed !== undefined) {
    random = mulberry32(seed);
  }

  let rows = Math.min(6 + Math.floor(difficulty / 5), 12);
  let cols = 5; // Fixed to 5 columns so we have 5 entry slots perfectly mapping
  let colorCount = 5; // Always start with 5 colors
  let starCount = Math.min(1 + Math.floor(difficulty / 8), 4);

  const availableColors = COLORS.slice(0, colorCount);
  const gridColors: string[][] = Array.from({ length: rows }, () => Array(cols).fill(''));
  const stars: { row: number; col: number }[] = [];
  const requiredBlobs: Blob[] = [];

  // Generate completely random grid
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      gridColors[r][c] = availableColors[Math.floor(random() * availableColors.length)];
    }
  }

  // Pick a random column for the Queen to be waiting at
  const queenCol = Math.floor(random() * cols);

  // Place stars randomly
  let starsPlaced = 0;
  if (!isClearMode) {
      while (starsPlaced < starCount) {
        const r = Math.floor(random() * (rows - 2)) + 1; // Avoid top and bottom row if possible
        const c = Math.floor(random() * cols);
        // Ensure no duplicate stars
        if (!stars.find(s => s.row === r && s.col === c)) {
          stars.push({ row: r, col: c });
          starsPlaced++;
        }
      }
  }

  // Generate blobs
  const multiplier = isClearMode ? 1.5 : 2.5;
  const numBlobs = Math.floor((rows * cols) / multiplier); // Provide enough blobs
  for (let i = 0; i < numBlobs; i++) {
     requiredBlobs.push({
        color: availableColors[Math.floor(random() * availableColors.length)],
        digit: Math.floor(random() * 4) + 3 // Blobs range from 3 to 6 moves
     });
  }

  // Distribute blobs into 3 queues
  const queueCount = 3;
  const queues: Blob[][] = Array.from({ length: queueCount }, () => []);
  requiredBlobs.forEach((blob, index) => {
    queues[index % queueCount].push(blob);
  });

  return {
    id: difficulty,
    rows,
    cols,
    queues,
    gridColors,
    stars,
    queenCol
  };
}
