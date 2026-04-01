import { Blob, Level, TileState } from './types';

interface SolverTile {
  color: string;
  state: TileState;
}

interface SolverState {
  grid: SolverTile[][];
  queues: Blob[][];
  waitingSlots: (Blob | null)[];
  moves: string[];
}

export interface SolverResult {
  status: 'solved' | 'unsolvable';
  moves?: string[];
}

/**
 * A simplified version of the game logic for the solver.
 */
export class PuzzleSolver {
  private rows: number;
  private cols: number;
  private maxWaitingSlots: number = 5;

  constructor(level: Level) {
    this.rows = level.rows;
    this.cols = level.cols;
  }

  solve(initialLevel: Level): SolverResult {
    const initialState: SolverState = {
      grid: initialLevel.gridColors!.map(row => 
        row.map(color => ({ color, state: color === '' ? 'path' : (color === '0' ? 'neutral' : 'colored') as TileState }))
      ),
      queues: initialLevel.queues.map(q => [...q]),
      waitingSlots: Array(this.maxWaitingSlots).fill(null),
      moves: []
    };

    // BFS for finding a solution
    const queue: SolverState[] = [initialState];
    const visited = new Set<string>();

    while (queue.length > 0) {
      const state = queue.shift()!;
      
      const stateKey = this.getStateKey(state);
      if (visited.has(stateKey)) continue;
      visited.add(stateKey);

      if (this.isWin(state)) {
        return { status: 'solved', moves: state.moves };
      }

      // Possible moves: 
      // 1. Pick from any queue
      for (let i = 0; i < state.queues.length; i++) {
        if (state.queues[i].length > 0) {
          const nextState = this.simulateMove(state, { type: 'queue', index: i });
          if (nextState && !this.isLoss(nextState)) {
            queue.push(nextState);
          }
        }
      }

      // 2. Pick from any waiting slot
      for (let i = 0; i < state.waitingSlots.length; i++) {
        if (state.waitingSlots[i]) {
          const nextState = this.simulateMove(state, { type: 'waiting', index: i });
          if (nextState) {
            queue.push(nextState);
          }
        }
      }
    }

    return { status: 'unsolvable' };
  }

  /**
   * Counts the number of distinct solutions for a given level.
   * Stops searching if the limit is reached.
   */
  countSolutions(level: Level, limit: number = 2): number {
    const initialState: SolverState = {
      grid: level.gridColors!.map(row => 
        row.map(color => ({ color, state: color === '' ? 'path' : (color === '0' ? 'neutral' : 'colored') as TileState }))
      ),
      queues: level.queues.map(q => [...q]),
      waitingSlots: Array(this.maxWaitingSlots).fill(null),
      moves: []
    };

    const memo = new Map<string, number>();

    const solveRecursive = (state: SolverState): number => {
      if (this.isWin(state)) return 1;

      const stateKey = this.getStateKey(state);
      if (memo.has(stateKey)) return memo.get(stateKey)!;

      let total = 0;

      // Try all possible next moves
      const moves: { type: 'queue' | 'waiting', index: number }[] = [];
      
      // 1. Pick from any queue
      for (let i = 0; i < state.queues.length; i++) {
        if (state.queues[i].length > 0) {
          moves.push({ type: 'queue', index: i });
        }
      }

      // 2. Pick from any waiting slot
      for (let i = 0; i < state.waitingSlots.length; i++) {
        if (state.waitingSlots[i]) {
          moves.push({ type: 'waiting', index: i });
        }
      }

      for (const move of moves) {
        const nextState = this.simulateMove(state, move);
        if (nextState && !this.isLoss(nextState)) {
          total += solveRecursive(nextState);
          if (total >= limit) break;
        }
      }

      memo.set(stateKey, total);
      return total;
    };

    return solveRecursive(initialState);
  }

  private getStateKey(state: SolverState): string {
    const gridKey = state.grid.map(row => row.map(t => t.state === 'colored' ? t.color[0] : '.').join('')).join('|');
    const queueKey = state.queues.map(q => q.map(b => b.color[0] + b.digit).join(',')).join('|');
    const waitingKey = state.waitingSlots.map(s => s ? s.color[0] + s.digit : '.').sort().join('');
    return `${gridKey}#${queueKey}#${waitingKey}`;
  }

  private isWin(state: SolverState): boolean {
    return state.grid.every(row => row.every(tile => tile.state === 'path' || tile.state === 'neutral'));
  }

  private isLoss(state: SolverState): boolean {
    // If waiting slots are full and no matching color reachable for any next move
    const waitingFull = state.waitingSlots.every(s => s !== null);
    if (!waitingFull) return false;

    // Check if any queue ant or waiting ant can find a target
    for (let i = 0; i < state.queues.length; i++) {
      if (state.queues[i].length > 0) {
        if (this.findNearestTarget(state.grid, state.queues[i][0].color)) return false;
      }
    }
    for (const blob of state.waitingSlots) {
      if (blob && this.findNearestTarget(state.grid, blob.color)) return false;
    }

    return true;
  }

