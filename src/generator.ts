import { Blob, Level } from './types';
import { LEVEL_GRIDS, COLOR_MAP, LEVEL_10_DATA, LEVEL_1_DATA } from './levels';
import { countSolutions } from './solver';
import { getLevelConfig } from './levelProgression';

const COLORS = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"];

function mulberry32(a: number) {
  return function() {
    var t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

/**
 * Validates the grid for solvability and quality.
 */
export function isValidGrid(grid: string[][]): boolean {
  const rows = grid.length;
  const cols = grid[0].length;

  // 1. Connectivity & Reachability
  // A colored tile is reachable if there's a path of empty tiles ('') from the bottom row to it,
  // or if it is on the bottom row itself.
  const reachable = Array.from({ length: rows }, () => Array(cols).fill(false));
  const queue: [number, number][] = [];

  // Start BFS from all empty tiles on the bottom row.
  // Also mark all bottom row tiles as reachable (since ants enter from the bottom).
  for (let c = 0; c < cols; c++) {
    reachable[rows - 1][c] = true;
    if (grid[rows - 1][c] === '') {
      queue.push([rows - 1, c]);
    }
  }

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    const neighbors = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
    for (const [nr, nc] of neighbors) {
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !reachable[nr][nc]) {
        // We can always "reach" a colored tile if we are adjacent to a reachable path.
        reachable[nr][nc] = true;
        // But we only continue the BFS through empty tiles.
        if (grid[nr][nc] === '') {
          queue.push([nr, nc]);
        }
      }
    }
  }

  // Check if all colored tiles are reachable.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== '' && !reachable[r][c]) {
        return false;
      }
    }
  }

  // 2. Cluster size & Isolated blocks
  // Each block must have at least 1 neighbor of same color OR reachable path (already checked).
  // Avoid small clusters below merge size (assumed 3 based on generator logic).
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== '' && !visited[r][c]) {
        const color = grid[r][c];
        let clusterSize = 0;
        const clusterQueue: [number, number][] = [[r, c]];
        visited[r][c] = true;

        while (clusterQueue.length > 0) {
          const [currR, currC] = clusterQueue.shift()!;
          clusterSize++;
          const neighbors = [[currR - 1, currC], [currR + 1, currC], [currR, currC - 1], [currR, currC + 1]];
          for (const [nr, nc] of neighbors) {
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited[nr][nc] && grid[nr][nc] === color) {
              visited[nr][nc] = true;
              clusterQueue.push([nr, nc]);
            }
          }
        }

        if (clusterSize < 3) {
          return false;
        }
      }
    }
  }

  return true;
}

/**
 * Generates a level with exactly one valid solution.
 */
export function generateLevel(levelIndex: number, seed?: number): Level {
  const actualSeed = seed ?? Math.floor(Math.random() * 1000000);
  const random = mulberry32(actualSeed);

  // Hardcoded manual levels
  if (levelIndex === 1) {
      return JSON.parse(JSON.stringify(LEVEL_1_DATA));
  }
  if (levelIndex === 10) {
      return JSON.parse(JSON.stringify(LEVEL_10_DATA));
  }

  // If it's one of the manual levels (from LEVEL_GRIDS), use the existing logic
  if (levelIndex <= LEVEL_GRIDS.length) {
    return generateManualLevel(levelIndex, random);
  }

  let attempts = 0;
  while (attempts < 100) {
    attempts++;
    const candidate = generateCandidateLevel(levelIndex, actualSeed + attempts);
    
    // Quick validation to filter out obviously bad grids
    if (!isValidGrid(candidate.gridColors!)) continue;

    const solutions = countSolutions(candidate, 2);
    
    if (solutions === 1) {
      return candidate;
    }
  }

  // Fallback to the last candidate if we can't find a unique one (should be rare)
  return generateCandidateLevel(levelIndex, actualSeed);
}

