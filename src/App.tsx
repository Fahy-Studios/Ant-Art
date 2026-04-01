
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Tile, Level, GameStatus, Blob, ActiveBlob, JumpAnimation } from './types';
import { generateLevel } from './generator';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, ArrowLeft, Star, List } from 'lucide-react';
import { CELL_SIZE, GRID_GAP, playSound, drawAntOnCanvas, MAX_WAITING_SLOTS } from './utils';
import { AntSVG } from './components/AntSVG';
import { GameOverlay } from './components/GameOverlay';
import { StartScreen } from './components/StartScreen';
import { ContentCreator } from './components/ContentCreator';
import { LevelSelect } from './components/LevelSelect';
import { LEVEL_GRIDS } from './levels';
import { BottomNav } from './components/BottomNav';

const MAX_SIMULTANEOUS_ANTS = 5;

export default function App() {
  const [currentLevelNumber, setCurrentLevelNumber] = useState(1);
  const [level, setLevel] = useState<Level | null>(null);
  const [grid, setGrid] = useState<Tile[][]>([]);
  const [status, setStatus] = useState<GameStatus>('start_screen');
  const [queues, setQueues] = useState<Blob[][]>([]);
  const [waitingSlots, setWaitingSlots] = useState<Blob[]>([]);
  const [selectedBlob, setSelectedBlob] = useState<{ source: 'queue' | 'waiting'; index: number; blob: Blob } | null>(null);
  const [activeBlobs, setActiveBlobs] = useState<ActiveBlob[]>([]);
  const [jumpAnims, setJumpAnims] = useState<JumpAnimation[]>([]);
  const [lossReason, setLossReason] = useState<string>('');
  
  // State for dynamic scaling to fit mobile screens
  const [scale, setScale] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const queueRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const waitingRefs = useRef<(HTMLButtonElement | null)[]>([]);
  
  // Ref to track which waiting slots are targeted by an incoming ant
  const reservedSlotsRef = useRef<Set<number>>(new Set());
  // Ref to prevent Strict Mode from processing the same jump animation twice
  const processedAnimsRef = useRef<Set<string>>(new Set());

  // Dynamic Scaling Effect
  useEffect(() => {
    const updateScale = () => {
        if (!level || !containerRef.current) return;
        
        const containerWidth = containerRef.current.clientWidth - 32; // 32px padding
        // Leave some vertical room for queues and UI
        const containerHeight = window.innerHeight * 0.45; // Adjusted slightly for bottom nav

        // Add 2 extra cells of padding (1 on each side) to the natural grid size so ants can walk around it
        const padding = 2 * (CELL_SIZE + GRID_GAP);
        const gridNaturalWidth = level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP + padding;
        const gridNaturalHeight = level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP + padding;

        // Calculate scale needed to fit both width and height
        const scaleX = containerWidth / gridNaturalWidth;
        const scaleY = containerHeight / gridNaturalHeight;
        
        // Use the smaller scale to ensure it fits completely, but cap at 1 to prevent stretching tiny grids
        const minScale = Math.min(scaleX, scaleY, 1);
        
        // Add a slight buffer to avoid touching edges directly
        setScale(minScale * 0.95);
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [level]);


  const initLevel = useCallback((lvlNum: number) => {
    // Wrap around levels if they exceed available levels
    const actualLevelNum = ((lvlNum - 1) % LEVEL_GRIDS.length) + 1;
    setCurrentLevelNumber(lvlNum); // Keep the high number for display but use modulo for generation if needed

    const l = generateLevel(actualLevelNum, actualLevelNum);
    
    const pastelPalette = ['#4ade80', '#f472b6', '#fbbf24', '#60a5fa', '#a855f7'];
    const colorMap = new Map<string, string>();
    let paletteIdx = 0;

    l.queues.forEach(q => {
      q.forEach(blob => {
        if (!colorMap.has(blob.color)) {
          colorMap.set(blob.color, pastelPalette[paletteIdx % pastelPalette.length]);
          paletteIdx++;
        }
        blob.color = colorMap.get(blob.color)!;
      });
    });

    if (l.gridColors) {
      for (let r = 0; r < l.rows; r++) {
        for (let c = 0; c < l.cols; c++) {
          const oldColor = l.gridColors[r][c];
          
          if (oldColor !== '' && oldColor !== 'BLANK' && oldColor !== '0') {
            if (!colorMap.has(oldColor)) {
               colorMap.set(oldColor, pastelPalette[paletteIdx % pastelPalette.length]);
               paletteIdx++;
            }
            l.gridColors[r][c] = colorMap.get(oldColor)!;
          }
        }
      }
    }

    setLevel(l);
    const newGrid: Tile[][] = [];
    for (let r = 0; r < l.rows; r++) {
      const row: Tile[] = [];
      for (let c = 0; c < l.cols; c++) {
        const cellColor = l.gridColors![r][c];
        let state: Tile['state'] = 'path';
        if (cellColor === 'BLANK') {
            state = 'empty';
        } else if (cellColor === '' || cellColor === '0') {
            state = cellColor === '0' ? 'neutral' : 'path';
        } else if (cellColor !== '') {
            state = 'colored';
        }
        row.push({ row: r, col: c, color: (cellColor === 'BLANK' || cellColor === '' || cellColor === '0') ? '' : cellColor, state });
      }
      newGrid.push(row);
    }
    setGrid(newGrid);
    setQueues(l.queues.map(q => [...q]));
    setWaitingSlots(Array(MAX_WAITING_SLOTS).fill(undefined));
    setStatus('selecting_blob');
    setSelectedBlob(null);
    setActiveBlobs([]);
    setJumpAnims([]);
    setLossReason('');
    
    // Clear refs on reset
    reservedSlotsRef.current.clear();
    processedAnimsRef.current.clear();
  }, []);

  const handleStartGame = () => {
    initLevel(currentLevelNumber);
  };

  const handleSelectLevel = (lvlNum: number) => {
    initLevel(lvlNum);
  };

  const handleContentCreator = () => {
    setStatus('content_creator');
  };

  const findNearestTarget = useCallback((color: string) => {
    if(!level) return null;
    let targets: {r: number, c: number, dist: number, entryCol: number}[] = [];
    
    for (let entryCol = 0; entryCol < level.cols; entryCol++) {
        const startR = level.rows - 1;
        
        if (grid[startR][entryCol].state === 'colored' && grid[startR][entryCol].color === color) {
            targets.push({ r: startR, c: entryCol, dist: 0, entryCol: entryCol });
            continue;
        }
        
        if (grid[startR][entryCol].state === 'path') {
            const q = [{ r: startR, c: entryCol }];
            const visited = new Set([`${startR},${entryCol}`]);
            
            while(q.length > 0) {
                const { r, c } = q.shift()!;
                const neighbors = [{ nr: r - 1, nc: c }, { nr: r, nc: c + 1 }, { nr: r, nc: c - 1 }, { nr: r + 1, nc: c }];
                
                for (const { nr, nc } of neighbors) {
                    if (nr >= 0 && nr < level.rows && nc >= 0 && nc < level.cols) {
                        const key = `${nr},${nc}`;
                        if (!visited.has(key)) {
                            visited.add(key);
                            if (grid[nr][nc].state === 'colored' && grid[nr][nc].color === color) {
                                targets.push({ r: nr, c: nc, dist: level.rows - 1 - nr, entryCol: entryCol });
                            } else if (grid[nr][nc].state === 'path') {
                                q.push({ r: nr, c: nc });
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
  }, [grid, level]);

  const getAbsoluteElementCenter = (source: 'queue' | 'waiting', index: number) => {
      let el: HTMLElement | null = null;
      if (source === 'queue') el = queueRefs.current[index];
      else el = waitingRefs.current[index];
      if (!el) return {x: 0, y: 0};
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  const getAbsoluteCellCenter = (r: number, c: number) => {
      const canvasRect = canvasRef.current?.getBoundingClientRect();
      if(!canvasRect) return {x: 0, y: 0};
      
      // Calculate logical position on the unscaled grid
      // Add the padding offset (1 cell) to the coordinates
      const logicalX = (c + 1) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const logicalY = (r + 1) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      
      // Scale it and position relative to the canvas on screen
      return { 
          x: canvasRect.left + logicalX * scale, 
          y: canvasRect.top + logicalY * scale 
      };
  };

  const startJumpAnim = (blob: Blob, targetCol: number, targetRow: number, source: 'queue' | 'waiting', sourceIdx: number, isBounce: boolean, finalTargetCol: number, finalTargetRow: number) => {
      const startPos = getAbsoluteElementCenter(source, sourceIdx);
      const endPos = isBounce ? getAbsoluteElementCenter('waiting', targetCol) : getAbsoluteCellCenter(level!.rows - 1, targetCol);
      
      setJumpAnims(prev => [...prev, {
          id: crypto.randomUUID(), startX: startPos.x, startY: startPos.y, endX: endPos.x, endY: endPos.y,
          startTime: performance.now(), duration: 500,
          progress: 0, blob, targetCol, targetRow, isBounce, finalTargetCol, finalTargetRow
      }]);
  };

  const handleQueueClick = (queueIdx: number) => {
    if (activeBlobs.filter(a => !a.isExiting).length + jumpAnims.length >= MAX_SIMULTANEOUS_ANTS) return;
    if (queues[queueIdx].length === 0) return;
    const blob = queues[queueIdx][0];
    
    const target = findNearestTarget(blob.color);
    if (target) {
        startJumpAnim(blob, target.entryCol, level!.rows - 1, 'queue', queueIdx, false, target.c, target.r); 
        setQueues(prev => { const next = [...prev]; next[queueIdx] = next[queueIdx].slice(1); return next; });
        playSound(440, 'square', 0.1);
    } else {
        let targetWaitingSlot = -1;
        for(let i = 0; i < MAX_WAITING_SLOTS; i++) { 
            // Check both actual state and the local reserved ref
            if (!waitingSlots[i] && !reservedSlotsRef.current.has(i)) { 
                targetWaitingSlot = i; 
                break; 
            } 
        }
        if (targetWaitingSlot !== -1) {
            reservedSlotsRef.current.add(targetWaitingSlot); // Mark as claimed!
            startJumpAnim(blob, targetWaitingSlot, -1, 'queue', queueIdx, true, -1, -1);
            setQueues(prev => { const next = [...prev]; next[queueIdx] = next[queueIdx].slice(1); return next; });
            playSound(330, 'sine', 0.1);
        } else {
            setStatus('lost'); setLossReason('Waiting area is full! No matching colors available.'); playSound(110, 'sawtooth', 0.3);
        }
    }
  };

  const handleWaitingSlotSelect = (slotIdx: number) => {
    if (activeBlobs.filter(a => !a.isExiting).length + jumpAnims.length >= MAX_SIMULTANEOUS_ANTS) return;
    if (!waitingSlots[slotIdx]) return;
    const blob = waitingSlots[slotIdx];
    
    const target = findNearestTarget(blob.color);
    if (target) { 
        startJumpAnim(blob, target.entryCol, level!.rows - 1, 'waiting', slotIdx, false, target.c, target.r);
        setWaitingSlots(prev => { const next = [...prev]; next[slotIdx] = undefined as any; return next; });
        reservedSlotsRef.current.delete(slotIdx); // Free up the reservation!
        playSound(440, 'square', 0.1);
    } else { playSound(220, 'sawtooth', 0.1); }
  };

  // Jump animation pure calculating runner
  useEffect(() => {
    if (jumpAnims.length === 0) return;
    let frameId: number;
    const step = () => {
        const now = performance.now();
        setJumpAnims(prev => prev.map(anim => {
            if (anim.progress >= 1) return anim;
            const elapsed = now - anim.startTime;
            const p = Math.min(elapsed / anim.duration, 1);
            return { ...anim, progress: p * (2 - p) };
        }));
        frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [jumpAnims.some(a => a.progress < 1)]);

  // Separation of concerns: Handle finished animations here to prevent duplicate side effects in Strict Mode
  useEffect(() => {
      const finished = jumpAnims.filter(a => a.progress >= 1);
      if (finished.length > 0) {
          let gridMutated = false;
          let newGrid = [...grid];

          finished.forEach(anim => {
              if (processedAnimsRef.current.has(anim.id)) return;
              processedAnimsRef.current.add(anim.id); // Mark handled!

              const { isBounce, targetCol, targetRow, blob } = anim;
              if (isBounce) {
                  // Going to the waiting list
                  setWaitingSlots(ws => { const n = [...ws]; n[targetCol] = blob; return n; });
              } else {
                  // Going to the grid
                  const landingTile = newGrid[targetRow][targetCol];
                  let newDigit = blob.digit;
                  
                  let isEating = false;
                  if (landingTile.state === 'colored' && landingTile.color === blob.color) {
                      newGrid[targetRow] = [...newGrid[targetRow]]; // Create copy of row
                      newGrid[targetRow][targetCol] = { ...landingTile, state: 'path' };
                      gridMutated = true;
                      newDigit -= 1;
                      isEating = true;
                      playSound(523, 'sine', 0.1);
                  }

                  setActiveBlobs(abs => [...abs, { 
                      id: crypto.randomUUID(), 
                      row: targetRow, col: targetCol, 
                      prevRow: targetRow, prevCol: targetCol, 
                      startTime: performance.now(), duration: isEating ? 250 : 120, 
                      moveProgress: 1, color: blob.color, 
                      digit: newDigit, 
                      lastDir: 'up',
                      prevDir: 'up', 
                      pathVisited: new Set([`${targetRow},${targetCol}`]),
                      isEating
                  }]);
              }
          });
          
          if (gridMutated) {
              setGrid(newGrid);
          }
          // Clean up completed animations from state
          setJumpAnims(prev => prev.filter(a => a.progress < 1));
      }
  }, [jumpAnims, grid]);

  // Movement animation runner
  useEffect(() => {
    if (activeBlobs.length === 0) return;
    let frameId: number;
    const step = () => {
        const now = performance.now();
        setActiveBlobs(prev => {
            let changed = false;
            const next = prev.map(ant => {
                if (ant.moveProgress >= 1) return ant;
                const elapsed = now - ant.startTime;
                const p = Math.min(elapsed / ant.duration, 1);
                let moveProgress = p;
                if (ant.isEating && !ant.isDisappearing) {
                    moveProgress = p * p * p;
                } else {
                    moveProgress = p;
                }
                changed = true;
                return { ...ant, moveProgress };
            });
            
            // If nothing is animating anymore, stop updating
            if (!changed && !next.some(a => a.isDisappearing && a.moveProgress >= 1)) return prev;

            // Filter out ants that have finished their disappearing animation
            return next.filter(ant => !(ant.isDisappearing && ant.moveProgress >= 1));
        });
        frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [activeBlobs.some(a => a.moveProgress < 1)]);

  const finishBlobMove = useCallback((ant: ActiveBlob) => {
      const { id, color, digit, col, row } = ant;
      
      let isClear = true;
      for(let r=0; r<grid.length; r++) { 
          for(let c=0; c<grid[r].length; c++) { 
              if (grid[r][c].state === 'colored') { 
                  isClear = false; 
                  break; 
              } 
          } 
          if (!isClear) break;
      }
      
      if (isClear) { 
          setStatus('won'); 
          playSound(523.25, 'square', 0.1); 
          setTimeout(() => playSound(659.25, 'square', 0.1), 100); 
          setTimeout(() => playSound(783.99, 'square', 0.2), 200); 
          setActiveBlobs([]); 
          return; 
      }
      
      if (digit <= 0) {
        // Start disappearing animation
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 500, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      } else {
        // Ant needs to exit to the waiting area! Wait until it reaches the corner to assign slot.
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, startTime: performance.now(), duration: 50, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      }
  }, [grid, level, waitingSlots, scale]);

  // Movement Thinking logic
  useEffect(() => {
    const thinkingAnts = activeBlobs.filter(a => a.moveProgress === 1 && !a.isDisappearing);
    if (thinkingAnts.length === 0) return;

    const timer = setTimeout(() => {
        // Build a map of all currently occupied tiles by ALL active ants (not just thinking ants)
        // We use 'target' positions (row, col) because if an ant is moving, its row/col is its destination.
        const occupiedTiles = new Map<string, string>(); // Key: 'row,col', Value: ant.id
        activeBlobs.forEach(a => {
            if (!a.isDisappearing) {
                occupiedTiles.set(`${a.row},${a.col}`, a.id);
            }
        });

        const claimedTilesThisTick = new Set<string>();
        
        // Sort thinking ants by age (oldest first gets priority)
        // Since id is a UUID, we can sort by startTime of the ant's creation? We don't have creation time.
        // But activeBlobs order is stable (oldest pushed first).
        const sortedThinkingAnts = [...thinkingAnts];

        const updates = new Map<string, any>();
        let gridMutations = new Map<string, any>(); // To batch grid updates

        sortedThinkingAnts.forEach(ant => {
            const { id, row, col, color, digit, pathVisited, isExiting } = ant;
            if (digit <= 0 && !isExiting) { finishBlobMove(ant); return; }
            
            if (isExiting) {
                // The destination point to jump from is bottom-left (row: level.rows, col: -1)
                const DEST_ROW = level!.rows;
                const DEST_COL = -1;

                if (row === DEST_ROW && col === DEST_COL) {
                    // Reached the jump point! Now we assign the waiting slot.
                    let targetWaitingSlot = -1;
                    for(let i = 0; i < MAX_WAITING_SLOTS; i++) { 
                        if(!waitingSlots[i] && !reservedSlotsRef.current.has(i)) { 
                            targetWaitingSlot = i; break; 
                        } 
                    }
                    
                    if (targetWaitingSlot !== -1) {
                        reservedSlotsRef.current.add(targetWaitingSlot);
                        const startPos = getAbsoluteCellCenter(row, col);
                        const endPos = getAbsoluteElementCenter('waiting', targetWaitingSlot);
                        setJumpAnims(prev => [...prev, { id: crypto.randomUUID(), startX: startPos.x, startY: startPos.y, endX: endPos.x, endY: endPos.y, startTime: performance.now(), duration: 500, progress: 0, blob: { color, digit }, targetCol: targetWaitingSlot, targetRow: -1, isBounce: true, finalTargetCol: -1, finalTargetRow: -1 }]);
                    } else {
                        // Uh oh, reached the end but the waiting area is full!
                        setStatus('lost'); 
                        setLossReason('Waiting area is full! Nowhere to place the exiting ant.'); 
                        playSound(110, 'sawtooth', 0.3); 
                    }
                    
                    // Remove ant from grid
                    setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
                    return;
                }

                // If not at destination, we must navigate counter-clockwise along the perimeter.
                // Determine our next move.
                let nextR = row;
                let nextC = col;
                let dir = 'down';

                // We define the outer ring bounds: r from -1 to level.rows, c from -1 to level.cols
                const minR = -1; const maxR = level!.rows;
                const minC = -1; const maxC = level!.cols;

                // Are we ON the outer ring?
                const onRing = row === minR || row === maxR || col === minC || col === maxC;

                if (onRing) {
                    // Follow counter-clockwise path:
                    // Top edge (-1, c) moves Left
                    if (row === minR && col > minC) { nextC = col - 1; dir = 'left'; }
                    // Left edge (r, -1) moves Down
                    else if (col === minC && row < maxR) { nextR = row + 1; dir = 'down'; }
                    // Bottom edge (maxR, c) moves Right
                    else if (row === maxR && col < maxC) { nextC = col + 1; dir = 'right'; }
                    // Right edge (r, maxC) moves Up
                    else if (col === maxC && row > minR) { nextR = row - 1; dir = 'up'; }
                } else {
                    // We are inside the grid!
                    // Run a BFS to find the shortest path to ANY outer ring tile (-1 or maxR/maxC)
                    // We can walk on ANY 'path' tile, ignoring pathVisited!
                    const q = [{ r: row, c: col, path: [] as {r: number, c: number, dir: string}[] }];
                    const visited = new Set([`${row},${col}`]);
                    let foundEscapePath = null;

                    while (q.length > 0) {
                        const curr = q.shift()!;
                        
                        // Check if we reached the boundary in the NEXT step
                        const isEscape = curr.r === minR || curr.r === maxR || curr.c === minC || curr.c === maxC;
                        if (isEscape) {
                            foundEscapePath = curr.path;
                            break;
                        }

                        const neighbors = [
                            { r: curr.r - 1, c: curr.c, dir: 'up' }, 
                            { r: curr.r, c: curr.c + 1, dir: 'right' }, 
                            { r: curr.r, c: curr.c - 1, dir: 'left' }, 
                            { r: curr.r + 1, c: curr.c, dir: 'down' }
                        ];

                        for (const n of neighbors) {
                            const key = `${n.r},${n.c}`;
                            if (!visited.has(key)) {
                                // We can step on this neighbor if it's an outer ring tile, OR if it's an empty path
                                const isOuterRing = n.r === minR || n.r === maxR || n.c === minC || n.c === maxC;
                                const isWalkable = isOuterRing || (n.r >= 0 && n.r < maxR && n.c >= 0 && n.c < maxC && grid[n.r][n.c].state === 'path');
                                
                                if (isWalkable) {
                                    visited.add(key);
                                    q.push({ r: n.r, c: n.c, path: [...curr.path, { r: n.r, c: n.c, dir: n.dir }] });
                                }
                            }
                        }
                    }

                    if (foundEscapePath && foundEscapePath.length > 0) {
                        nextR = foundEscapePath[0].r;
                        nextC = foundEscapePath[0].c;
                        dir = foundEscapePath[0].dir;
                    } else {
                        // Fallback: Just phase through walls to the nearest edge if completely trapped
                        const distTop = row - minR;
                        const distBottom = maxR - row;
                        const distLeft = col - minC;
                        const distRight = maxC - col;
                        const minDist = Math.min(distTop, distBottom, distLeft, distRight);
                        if (minDist === distBottom) { nextR = row + 1; dir = 'down'; }
                        else if (minDist === distLeft) { nextC = col - 1; dir = 'left'; }
                        else if (minDist === distRight) { nextC = col + 1; dir = 'right'; }
                        else { nextR = row - 1; dir = 'up'; }
                    }
                }
                const nextKey = `${nextR},${nextC}`;
                
                // Collision Detection for Exiting
                if (occupiedTiles.has(nextKey) || claimedTilesThisTick.has(nextKey)) {
                    // There is an ant in the way!
                    const blockingAntId = occupiedTiles.get(nextKey);
                    if (blockingAntId) {
                        const blockingAnt = activeBlobs.find(a => a.id === blockingAntId);
                        // Is the blocking ant mutually blocked by US? (Head-on collision)
                        // If it is, we climb over them (swap tiles). But we only need to move ourselves, and let the other ant handle its own pathing next turn, or we force it now.
                        // For simplicity: If the tile is occupied, we just WAIT (skip this turn).
                        // If it's a permanent deadlock, they will sit there.
                        // To prevent permanent deadlock, let's implement the Climb Over!
                        if (blockingAnt && blockingAnt.moveProgress === 1 && blockingAnt.isExiting && blockingAnt.row === nextR && blockingAnt.col === nextC) {
                           // The other ant is also exiting and waiting. Let's just swap!
                           // We will move to nextR/nextC. But wait, if we both move into each other, we pass through.
                           // Actually, if we just IGNORE collision when exiting, they visually clip through each other. This is Options A "Climb Over"!
                           // "Because of our smooth 120ms animation interpolation, swapping their coordinates will visually look exactly like they are fluidly sliding past/over each other"
                           // SO FOR EXITING ANTS ON THE OUTER RING, WE JUST ALLOW CLIP!
                        } else {
                            // If we are inside the grid and hit a working ant, we WAIT.
                            updates.set(id, { ...ant, startTime: performance.now(), duration: 50, moveProgress: 0 });
                            return; // Skip turn
                        }
                    } else {
                        updates.set(id, { ...ant, startTime: performance.now(), duration: 50, moveProgress: 0 });
                        return; // Skip turn
                    }
                }
                
                claimedTilesThisTick.add(nextKey);
                occupiedTiles.set(nextKey, id);
                occupiedTiles.delete(`${row},${col}`);

                updates.set(id, { ...ant, row: nextR, col: nextC, prevRow: row, prevCol: col, startTime: performance.now(), duration: 120, moveProgress: 0, lastDir: dir, prevDir: ant.lastDir, isEating: false });
                return; // Skip normal eating logic!
            }
            
            const neighbors = [{ r: row - 1, c: col, dir: 'up' }, { r: row, c: col + 1, dir: 'right' }, { r: row, c: col - 1, dir: 'left' }, { r: row + 1, c: col, dir: 'down' }];
            const validMoves = neighbors.filter(n => 
                n.r >= 0 && n.r < level!.rows && 
                n.c >= 0 && n.c < level!.cols && 
                grid[n.r][n.c].color === color && 
                grid[n.r][n.c].state === 'colored' &&
                !claimedTilesThisTick.has(`${n.r},${n.c}`) &&
                !occupiedTiles.has(`${n.r},${n.c}`) // Don't eat a tile another ant is currently standing on (unlikely but possible)
            );
            
            if (validMoves.length > 0) {
                validMoves.sort((a, b) => {
                    if (a.r !== b.r) return b.r - a.r; 
                    return a.c - b.c; 
                });
                
                const move = validMoves[0];
                const key = `${move.r},${move.c}`;
                claimedTilesThisTick.add(key);
                occupiedTiles.set(key, id); // I now occupy this tile
                occupiedTiles.delete(`${row},${col}`); // I no longer occupy my old tile
                
                gridMutations.set(key, { r: move.r, c: move.c, state: 'path' });
                
                updates.set(id, { ...ant, row: move.r, col: move.c, prevRow: row, prevCol: col, startTime: performance.now(), duration: 250, moveProgress: 0, digit: digit - 1, lastDir: move.dir, prevDir: ant.lastDir, pathVisited: new Set([...pathVisited, key]), isEating: true });
                playSound(523 + (digit * 10), 'sine', 0.05);
            } else {
                const q = [{r: row, c: col, path: [] as {r: number, c: number, dir: string}[]}];
                const visited = new Set([`${row},${col}`]);
                let foundPath = null;
                
                let bestTarget = { r: -1, c: Infinity }; 

                while (q.length > 0) {
                    const curr = q.shift()!;
                    const cns = [{ r: curr.r - 1, c: curr.c, dir: 'up' }, { r: curr.r, c: curr.c + 1, dir: 'right' }, { r: curr.r, c: curr.c - 1, dir: 'left' }, { r: curr.r + 1, c: curr.c, dir: 'down' }];
                    
                    const ens = cns.filter(n => n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols && grid[n.r][n.c].color === color && grid[n.r][n.c].state === 'colored' && !claimedTilesThisTick.has(`${n.r},${n.c}`) && !occupiedTiles.has(`${n.r},${n.c}`));
                    
                    if (ens.length > 0 && curr.path.length > 0) {
                        ens.sort((a, b) => {
                            if (a.r !== b.r) return b.r - a.r;
                            return a.c - b.c;
                        });
                        
                        const candidate = ens[0];
                        if (candidate.r > bestTarget.r || (candidate.r === bestTarget.r && candidate.c < bestTarget.c)) {
                            bestTarget = candidate;
                            foundPath = curr.path;
                        }
                    }

                    for (const n of cns) {
                        if (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols) {
                            const key = `${n.r},${n.c}`;
                            // Do NOT treat occupied tiles as walls for pathfinding, so ants don't get trapped by traffic!
                            // We will handle the traffic jam at the step execution.
                            if (!visited.has(key) && grid[n.r][n.c].state === 'path' && !pathVisited.has(key)) {
                                visited.add(key);
                                q.push({r: n.r, c: n.c, path: [...curr.path, {r: n.r, c: n.c, dir: n.dir}]});
                            }
                        }
                    }
                }
                if (foundPath && foundPath.length > 0) {
                    const next = foundPath[0];
                    const nextKey = `${next.r},${next.c}`;
                    
                    // Traffic & Collision Check before moving!
                    const isOccupiedBy = occupiedTiles.get(nextKey);
                    if (isOccupiedBy || claimedTilesThisTick.has(nextKey)) {
                        const blockingAnt = activeBlobs.find(a => a.id === isOccupiedBy);
                        // Is this a head-on deadlock?
                        // If the blocking ant is finished moving, and its lastDir is opposite to ours, it's a deadlock!
                        // Actually, the simplest 'Climb Over' logic: if we hit an ant, we just ALLOW the overlap for 1 step!
                        // "Because of our smooth 120ms animation interpolation, swapping their coordinates will visually look exactly like they are fluidly sliding past/over each other"
                        // So if we just ignore the collision, they literally walk through each other gracefully!
                        // Wait, the user said "If this happens, one of the ants should wait until the other ant passes. but there are edge cases where the ants are heading in opposite direction and could end up stuck in place. what solution do you recommend for that]"
                        // I recommended: "Option A: The "Climb Over" (Polite Swap)".
                        // Which means: They WAIT normally, but if deadlocked, they swap.
                        
                        let isDeadlock = false;
                        if (blockingAnt && blockingAnt.moveProgress === 1) {
                            // If the blocking ant is finished moving, and its lastDir is opposite to ours, it's a deadlock!
                            // Or, if it's completely trapped. 
                            // The simplest "Climb Over" (Polite Swap) logic: if an ant is completely blocked by another ant that is ALSO waiting to move, we temporarily allow them to share the tile to swap positions and break the deadlock!
                            isDeadlock = true; 
                        }
                        
                        if (!isDeadlock) {
                            updates.set(id, { ...ant, startTime: performance.now(), duration: 50, moveProgress: 0 });
                            return; // The other ant is currently animating/moving. We must wait! Skip this turn!
                        }
                        // If deadlock, we proceed with the move (climb over)!
                    }
                    
                    claimedTilesThisTick.add(nextKey);
                    occupiedTiles.set(nextKey, id);
                    occupiedTiles.delete(`${row},${col}`);

                    updates.set(id, { ...ant, row: next.r, col: next.c, prevRow: row, prevCol: col, startTime: performance.now(), duration: 120, moveProgress: 0, lastDir: next.dir, prevDir: ant.lastDir, pathVisited: new Set([...pathVisited, nextKey]), isEating: false });
                    playSound(300, 'sine', 0.05); 
                } else {
                    // Check if we are stuck because of another ant, or truly finished.
                    // If there is ANY valid target color left, but no path, we might just be blocked by traffic.
                    // Run a relaxed BFS ignoring occupiedTiles to see if a path technically exists.
                    let pathExistsIfEmpty = false;
                    const relaxQ = [{r: row, c: col}];
                    const relaxVisited = new Set([`${row},${col}`]);
                    while(relaxQ.length > 0) {
                        const curr = relaxQ.shift()!;
                        const neighbors = [{ r: curr.r - 1, c: curr.c }, { r: curr.r, c: curr.c + 1 }, { r: curr.r, c: curr.c - 1 }, { r: curr.r + 1, c: curr.c }];
                        for(const n of neighbors) {
                            if (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols) {
                                const k = `${n.r},${n.c}`;
                                if (!relaxVisited.has(k)) {
                                    relaxVisited.add(k);
                                    if (grid[n.r][n.c].state === 'colored' && grid[n.r][n.c].color === color) {
                                        pathExistsIfEmpty = true; break;
                                    } else if (grid[n.r][n.c].state === 'path' && !pathVisited.has(k)) {
                                        relaxQ.push({r: n.r, c: n.c});
                                    }
                                }
                            }
                        }
                        if (pathExistsIfEmpty) break;
                    }

                    if (pathExistsIfEmpty) {
                        // We are just stuck in traffic! Wait (skip turn).
                        updates.set(id, { ...ant, startTime: performance.now(), duration: 50, moveProgress: 0 });
                        return;
                    } else {
                        // Truly nowhere to go.
                        finishBlobMove(ant); 
                    }
                }
            }
        });

        // Apply batched updates!
        if (gridMutations.size > 0) {
            setGrid(prevGrid => {
                const nextGrid = [...prevGrid];
                gridMutations.forEach(mut => {
                    nextGrid[mut.r] = [...nextGrid[mut.r]];
                    nextGrid[mut.r][mut.c] = { ...nextGrid[mut.r][mut.c], state: mut.state };
                });
                return nextGrid;
            });
        }
        
        if (updates.size > 0) {
            setActiveBlobs(prev => prev.map(a => updates.has(a.id) ? updates.get(a.id) : a));
        }

    }, 20); // Reduced this delay slightly so smooth animations look more continuous
    return () => clearTimeout(timer);
  }, [activeBlobs.filter(a => a.moveProgress === 1).map(a => a.id).join(','), grid]);

  useEffect(() => {
    if (status === 'selecting_blob' && level) {
      const allQueuesEmpty = queues.every(q => q.length === 0);
      const noWaitingBlobs = waitingSlots.every(w => w === undefined);
      const noActiveAnts = activeBlobs.length === 0 && jumpAnims.length === 0;
      if (allQueuesEmpty && noWaitingBlobs && noActiveAnts) {
         // Check if there are any remaining colored tiles
         let remainingColored = false;
         for(let r=0; r<grid.length; r++) {
            for(let c=0; c<grid[r].length; c++) {
              if (grid[r][c].state === 'colored') {
                remainingColored = true;
                break;
              }
            }
            if (remainingColored) break;
         }
         if (remainingColored) {
            setStatus('lost'); setLossReason('Out of ants! Did not clear the board.'); playSound(110, 'sawtooth', 0.3);
         }
      }
    }
  }, [status, queues, waitingSlots, level, grid, activeBlobs.length, jumpAnims.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !level) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Save context and apply scale for drawing
      ctx.save();
      ctx.scale(scale, scale);
      
      // Translate the origin so the grid is centered, leaving a 1-cell border for exiting ants
      ctx.translate(CELL_SIZE + GRID_GAP, CELL_SIZE + GRID_GAP);

      grid.forEach((rowTiles, r) => {
        rowTiles.forEach((tile, c) => {
          const px = c * (CELL_SIZE + GRID_GAP);
          const py = r * (CELL_SIZE + GRID_GAP);
          const radius = 12;
          if (tile.state === 'colored') { 
              ctx.fillStyle = tile.color; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
              ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE/2, {tl: radius, tr: radius, bl: 0, br: 0}); ctx.fill();
          } else if (tile.state === 'empty') {
              // Draw nothing or a very subtle indicator for truly blank slots
              ctx.fillStyle = 'rgba(219, 234, 254, 0.3)'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
          } else if (tile.state === 'neutral') {
              ctx.fillStyle = '#808080'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
          } else { ctx.fillStyle = '#D3D3D3'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill(); }
        });
      });
      activeBlobs.forEach(ant => {
        const now = performance.now();
        const p = Math.min(Math.max((now - ant.startTime) / ant.duration, 0), 1);
        
        // Calculate smooth continuous move progress inside the render loop
        let smoothMoveProgress = p;
        if (ant.isEating) {
            smoothMoveProgress = p * p * p; // Cubic acceleration for eating
        }
        
        const curX = ant.col * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const curY = ant.row * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const prevX = ant.prevCol * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const prevY = ant.prevRow * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        
        // Use smoothMoveProgress instead of the React-state bound ant.moveProgress
        const bx = prevX + (curX - prevX) * smoothMoveProgress;
        const by = prevY + (curY - prevY) * smoothMoveProgress;
        
        // Smoothly interpolate rotation
        let targetRotation = 0;
        if (ant.lastDir === 'right') targetRotation = Math.PI / 2;
        else if (ant.lastDir === 'down') targetRotation = Math.PI;
        else if (ant.lastDir === 'left') targetRotation = -Math.PI / 2;
        
        let prevRotation = targetRotation;
        if (ant.prevDir) {
            if (ant.prevDir === 'right') prevRotation = Math.PI / 2;
            else if (ant.prevDir === 'down') prevRotation = Math.PI;
            else if (ant.prevDir === 'left') prevRotation = -Math.PI / 2;
            else if (ant.prevDir === 'up') prevRotation = 0;
        }

        // Handle shortest path rotation (e.g. going from left to up shouldn't spin all the way around)
        let diff = targetRotation - prevRotation;
        if (diff > Math.PI) prevRotation += Math.PI * 2;
        if (diff < -Math.PI) prevRotation -= Math.PI * 2;

        const rotation = prevRotation + (targetRotation - prevRotation) * smoothMoveProgress;
        
        let scaleMultiplier = 1;
        let finalRotation = rotation;
        
        if (ant.isDisappearing) {
            // Disappearing effect: jump (expand), rotate around itself multiple times, then shrink to 0
            // p goes from 0 to 1 over 500ms
            
            // Spin: rotate 1 full time (Math.PI * 2)
            finalRotation = rotation + (p * Math.PI * 2);
            
            // Scale: jump up to 1.5x at p=0.3, then shrink down to 0 at p=1
            if (p < 0.3) {
                // Expanding phase (0 to 0.3)
                const expandP = p / 0.3;
                // Ease out sine for pop effect
                scaleMultiplier = 1 + Math.sin(expandP * (Math.PI / 2)) * 0.5; 
            } else {
                // Shrinking phase (0.3 to 1)
                const shrinkP = (p - 0.3) / 0.7;
                // Ease in sine
                scaleMultiplier = 1.5 * (1 - Math.pow(shrinkP, 2));
            }
        } else if (ant.isEating) {
            // Pounce effect
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.4;
        } else {
            // Walk effect
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.1;
        }
        
        // Prevent drawing if scale is too small or negative
        if (scaleMultiplier > 0.01) {
            drawAntOnCanvas(ctx, bx, by, ant.color, ant.digit, finalRotation, scaleMultiplier);
        }
      });
      
      ctx.restore();
    };
    render();
    let animationId: number;
    const loop = () => { render(); animationId = requestAnimationFrame(loop); }; loop();
    return () => cancelAnimationFrame(animationId);
  }, [grid, activeBlobs, level, status, jumpAnims, scale]);

  const navHandlers = {
    onStartClick: () => setStatus('level_select'),
    onShopClick: () => setStatus('shop'),
    onExtraClick: () => setStatus('extra'),
  };

  const PlaceholderScreen = ({ title, onBack }: { title: string, onBack: () => void }) => (
    <div className="min-h-screen bg-[#eff6ff] flex flex-col items-center justify-center p-6 text-center">
      <h1 className="text-4xl font-black text-blue-900 mb-4">{title}</h1>
      <p className="text-slate-500 mb-8 uppercase tracking-widest font-bold">Coming Soon</p>
      <button onClick={onBack} className="bg-white px-8 py-3 rounded-2xl font-black text-slate-600 shadow-sm border border-slate-100 active:scale-95 transition-all">
        BACK HOME
      </button>
      <div className="fixed bottom-0 left-0 right-0">
         <BottomNav {...navHandlers} activeTab={title.toLowerCase() as any} />
      </div>
    </div>
  );

  if (status === 'start_screen') return (
    <>
      <StartScreen onStart={handleStartGame} onContentCreator={handleContentCreator} currentLevel={currentLevelNumber} />
      <BottomNav {...navHandlers} activeTab="start" />
    </>
  );
  if (status === 'shop') return <PlaceholderScreen title="SHOP" onBack={() => setStatus('start_screen')} />;
  if (status === 'extra') return <PlaceholderScreen title="EXTRA" onBack={() => setStatus('start_screen')} />;
  if (status === 'level_select') return <LevelSelect onSelect={handleSelectLevel} onBack={() => setStatus('start_screen')} />;
  if (status === 'content_creator') return <ContentCreator onBack={() => setStatus('start_screen')} />;
  if (!level) return null;

  return (
    <div className="min-h-screen bg-[#eff6ff] text-slate-800 font-sans flex flex-col items-center p-4 select-none overflow-hidden touch-manipulation pb-32">
      <header className="w-full max-w-md flex justify-between items-center mb-4 mt-2">
        <button onClick={() => setStatus('level_select')} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-600 hover:bg-slate-50 transition-colors">
            <List size={20} />
        </button>
        <h1 className="text-xl font-black text-slate-800 tracking-tight">Level {currentLevelNumber}</h1>
        <button onClick={() => initLevel(currentLevelNumber)} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-blue-500 hover:bg-blue-50 transition-colors">
            <RotateCcw size={18} />
        </button>
      </header>

      {jumpAnims.map(anim => (
        <div key={anim.id} className="fixed inset-0 pointer-events-none" style={{ zIndex: 9999 }}>
            <motion.div style={{ position: 'absolute', left: 0, top: 0, x: anim.startX + (anim.endX - anim.startX) * anim.progress - 23, y: anim.startY + (anim.endY - anim.startY) * anim.progress - Math.sin(anim.progress * Math.PI) * 100 - 30, scale: 1.0 - (anim.progress * 0.55) + (Math.sin(anim.progress * Math.PI) * 0.3) }}>
                <AntSVG color={anim.blob.color} digit={anim.blob.digit} scale={1} />
            </motion.div>
        </div>
      ))}

      <div className="flex-1 flex flex-col items-center w-full max-w-md justify-center" ref={containerRef}>
        <div className="relative flex flex-col items-center justify-center z-0 pt-2 mb-2 w-full h-full min-h-[40vh]">
          {/* We set the canvas logical dimensions based on scale, so the browser lays it out properly centered */}
          <canvas 
             ref={canvasRef} 
             width={(level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP + 2 * (CELL_SIZE + GRID_GAP)) * scale} 
             height={(level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP + 2 * (CELL_SIZE + GRID_GAP)) * scale} 
             className="touch-none z-10" 
             style={{ position: 'relative', zIndex: 10, overflow: 'visible' }} 
          />
          <GameOverlay 
            status={status} 
            lossReason={lossReason} 
            onNextLevel={() => { const next = currentLevelNumber + 1; initLevel(next); }} 
            onRestart={() => initLevel(currentLevelNumber)} 
            onHome={() => setStatus('start_screen')}
            coinsEarned={50 + (currentLevelNumber * 5)}
            level={level}
          />
        </div>
      </div>

      <div className="w-full max-w-md bg-white/60 backdrop-blur-md p-3 sm:p-4 rounded-[1.5rem] sm:rounded-[2rem] shadow-sm border border-white flex justify-center mb-4 z-0 relative overflow-x-auto no-scrollbar">
         <div className="flex gap-2 sm:gap-[8px] justify-center w-max min-w-full px-2">
          {Array.from({ length: MAX_WAITING_SLOTS }).map((_, idx) => {
            const blob = waitingSlots[idx];
            const isJumping = jumpAnims.some(a => a.isBounce && a.targetCol === idx);
            return (
              <div key={idx} className="flex flex-col items-center relative flex-shrink-0">
                  <motion.button ref={el => waitingRefs.current[idx] = el} whileTap={blob && !isJumping ? { scale: 0.95 } : {}} onClick={() => handleWaitingSlotSelect(idx)} disabled={!blob} className={`w-10 h-10 sm:w-[50px] sm:h-[50px] rounded-[12px] sm:rounded-[16px] bg-slate-100 shadow-inner flex items-center justify-center overflow-hidden transition-all ${blob ? 'cursor-pointer hover:brightness-105 ring-2 ring-blue-300' : 'cursor-default'}`}>
                    {blob && !isJumping ? <AntSVG color={blob.color} digit={blob.digit} scale={0.55} /> : <div className="w-full h-full rounded-xl m-1 flex items-center justify-center bg-transparent"></div>}
                  </motion.button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="w-full max-w-md bg-white/90 backdrop-blur-md p-3 sm:p-4 rounded-[1.5rem] sm:rounded-[2rem] shadow-lg border border-white flex gap-2 sm:gap-3 justify-center flex-wrap z-0 relative">
        {queues.map((queue, qIdx) => (
            <div key={qIdx} className="flex flex-col gap-1 sm:gap-2 items-center">
              {queue.map((blob, bIdx) => {
                const isJumping = bIdx === 0 && jumpAnims.some(a => !a.isBounce && selectedBlob?.source === 'queue' && selectedBlob.index === qIdx);
                return (
                    <motion.button ref={el => { if(bIdx === 0) queueRefs.current[qIdx] = el }} key={bIdx} whileTap={bIdx === 0 && !isJumping ? { scale: 0.95 } : {}} onClick={() => bIdx === 0 && handleQueueClick(qIdx)} disabled={bIdx !== 0 || (activeBlobs.filter(a => !a.isExiting).length + jumpAnims.length >= MAX_SIMULTANEOUS_ANTS)} className={`w-12 h-14 sm:w-14 sm:h-16 rounded-xl sm:rounded-[1.25rem] flex items-center justify-center transition-all overflow-hidden ${bIdx === 0 ? 'shadow-sm cursor-pointer hover:brightness-105' : 'opacity-60 scale-90 pointer-events-none border-0'} ${bIdx === 0 && activeBlobs.filter(a => !a.isExiting).length + jumpAnims.length >= MAX_SIMULTANEOUS_ANTS ? 'opacity-40 grayscale cursor-not-allowed' : ''}`} style={{ backgroundColor: bIdx === 0 ? 'white' : '#f8fafc', borderColor: bIdx === 0 ? '#e2e880' : 'transparent', borderWidth: bIdx === 0 ? '2px' : '0px', borderBottomWidth: bIdx === 0 ? '3px' : '0px' }}>
                      {!isJumping && <AntSVG color={blob.color} digit={blob.digit} scale={0.55} />}
                    </motion.button>
                );
              })}
              {queue.length === 0 && <div className="w-12 h-14 sm:w-14 sm:h-16 rounded-xl sm:rounded-[1.25rem] border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center"></div>}
            </div>
        ))}
      </div>

      <footer className="mt-2 w-full max-w-md py-1 text-center">
        <p className="text-xs sm:text-sm text-slate-500 font-medium h-5 sm:h-6">
          {activeBlobs.filter(a => !a.isExiting).length + jumpAnims.length >= MAX_SIMULTANEOUS_ANTS ? "All ants are busy!" : "Tap an ant to clear its color"}
        </p>
      </footer>

      <BottomNav {...navHandlers} activeTab="start" />
    </div>
  );
}