  private simulateMove(state: SolverState, move: { type: 'queue' | 'waiting', index: number }): SolverState | null {
    // Deep clone state
    const nextState: SolverState = {
      grid: state.grid.map(row => row.map(t => ({ ...t }))),
      queues: state.queues.map(q => [...q]),
      waitingSlots: [...state.waitingSlots],
      moves: [...state.moves, `${move.type === 'queue' ? 'Q' : 'W'}${move.index}`]
    };

    let blob: Blob;
    if (move.type === 'queue') {
      blob = nextState.queues[move.index].shift()!;
    } else {
      blob = nextState.waitingSlots[move.index]!;
      // For waiting slot selection, game only allows it if there's a target
      const initialTarget = this.findNearestTarget(nextState.grid, blob.color);
      if (!initialTarget) return null;
      nextState.waitingSlots[move.index] = null;
    }

    // Process the ant's journey
    let currentBlob = { ...blob };
    let pos: { r: number, c: number } | null = null;

    // Initial entry
    const target = this.findNearestTarget(nextState.grid, currentBlob.color);
    if (target) {
        pos = { r: this.rows - 1, c: target.entryCol };
        
        if (nextState.grid[pos.r][pos.c].state === 'colored' && nextState.grid[pos.r][pos.c].color === currentBlob.color) {
            nextState.grid[pos.r][pos.c].state = 'path';
            currentBlob.digit--;
        }

        while (currentBlob.digit > 0) {
            const nextTarget = this.findNextTarget(nextState.grid, pos!, currentBlob.color);
            if (nextTarget) {
                pos = { r: nextTarget.r, c: nextTarget.c };
                nextState.grid[pos.r][pos.c].state = 'path';
                currentBlob.digit--;
            } else {
                break;
            }
        }
    }

    if (currentBlob.digit > 0) {
      const emptySlot = nextState.waitingSlots.indexOf(null);
      if (emptySlot !== -1) {
        nextState.waitingSlots[emptySlot] = currentBlob;
      } else {
        return null; 
      }
    }

    return nextState;
  }

  private findNearestTarget(grid: SolverTile[][], color: string) {
    let targets: { r: number, c: number, dist: number, entryCol: number }[] = [];
    
    for (let entryCol = 0; entryCol < this.cols; entryCol++) {
        const startR = this.rows - 1;
        
        if (grid[startR][entryCol].state === 'colored' && grid[startR][entryCol].color === color) {
            targets.push({ r: startR, c: entryCol, dist: 0, entryCol: entryCol });
            continue;
        }
        
        if (grid[startR][entryCol].state === 'path') {
            const q = [{ r: startR, c: entryCol, d: 0 }];
            const visited = new Set([`${startR},${entryCol}`]);
            
            while(q.length > 0) {
                const { r, c, d } = q.shift()!;
                const neighbors = [{ nr: r - 1, nc: c }, { nr: r, nc: c + 1 }, { nr: r, nc: c - 1 }, { nr: r + 1, nc: c }];
                
                for (const { nr, nc } of neighbors) {
                    if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
                        const key = `${nr},${nc}`;
                        if (!visited.has(key)) {
                            visited.add(key);
                            if (grid[nr][nc].state === 'colored' && grid[nr][nc].color === color) {
                                targets.push({ r: nr, c: nc, dist: d + 1, entryCol: entryCol });
                            } else if (grid[nr][nc].state === 'path') {
                                q.push({ r: nr, c: nc, d: d + 1 });
                            }
                        }
                    }
                }
            }
        }
    }
    
    if (targets.length === 0) return null;
    
    targets.sort((a,b) => {
        if (a.r !== b.r) return b.r - a.r; 
        if (a.c !== b.c) return a.c - b.c; 
        return a.dist - b.dist; 
    });
    
    return targets[0];
  }

  private findNextTarget(grid: SolverTile[][], currentPos: { r: number, c: number }, color: string) {
    const neighbors = [
        { r: currentPos.r - 1, c: currentPos.c },
        { r: currentPos.r, c: currentPos.c + 1 },
        { r: currentPos.r, c: currentPos.c - 1 },
        { r: currentPos.r + 1, c: currentPos.c }
    ];

    const validAdjacent = neighbors.filter(n => 
        n.r >= 0 && n.r < this.rows && 
        n.c >= 0 && n.c < this.cols && 
        grid[n.r][n.c].state === 'colored' && 
        grid[n.r][n.c].color === color
    );

    if (validAdjacent.length > 0) {
        validAdjacent.sort((a, b) => {
            if (a.r !== b.r) return b.r - a.r;
            return a.c - b.c;
        });
        return validAdjacent[0];
    }

    const q = [{ r: currentPos.r, c: currentPos.c }];
    const visited = new Set([`${currentPos.r},${currentPos.c}`]);
    let bestTarget: { r: number, c: number } | null = null;

    while (q.length > 0) {
        const curr = q.shift()!;
        const cns = [
            { r: curr.r - 1, c: curr.c },
            { r: curr.r, c: curr.c + 1 },
            { r: curr.r, c: curr.c - 1 },
            { r: curr.r + 1, c: curr.c }
        ];

        for (const n of cns) {
            if (n.r >= 0 && n.r < this.rows && n.c >= 0 && n.c < this.cols) {
                const key = `${n.r},${n.c}`;
                if (!visited.has(key)) {
                    visited.add(key);
                    if (grid[n.r][n.c].state === 'colored' && grid[n.r][n.c].color === color) {
                        if (!bestTarget || n.r > bestTarget.r || (n.r === bestTarget.r && n.c < bestTarget.c)) {
                            bestTarget = { r: n.r, c: n.c };
                        }
                    } else if (grid[n.r][n.c].state === 'path') {
                        q.push({ r: n.r, c: n.c });
                    }
                }
            }
        }
    }

    return bestTarget;
  }
}

/**
 * Counts the number of distinct solutions for a given level.
 */
export function countSolutions(level: Level, limit: number = 2): number {
  const solver = new PuzzleSolver(level);
  return solver.countSolutions(level, limit);
}

/**
 * Convenience function to solve a grid
 */
export function solvePuzzle(level: Level): SolverResult {
  const solver = new PuzzleSolver(level);
  return solver.solve(level);
}
