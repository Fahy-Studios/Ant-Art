import { Blob, Level } from './types';

const COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];

interface Point {
  r: number;
  c: number;
}

export function generateLevel(difficulty: number, seed?: number): Level {
  // Simple pseudo-random generator if seed is provided
  let random = Math.random;
  if (seed !== undefined) {
    let s = seed;
    random = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  // Step 8: Difficulty Scaling
  let rows = 8;
  let cols = 6;
  let colorCount = 2;
  let forkChance = 0;
  let misleadingChance = 0.1;

  if (difficulty > 5) {
    colorCount = 3;
    forkChance = 0.1;
    misleadingChance = 0.2;
  }
  if (difficulty > 15) {
    colorCount = 4;
    forkChance = 0.2;
    misleadingChance = 0.3;
    rows = 10;
    cols = 8;
  }
  if (difficulty > 30) {
    colorCount = 5;
    forkChance = 0.3;
    misleadingChance = 0.4;
    rows = 12;
    cols = 10;
  }

  const availableColors = COLORS.slice(0, colorCount);

  // Step 1: Generate a solution path
  let path: Point[] = [];
  let success = false;
  let attempts = 0;

  while (!success && attempts < 100) {
    attempts++;
    path = [];
    let curr: Point = { r: rows - 1, c: Math.floor(random() * cols) };
    path.push(curr);
    const visited = new Set<string>([`${curr.r},${curr.c}`]);

    while (curr.r > 0) {
      const neighbors: Point[] = [];
      // Prefer moving up
      const moves = [
        { dr: -1, dc: 0, weight: 5 }, // Up
        { dr: 0, dc: 1, weight: 1 }, // Right
        { dr: 0, dc: -1, weight: 1 }, // Left
      ];

      for (const m of moves) {
        const nr = curr.r + m.dr;
        const nc = curr.c + m.dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited.has(`${nr},${nc}`)) {
          for (let i = 0; i < m.weight; i++) neighbors.push({ r: nr, c: nc });
        }
      }

      if (neighbors.length === 0) break; // Dead end, retry

      curr = neighbors[Math.floor(random() * neighbors.length)];
      path.push(curr);
      visited.add(`${curr.r},${curr.c}`);
    }

    if (curr.r === 0) success = true;
  }

  // Step 2 & 3: Split path into color segments and assign blobs
  const gridColors: string[][] = Array.from({ length: rows }, () => Array(cols).fill(''));
  const requiredBlobs: Blob[] = [];

  let i = 0;
  while (i < path.length) {
    const segmentColor = availableColors[Math.floor(random() * availableColors.length)];
    // Segment length between 2 and 5
    let segmentLen = Math.floor(random() * 4) + 2;
    if (i + segmentLen > path.length) segmentLen = path.length - i;

    for (let j = 0; j < segmentLen; j++) {
      const p = path[i + j];
      gridColors[p.r][p.c] = segmentColor;
    }

    // Assign blob(s) for this segment
    if (segmentLen > 5 && random() > 0.5) {
      // Split into two blobs
      const split = Math.floor(segmentLen / 2);
      requiredBlobs.push({ color: segmentColor, digit: split });
      requiredBlobs.push({ color: segmentColor, digit: segmentLen - split });
    } else {
      requiredBlobs.push({ color: segmentColor, digit: segmentLen });
    }

    i += segmentLen;
  }

  // Step 4 & 5: Fill remaining grid and create forks
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (gridColors[r][c] === '') {
        gridColors[r][c] = availableColors[Math.floor(random() * availableColors.length)];
      } else {
        // Step 5: Add forks at path points
        if (random() < forkChance) {
          const neighbors = [
            { dr: 1, dc: 0 }, { dr: -1, dc: 0 }, { dr: 0, dc: 1 }, { dr: 0, dc: -1 }
          ];
          for (const m of neighbors) {
            const nr = r + m.dr;
            const nc = c + m.dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && gridColors[nr][nc] === '') {
              if (random() < 0.5) gridColors[nr][nc] = gridColors[r][c];
            }
          }
        }
      }
    }
  }

  // Step 6: Generate blob queues
  const queueCount = 3;
  const queues: Blob[][] = Array.from({ length: queueCount }, () => []);
  
  // Shuffle required blobs
  const shuffledBlobs = [...requiredBlobs].sort(() => random() - 0.5);
  shuffledBlobs.forEach((blob, index) => {
    queues[index % queueCount].push(blob);
  });

  // Add some extra blobs for difficulty
  if (difficulty > 10) {
    for (let k = 0; k < 2; k++) {
      const extraBlob = {
        color: availableColors[Math.floor(random() * availableColors.length)],
        digit: Math.floor(random() * 3) + 2
      };
      queues[Math.floor(random() * queueCount)].push(extraBlob);
    }
  }

  return {
    id: difficulty,
    rows,
    cols,
    queues,
    gridColors
  };
}