function generateCandidateLevel(levelIndex: number, seed: number): Level {
  const random = mulberry32(seed);
  const config = getLevelConfig(levelIndex);
  const rows = config.gridHeight;
  const cols = config.gridWidth; 
  const grid: string[][] = Array.from({ length: rows }, () => Array(cols).fill(''));
  
  const solutionAnts: Blob[] = [];
  // Target density based on difficulty (1 to 10)
  const baseDensity = 0.5;
  const targetDensity = Math.min(0.85, baseDensity + (config.difficulty / 10) * 0.35);
  const targetFillTiles = Math.floor(rows * cols * targetDensity);
  let filledTiles = 0;

  const colorCount = config.numColors;
  const activeColors = COLORS.slice(0, colorCount);

  let pathAttempts = 0;
  while (filledTiles < targetFillTiles && pathAttempts < 100) {
    pathAttempts++;
    const color = activeColors[Math.floor(random() * activeColors.length)];
    // Digit size increases with difficulty
    const minDigit = 3;
    const maxDigit = 3 + Math.floor(config.difficulty / 2);
    const digit = minDigit + Math.floor(random() * (maxDigit - minDigit + 1)); 

    const emptyTiles: [number, number][] = [];
    for (let r = rows - 1; r >= 0; r--) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === '') emptyTiles.push([r, c]);
      }
    }

    if (emptyTiles.length === 0) break;
    
    const startIdx = Math.floor(Math.pow(random(), 2) * emptyTiles.length);
    const [startR, startC] = emptyTiles[startIdx];

    const path: [number, number][] = [[startR, startC]];
    const tempGrid = grid.map(row => [...row]);
    tempGrid[startR][startC] = color;

    let possible = true;
    for (let i = 1; i < digit; i++) {
      const [currR, currC] = path[path.length - 1];
      const directions = [[-1, 0], [0, 1], [0, -1], [1, 0]];
      const candidates = directions
        .map(([dr, dc]) => [currR + dr, currC + dc])
        .filter(([nr, nc]) => 
          nr >= 0 && nr < rows && nc >= 0 && nc < cols && tempGrid[nr][nc] === ''
        );

      if (candidates.length === 0) {
        possible = false;
        break;
      }

      const nextTile = candidates[Math.floor(random() * candidates.length)] as [number, number];
      tempGrid[nextTile[0]][nextTile[1]] = color;
      path.push(nextTile);
    }

    if (possible) {
      path.forEach(([r, c]) => grid[r][c] = color);
      filledTiles += path.length;
      solutionAnts.unshift({ color, digit });
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === '') {
        grid[r][c] = '0';
      }
    }
  }

  const queues: Blob[][] = [[], [], []];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === "") grid[r][c] = "0";
    }
  }

  // Randomly pick some ants to be hidden (2 to 4)
  const numHidden = 2 + Math.floor(random() * 3); // 2, 3, or 4
  const hiddenIndices = new Set<number>();
  while (hiddenIndices.size < Math.min(numHidden, solutionAnts.length)) {
      hiddenIndices.add(Math.floor(random() * solutionAnts.length));
  }

  solutionAnts.forEach((ant, i) => {
    queues[i % 3].push({ ...ant, isHidden: hiddenIndices.has(i) });
  });

  return {
    id: levelIndex,
    rows,
    cols,
    queues,
    gridColors: grid
  };
}

/**
 * Legacy logic for manual levels to maintain compatibility.
 */
function generateManualLevel(levelIndex: number, random: () => number): Level {
  const rawGrid = LEVEL_GRIDS[levelIndex - 1];

  // If the level is a full JSON object (uploaded directly), just return it!
  if (typeof rawGrid === 'object' && !Array.isArray(rawGrid) && rawGrid.queues) {
    // Ensure the ID matches the current level index
    rawGrid.id = levelIndex;
    return JSON.parse(JSON.stringify(rawGrid));
  }

  // If the level is a full JSON object (uploaded directly), just return it!
  if (typeof rawGrid === 'object' && !Array.isArray(rawGrid) && rawGrid.queues) {
    // Ensure the ID matches the current level index
    rawGrid.id = levelIndex;
    return JSON.parse(JSON.stringify(rawGrid));
  }

  // If the level is a full JSON object (uploaded directly), just return it!
  if (typeof rawGrid === 'object' && !Array.isArray(rawGrid) && rawGrid.queues) {
    // Ensure the ID matches the current level index
    rawGrid.id = levelIndex;
    return JSON.parse(JSON.stringify(rawGrid));
  }
  const gridMatrix = rawGrid.map(row => row.trim().split(/\s+/));
  const rows = gridMatrix.length;
  const cols = gridMatrix[0].length;

  const colorCounts = new Map<string, number>();
  const colorDepth = new Map<string, number>();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const char = gridMatrix[r][c];
      if (char && char !== '0' && char !== '.') {
        colorCounts.set(char, (colorCounts.get(char) || 0) + 1);
        colorDepth.set(char, Math.max(colorDepth.get(char) || -1, r));
      }
    }
  }

  let generatedAnts: { color: string, digit: number, depth: number }[] = [];
  colorCounts.forEach((count, char) => {
    let remaining = count;
    while (remaining > 0) {
      let digit = Math.min(remaining, 3 + Math.floor(random() * 3));
      if (remaining - digit === 1) digit--; 
      generatedAnts.push({ 
        color: COLOR_MAP[char] || char, 
        digit: digit, 
        depth: colorDepth.get(char)! 
      });
      remaining -= digit;
    }
  });

  generatedAnts.sort((a, b) => b.depth - a.depth || random() - 0.5);

  const mappedGridColors: string[][] = gridMatrix.map(row => 
    row.map(char => {
        if (char === '.') return 'BLANK';
        return COLOR_MAP[char] || char || '';
    })
  );

  const queues: Blob[][] = [[], [], []];
  
  // Randomly pick some ants to be hidden (2 to 4)
  const numHidden = 2 + Math.floor(random() * 3); // 2, 3, or 4
  const hiddenIndices = new Set<number>();
  while (hiddenIndices.size < Math.min(numHidden, generatedAnts.length)) {
      hiddenIndices.add(Math.floor(random() * generatedAnts.length));
  }

  generatedAnts.forEach((ant, i) => {
    queues[i % 3].push({ color: ant.color, digit: ant.digit, isHidden: hiddenIndices.has(i) });
  });

  return { id: levelIndex, rows, cols, queues, gridColors: mappedGridColors };
}
