
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Tile, Level, GameStatus, Blob, ActiveBlob, JumpAnimation } from './types';
import { generateLevel } from './generator';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, ArrowLeft, Star, List, Lock } from 'lucide-react';
import { CELL_SIZE, GRID_GAP, playSound, drawAntOnCanvas, MAX_WAITING_SLOTS } from './utils';
import { AntSVG } from './components/AntSVG';
import { GameOverlay } from './components/GameOverlay';
import { StartScreen } from './components/StartScreen';
import { ContentCreator } from './components/ContentCreator';
import { LevelSelect } from './components/LevelSelect';
import { LEVEL_GRIDS } from './levels';
import { BottomNav } from './components/BottomNav';

const MAX_SIMULTANEOUS_ANTS = 5;

interface DyingTile {
  id: string;
  r: number;
  c: number;
  color: string;
  startTime: number;
  duration: number;
}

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
  const [dyingTiles, setDyingTiles] = useState<DyingTile[]>([]);
  const [activeCounter, setActiveCounter] = useState(0);
  const [padAnims, setPadAnims] = useState({ in: 0, out: 0 });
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
        
        const containerWidth = containerRef.current.clientWidth;
        const containerHeight = containerRef.current.clientHeight;

        // Add 2 extra cells of padding (1 on each side) to the natural grid size so ants can walk around it
        const padding = 3 * (CELL_SIZE + GRID_GAP);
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
    l.queues.forEach(q => q.forEach(b => { if (!b.id) b.id = crypto.randomUUID(); }));
    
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
    setDyingTiles([]);
    setActiveCounter(0);
    setPadAnims({ in: 0, out: 0 });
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
      if (source === 'queue') {
          // The el is the queue container. The first ant sits right at the top.
          // Visual height of scale(0.75) ant is ~45px. Center is ~22px from top.
          // Let's use 30px just to be safe.
          return { x: rect.left + rect.width / 2, y: rect.top + 30 };
      }
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  const getAbsoluteCellCenter = (r: number, c: number) => {
      const canvasRect = canvasRef.current?.getBoundingClientRect();
      if(!canvasRect) return {x: 0, y: 0};
      
      // Calculate logical position on the unscaled grid
      // Add the padding offset (1 cell) to the coordinates
      const logicalX = (c + 1.5) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const logicalY = (r + 1.5) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      
      // Scale it and position relative to the canvas on screen
      return { 
          x: canvasRect.left + logicalX * scale, 
          y: canvasRect.top + logicalY * scale 
      };
  };

  const startJumpAnim = (blob: Blob, targetCol: number, targetRow: number, source: 'queue' | 'waiting', sourceIdx: number, isBounce: boolean, finalTargetCol: number, finalTargetRow: number) => {
      const startPos = getAbsoluteElementCenter(source, sourceIdx);
      const endPos = isBounce ? getAbsoluteElementCenter('waiting', targetCol) : getAbsoluteCellCenter(targetRow, targetCol);
      
      setJumpAnims(prev => [...prev, {
          id: crypto.randomUUID(), startX: startPos.x, startY: startPos.y, endX: endPos.x, endY: endPos.y,
          startTime: performance.now(), duration: 500,
          progress: 0, blob, targetCol, targetRow, isBounce, finalTargetCol, finalTargetRow
      }]);
  };

  const handleQueueClick = (queueIdx: number) => {
    if (activeCounter >= MAX_SIMULTANEOUS_ANTS) return;
    if (queues[queueIdx].length === 0) return;
    const blob = queues[queueIdx][0];
    
    const target = findNearestTarget(blob.color);
    if (target) {
        startJumpAnim(blob, -1, level!.rows, 'queue', queueIdx, false, target.c, target.r); 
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
    if (activeCounter >= MAX_SIMULTANEOUS_ANTS) return;
    if (!waitingSlots[slotIdx]) return;
    const blob = waitingSlots[slotIdx];
    
    const target = findNearestTarget(blob.color);
    if (target) { 
        // 1. Re-map reserved slots to shift left
        const newReserved = new Set<number>();
        reservedSlotsRef.current.forEach(slot => {
            if (slot < slotIdx) newReserved.add(slot);
            else if (slot > slotIdx) newReserved.add(slot - 1);
        });
        reservedSlotsRef.current = newReserved;

        // 2. Shift mid-air bouncing ants
        setJumpAnims(prev => prev.map(ja => {
            if (ja.isBounce && ja.targetCol > slotIdx) {
                const newEndPos = getAbsoluteElementCenter('waiting', ja.targetCol - 1);
                return { ...ja, targetCol: ja.targetCol - 1, endX: newEndPos.x, endY: newEndPos.y };
            }
            return ja;
        }));

        // 3. Shift reserved targets for exiting ants
        setActiveBlobs(prev => prev.map(a => {
            if (a.isExiting && a.targetWaitingSlot !== undefined && a.targetWaitingSlot > slotIdx) {
                return { ...a, targetWaitingSlot: a.targetWaitingSlot - 1 };
            }
            return a;
        }));

        // 4. Launch the clicked ant
        startJumpAnim(blob, -1, level!.rows, 'waiting', slotIdx, false, target.c, target.r);
        
        // 5. Shift sitting ants
        let newWaitingSlots = [...waitingSlots];
        newWaitingSlots[slotIdx] = undefined as any;
        
        for (let i = slotIdx + 1; i < MAX_WAITING_SLOTS; i++) {
            if (newWaitingSlots[i]) {
                const shiftingBlob = newWaitingSlots[i];
                startJumpAnim(shiftingBlob, i - 1, -1, 'waiting', i, true, -1, -1);
                newWaitingSlots[i] = undefined as any;
                reservedSlotsRef.current.add(i - 1); // Protect its new landing spot
            }
        }
        setWaitingSlots(newWaitingSlots);
        
        playSound(440, 'square', 0.1);
    } else { 
        playSound(220, 'sawtooth', 0.1); 
    }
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
                  let newDigit = blob.digit;
                  let isEating = false;
                  
                  // If it's a new deployment jump, increment counter immediately!
                  if (!isBounce) {
                      setActiveCounter(c => Math.min(c + 1, MAX_SIMULTANEOUS_ANTS));
                      setPadAnims(prev => ({ ...prev, in: performance.now() }));
                  }
                  
                  if (targetRow >= 0 && targetRow < level!.rows && targetCol >= 0 && targetCol < level!.cols) {
                      const landingTile = newGrid[targetRow][targetCol];
                      if (landingTile.state === 'colored' && landingTile.color === blob.color) {
                          newGrid[targetRow] = [...newGrid[targetRow]]; // Create copy of row
                          newGrid[targetRow][targetCol] = { ...landingTile, state: 'path' };
                          gridMutated = true;
                          newDigit -= 1;
                          isEating = true;
                          playSound(523, 'sine', 0.1);
                          const newDt: DyingTile = { id: crypto.randomUUID(), r: targetRow, c: targetCol, color: landingTile.color, startTime: performance.now(), duration: 200 };
                          setDyingTiles(prev => [...prev.filter(dt => performance.now() - dt.startTime < 1000), newDt]);
                      }
                  }

                  setActiveBlobs(abs => [...abs, { 
                      id: crypto.randomUUID(), 
                      row: targetRow, col: targetCol, 
                      prevRow: targetRow, prevCol: targetCol, 
                      startTime: performance.now(), duration: isEating ? 200 : 120, 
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
        // Count removed because digit hit 0
        setActiveCounter(c => Math.max(0, c - 1));
        // Start disappearing animation
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 500, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      } else {
        // Reserve a slot NOW so we know the game is lost before waiting for the animation
        let targetWaitingSlot = -1;
        for(let i = 0; i < MAX_WAITING_SLOTS; i++) { 
            if (!waitingSlots[i] && !reservedSlotsRef.current.has(i)) { 
                targetWaitingSlot = i; break; 
            } 
        }
        if (targetWaitingSlot !== -1) {
            reservedSlotsRef.current.add(targetWaitingSlot);
            setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, targetWaitingSlot, startTime: performance.now(), duration: 50, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
        } else {
            setStatus('lost'); setLossReason('Waiting area is full! No matching colors available.'); playSound(110, 'sawtooth', 0.3);
            setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 500, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
        }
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
            const now = performance.now();
            // Calculate how many milliseconds past the end of the previous move we are
            const overshot = now - (ant.startTime + ant.duration);
            // Cap the carry-over time to 40ms to prevent huge jumps on lag spikes
            const carryOver = Math.max(0, Math.min(overshot, 40)); 
            const newStartTime = now - carryOver;

            const { id, row, col, color, digit, pathVisited, isExiting } = ant;
            if (digit <= 0 && !isExiting) { finishBlobMove(ant); return; }
            
            if (isExiting) {
                const DEST_ROW = level!.rows - 1;
                const DEST_COL = -1;

                let currentPassedOut = ant.hasPassedOutPad;
                if (row === level!.rows && col === level!.cols && !currentPassedOut) {
                    // Counter decrement check: If it steps on the OUT pad, remove from active count
                    setActiveCounter(c => Math.max(0, c - 1));
                    setPadAnims(prev => ({ ...prev, out: performance.now() }));
                    currentPassedOut = true;
                    
                }

                if (row === DEST_ROW && col === DEST_COL && currentPassedOut) {
                    // Reached the jump point above IN pad! Now we bounce to the reserved slot.
                    const targetWaitingSlot = ant.targetWaitingSlot !== undefined ? ant.targetWaitingSlot : -1;
                    
                    if (targetWaitingSlot !== -1) {
                        const startPos = getAbsoluteCellCenter(row, col);
                        const endPos = getAbsoluteElementCenter('waiting', targetWaitingSlot);
                        setJumpAnims(prev => [...prev, { id: crypto.randomUUID(), startX: startPos.x, startY: startPos.y, endX: endPos.x, endY: endPos.y, startTime: performance.now(), duration: 500, progress: 0, blob: { color, digit }, targetCol: targetWaitingSlot, targetRow: -1, isBounce: true, finalTargetCol: -1, finalTargetRow: -1 }]);
                    }
                    
                    // Remove ant from grid
                    setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
                    return;
                }

                let nextR = row;
                let nextC = col;
                let dir = 'down';

                if (currentPassedOut) {
                    // We are taking a counter-clockwise path around the outer ring
                    const minR = -1; const maxR = level!.rows;
                    const minC = -1; const maxC = level!.cols;
                    
                    if (col === maxC && row > minR) { nextR = row - 1; dir = 'up'; } // Up the right edge
                    else if (row === minR && col > minC) { nextC = col - 1; dir = 'left'; } // Left across the top
                    else if (col === minC && row < DEST_ROW) { nextR = row + 1; dir = 'down'; } // Down the left edge
                } else {
                    // We are trying to reach the OUT pad at (level.rows, level.cols)
                    if (row === level!.rows) {
                        if (col < level!.cols) { nextC = col + 1; dir = 'right'; }
                    } else {
                        // BFS to bottom edge
                        const q = [{ r: row, c: col, path: [] as {r: number, c: number, dir: string}[] }];
                        const visited = new Set([`${row},${col}`]);
                        let foundEscapePath = null;

                        while (q.length > 0) {
                            const curr = q.shift()!;
                            if (curr.r === level!.rows) {
                                foundEscapePath = curr.path;
                                break;
                            }
                            const neighbors = [{ r: curr.r + 1, c: curr.c, dir: 'down' }, { r: curr.r, c: curr.c + 1, dir: 'right' }, { r: curr.r, c: curr.c - 1, dir: 'left' }, { r: curr.r - 1, c: curr.c, dir: 'up' }];
                            for (const n of neighbors) {
                                const key = `${n.r},${n.c}`;
                                if (!visited.has(key)) {
                                    const isBottomEdge = n.r === level!.rows && n.c >= -1 && n.c <= level!.cols;
                                    const isWalkable = isBottomEdge || (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols && grid[n.r][n.c].state === 'path');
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
                            nextR = row + 1; dir = 'down'; // Fallback
                        }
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
                            updates.set(id, { ...ant, startTime: newStartTime, duration: 50, moveProgress: 0 });
                            return; // Skip turn
                        }
                    } else {
                        updates.set(id, { ...ant, startTime: newStartTime, duration: 50, moveProgress: 0 });
                        return; // Skip turn
                    }
                }
                
                claimedTilesThisTick.add(nextKey);
                occupiedTiles.set(nextKey, id);
                occupiedTiles.delete(`${row},${col}`);

                updates.set(id, { ...ant, hasPassedOutPad: currentPassedOut, row: nextR, col: nextC, prevRow: row, prevCol: col, startTime: newStartTime, duration: 120, moveProgress: 0, lastDir: dir, prevDir: ant.lastDir, isEating: false });
                return; // Skip normal eating logic!
            }
            
            const neighbors = [{ r: row + 1, c: col, dir: 'down' }, { r: row, c: col + 1, dir: 'right' }, { r: row, c: col - 1, dir: 'left' }, { r: row - 1, c: col, dir: 'up' }];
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
                
                gridMutations.set(key, { r: move.r, c: move.c, state: 'path', color: grid[move.r][move.c].color });
                
                updates.set(id, { ...ant, row: move.r, col: move.c, prevRow: row, prevCol: col, startTime: newStartTime, duration: 200, moveProgress: 0, digit: digit - 1, lastDir: move.dir, prevDir: ant.lastDir, pathVisited: new Set([...pathVisited, key]), isEating: true });
                playSound(523 + (digit * 10), 'sine', 0.05);
            } else {
                const q = [{r: row, c: col, path: [] as {r: number, c: number, dir: string}[]}];
                const visited = new Set([`${row},${col}`]);
                let foundPath = null;
                
                let bestTarget = { r: -1, c: Infinity }; 

                while (q.length > 0) {
                    const curr = q.shift()!;
                    const cns = [{ r: curr.r + 1, c: curr.c, dir: 'down' }, { r: curr.r, c: curr.c + 1, dir: 'right' }, { r: curr.r, c: curr.c - 1, dir: 'left' }, { r: curr.r - 1, c: curr.c, dir: 'up' }];
                    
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
                        const isInside = n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols;
                        const isOuterRing = n.r === level!.rows && n.c >= -1 && n.c <= level!.cols;
                        if (isInside || isOuterRing) {
                            const key = `${n.r},${n.c}`;
                            if (!visited.has(key)) {
                                if ((isInside && grid[n.r][n.c].state === 'path') || isOuterRing) {
                                    visited.add(key);
                                    q.push({r: n.r, c: n.c, path: [...curr.path, {r: n.r, c: n.c, dir: n.dir}]});
                                }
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
                            updates.set(id, { ...ant, startTime: newStartTime, duration: 50, moveProgress: 0 });
                            return; // The other ant is currently animating/moving. We must wait! Skip this turn!
                        }
                        // If deadlock, we proceed with the move (climb over)!
                    }
                    
                    claimedTilesThisTick.add(nextKey);
                    occupiedTiles.set(nextKey, id);
                    occupiedTiles.delete(`${row},${col}`);

                    updates.set(id, { ...ant, row: next.r, col: next.c, prevRow: row, prevCol: col, startTime: newStartTime, duration: 120, moveProgress: 0, lastDir: next.dir, prevDir: ant.lastDir, pathVisited: new Set([...pathVisited, nextKey]), isEating: false });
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
                        const neighbors = [{ r: curr.r + 1, c: curr.c }, { r: curr.r, c: curr.c + 1 }, { r: curr.r, c: curr.c - 1 }, { r: curr.r - 1, c: curr.c }];
                        for(const n of neighbors) {
                            const isInside = n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols;
                            const isOuterRing = n.r === level!.rows && n.c >= -1 && n.c <= level!.cols;
                            if (isInside || isOuterRing) {
                                const k = `${n.r},${n.c}`;
                                if (!relaxVisited.has(k)) {
                                    relaxVisited.add(k);
                                    if (isInside && grid[n.r][n.c].state === 'colored' && grid[n.r][n.c].color === color) {
                                        pathExistsIfEmpty = true; break;
                                    } else if ((isInside && grid[n.r][n.c].state === 'path') || isOuterRing) {
                                        relaxQ.push({r: n.r, c: n.c});
                                    }
                                }
                            }
                        }
                        if (pathExistsIfEmpty) break;
                    }

                    if (pathExistsIfEmpty) {
                        // We are just stuck in traffic! Wait (skip turn).
                        updates.set(id, { ...ant, startTime: newStartTime, duration: 50, moveProgress: 0 });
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
            const newDying: DyingTile[] = [];
            gridMutations.forEach(mut => {
                newDying.push({ id: crypto.randomUUID(), r: mut.r, c: mut.c, color: mut.color, startTime: performance.now(), duration: 200 });
            });
            setDyingTiles(prev => [...prev.filter(dt => performance.now() - dt.startTime < 1000), ...newDying]);
            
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

    }, 5); // Tighter tick delay for ultra-smooth continuous pathing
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
      
      // Translate the origin so the grid is centered, with 1.5 cell border for padding
      ctx.translate((CELL_SIZE + GRID_GAP) * 1.5, (CELL_SIZE + GRID_GAP) * 1.5);

      // Draw the U-shaped Path connecting IN to OUT (Left, Top, Right sides)
      const offset = GRID_GAP / 2 + 10;
      
      // Calculate center lines for the path (aligning with IN and OUT pads)
      const inCx = -1 * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const outCx = level.cols * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      
      const pathLeft = inCx;
      const pathRight = outCx;
      const pathTop = -1 * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const pathBottomLeftY = (level.rows - 1) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const pathBottomRightY = level.rows * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      
      const cornerRadius = 40;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1. Draw thick, soft road base
      ctx.beginPath();
      ctx.moveTo(pathLeft, pathBottomLeftY); // Start above IN pad
      ctx.lineTo(pathLeft, pathTop + cornerRadius); // Up the left side
      ctx.arcTo(pathLeft, pathTop, pathLeft + cornerRadius, pathTop, cornerRadius); // Top-left corner
      ctx.lineTo(pathRight - cornerRadius, pathTop); // Across the top
      ctx.arcTo(pathRight, pathTop, pathRight, pathTop + cornerRadius, cornerRadius); // Top-right corner
      ctx.lineTo(pathRight, pathBottomRightY); // Down encompassing OUT pad
      
      ctx.lineWidth = CELL_SIZE; // Width of an ant path
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)'; // Soft grey runway base
      ctx.stroke();

      // 2. Draw outer edges of the path (like curbs)
      ctx.lineWidth = CELL_SIZE + 4;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)'; // Darker faint edge
      ctx.stroke();
      
      // Restore path to draw inner details
      ctx.beginPath();
      ctx.moveTo(pathLeft, pathBottomLeftY);
      ctx.lineTo(pathLeft, pathTop + cornerRadius);
      ctx.arcTo(pathLeft, pathTop, pathLeft + cornerRadius, pathTop, cornerRadius);
      ctx.lineTo(pathRight - cornerRadius, pathTop);
      ctx.arcTo(pathRight, pathTop, pathRight, pathTop + cornerRadius, cornerRadius);
      ctx.lineTo(pathRight, pathBottomRightY);

      // 3. (Dashed center line removed per user request)

      grid.forEach((rowTiles, r) => {
        rowTiles.forEach((tile, c) => {
          const px = c * (CELL_SIZE + GRID_GAP);
          const py = r * (CELL_SIZE + GRID_GAP);
          const radius = 12;
          if (tile.state === 'colored') { 
              ctx.fillStyle = tile.color; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
              ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE/2, {tl: radius, tr: radius, bl: 0, br: 0}); ctx.fill();
          } else if (tile.state === 'empty') { /* Blank slots are completely transparent */ } else if (tile.state === 'neutral') {
              ctx.fillStyle = '#808080'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
          } else { /* Eaten tiles are transparent, draw nothing */ }
        });
      });

      // Draw Entry (IN) pad
      if (level) {
          const entryPx = -1 * (CELL_SIZE + GRID_GAP);
          const entryPy = level.rows * (CELL_SIZE + GRID_GAP);
          const exitPx = level.cols * (CELL_SIZE + GRID_GAP);
          const exitPy = level.rows * (CELL_SIZE + GRID_GAP);
          const radius = 12;
          
          // IN Pad (Deployment Zone)
          const inPx = -1 * (CELL_SIZE + GRID_GAP);
          const inPy = level.rows * (CELL_SIZE + GRID_GAP);
          const inCx = inPx + CELL_SIZE / 2;
          const inCy = inPy + CELL_SIZE / 2;
          
          // Animate IN pad
          const now = performance.now();
          const inAnimProgress = Math.min((now - padAnims.in) / 300, 1);
          const inPulse = inAnimProgress < 1 ? Math.sin(inAnimProgress * Math.PI) : 0;
          const inRadius = (CELL_SIZE / 2 - 2) + (inPulse * 4);
          
          if (inPulse > 0) {
             ctx.beginPath();
             ctx.arc(inCx, inCy, inRadius + 4, 0, Math.PI * 2);
             ctx.fillStyle = `rgba(74, 222, 128, ${0.3 * (1 - inAnimProgress)})`; // expanding green halo
             ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(inCx, inCy, inRadius, 0, Math.PI * 2);
          ctx.fillStyle = inPulse > 0 ? 'rgba(74, 222, 128, 0.4)' : 'rgba(74, 222, 128, 0.15)'; // Faint green fill, gets brighter
          ctx.fill();
          ctx.lineWidth = 2 + (inPulse * 2);
          ctx.strokeStyle = '#4ade80';
          ctx.stroke(); // Solid line
          
          ctx.lineWidth = 4 + inPulse;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(inCx - 6, inCy);
          ctx.lineTo(inCx + 8, inCy);
          ctx.lineTo(inCx + 2, inCy - 6);
          ctx.moveTo(inCx + 8, inCy);
          ctx.lineTo(inCx + 2, inCy + 6);
          ctx.strokeStyle = '#16a34a';
          ctx.stroke();

          // OUT Pad (Evacuation Zone)
          const outPx = level.cols * (CELL_SIZE + GRID_GAP);
          const outPy = level.rows * (CELL_SIZE + GRID_GAP);
          const outCx = outPx + CELL_SIZE / 2;
          const outCy = outPy + CELL_SIZE / 2;
          
          // Animate OUT pad
          const outAnimProgress = Math.min((now - padAnims.out) / 300, 1);
          const outPulse = outAnimProgress < 1 ? Math.sin(outAnimProgress * Math.PI) : 0;
          const outRadius = (CELL_SIZE / 2 - 2) + (outPulse * 4);

          if (outPulse > 0) {
             ctx.beginPath();
             ctx.arc(outCx, outCy, outRadius + 4, 0, Math.PI * 2);
             ctx.fillStyle = `rgba(248, 113, 113, ${0.3 * (1 - outAnimProgress)})`; // expanding red halo
             ctx.fill();
          }
          
          ctx.beginPath();
          ctx.arc(outCx, outCy, outRadius, 0, Math.PI * 2);
          ctx.fillStyle = outPulse > 0 ? 'rgba(248, 113, 113, 0.4)' : 'rgba(248, 113, 113, 0.15)'; // Faint red fill, gets brighter
          ctx.fill();
          ctx.lineWidth = 2 + (outPulse * 2);
          ctx.strokeStyle = '#f87171';
          ctx.stroke(); // Solid line
          
          ctx.lineWidth = 4 + outPulse;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(outCx, outCy + 6);
          ctx.lineTo(outCx, outCy - 8);
          ctx.lineTo(outCx - 6, outCy - 2);
          ctx.moveTo(outCx, outCy - 8);
          ctx.lineTo(outCx + 6, outCy - 2);
          ctx.strokeStyle = '#dc2626';
          ctx.stroke(); // Solid linectx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(outCx, outCy + 6);
          ctx.lineTo(outCx, outCy - 8);
          ctx.lineTo(outCx - 6, outCy - 2);
          ctx.moveTo(outCx, outCy - 8);
          ctx.lineTo(outCx + 6, outCy - 2);
          ctx.strokeStyle = '#dc2626';
          ctx.stroke();
      }
      
      // Draw dying tiles
      dyingTiles.forEach(dt => {
          const now = performance.now();
          const p = Math.min((now - dt.startTime) / dt.duration, 1);
          if (p >= 1) return;
          
          const px = dt.c * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
          const py = dt.r * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
          const radius = 12;
          
          // Animation curves: expand slightly then shrink, quadratic rotation
          let scaleAnim = 1;
          if (p < 0.3) {
             // Expand by 20% in the first 30% of the animation
             scaleAnim = 1 + Math.sin((p / 0.3) * (Math.PI / 2)) * 0.2;
          } else {
             // Shrink rapidly from 1.2 to 0
             const shrinkP = (p - 0.3) / 0.7;
             scaleAnim = 1.2 * (1 - Math.pow(shrinkP, 3));
          }
          const rotationAnim = Math.pow(p, 2) * (Math.PI / 4); // 45 degree twist
          
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rotationAnim);
          ctx.scale(scaleAnim, scaleAnim);
          
          ctx.fillStyle = dt.color; 
          ctx.beginPath(); 
          ctx.roundRect(-CELL_SIZE/2, -CELL_SIZE/2, CELL_SIZE, CELL_SIZE, radius); 
          ctx.fill();
          
          ctx.fillStyle = 'rgba(255,255,255,0.2)'; 
          ctx.beginPath(); 
          ctx.roundRect(-CELL_SIZE/2, -CELL_SIZE/2, CELL_SIZE, CELL_SIZE/2, {tl: radius, tr: radius, bl: 0, br: 0}); 
          ctx.fill();
          
          ctx.restore();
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

        // Speed up the turn by applying an ease-out curve (completes most of the turn early)
        const turnProgress = 1 - Math.pow(1 - smoothMoveProgress, 4); // Quartic ease-out for very snappy turns
        const rotation = prevRotation + (targetRotation - prevRotation) * turnProgress;
        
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
            // Walk effect (smooth glide)
            scaleMultiplier = 1;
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
  }, [grid, activeBlobs, level, status, jumpAnims, scale, dyingTiles, padAnims]);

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
    <div className="fixed inset-0 bg-[#eff6ff] text-slate-800 font-sans flex flex-col items-center p-4 select-none overflow-hidden touch-manipulation pb-6">
      <header className="w-full max-w-md flex justify-between items-center mb-2 mt-2 shrink-0">
        <button onClick={() => setStatus('level_select')} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-600 hover:bg-slate-50 transition-colors">
            <List size={20} />
        </button>
        <div className="flex flex-col items-center">
          <h1 className="text-xl font-black text-slate-800 tracking-tight leading-none">Level {currentLevelNumber}</h1>
          
        </div>
        <button onClick={() => initLevel(currentLevelNumber)} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-blue-500 hover:bg-blue-50 transition-colors">
            <RotateCcw size={18} />
        </button>
      </header>

      {jumpAnims.map(anim => (
        <div key={anim.id} className="fixed inset-0 pointer-events-none" style={{ zIndex: 9999 }}>
            <motion.div style={{ position: 'absolute', left: 0, top: 0, x: anim.startX + (anim.endX - anim.startX) * anim.progress - 23, y: anim.startY + (anim.endY - anim.startY) * anim.progress - Math.sin(anim.progress * Math.PI) * 100 - 30, scale: 1.0 - (anim.progress * 0.25) + (Math.sin(anim.progress * Math.PI) * 0.3) }}>
                <AntSVG color={anim.blob.color} digit={anim.blob.digit} scale={1} />
            </motion.div>
        </div>
      ))}

      <div className="flex-1 flex flex-col items-center w-full max-w-md justify-center min-h-0 relative shrink-0" ref={containerRef}>
        <div className="relative flex flex-col items-center justify-center z-0 w-full h-full">
          {/* We set the canvas logical dimensions based on scale, so the browser lays it out properly centered */}
          <canvas 
             ref={canvasRef} 
             width={(level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP + 3 * (CELL_SIZE + GRID_GAP)) * scale} 
             height={(level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP + 3 * (CELL_SIZE + GRID_GAP)) * scale} 
             className="touch-none z-10" 
             style={{ position: 'relative', zIndex: 10, overflow: 'visible' }} 
          />
        </div>
      </div>

            <div className="w-full max-w-md flex justify-center z-10 relative mt-4 mb-1">
         <span className={`text-[12px] font-black tracking-[0.2em] drop-shadow-sm ${activeCounter >= MAX_SIMULTANEOUS_ANTS ? 'text-red-400' : 'text-blue-400'} transition-colors duration-300 z-20 opacity-80`}>
            {activeCounter} / {MAX_SIMULTANEOUS_ANTS}
         </span>
      </div>
      
      <div className="w-full max-w-md bg-white/60 backdrop-blur-md p-2 sm:p-3 rounded-[1.25rem] sm:rounded-[1.5rem] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0">
         <div className="flex gap-2 sm:gap-[8px] justify-center w-max min-w-full px-2">
          {Array.from({ length: MAX_WAITING_SLOTS }).map((_, idx) => {
            const blob = waitingSlots[idx];
            const isJumping = jumpAnims.some(a => a.isBounce && a.targetCol === idx);
            return (
              <div key={idx} className="flex flex-col items-center relative flex-shrink-0">
                  <motion.button ref={el => waitingRefs.current[idx] = el} whileTap={blob && !isJumping ? { scale: 0.95 } : {}} onClick={() => handleWaitingSlotSelect(idx)} disabled={!blob} className={`w-[52px] h-[54px] sm:w-[60px] sm:h-[60px] rounded-[12px] sm:rounded-[16px] bg-slate-100 shadow-inner flex items-center justify-center overflow-hidden transition-all ${blob ? 'cursor-pointer hover:brightness-105 ring-2 ring-blue-300' : 'cursor-default'}`}>
                    {blob && !isJumping ? <AntSVG color={blob.color} digit={blob.digit} scale={0.75} isIdle={true} /> : <div className="w-full h-full rounded-xl m-1 flex items-center justify-center bg-transparent"></div>}
                  </motion.button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="w-full max-w-md flex gap-4 sm:gap-6 justify-center z-0 relative shrink-0 h-[109px] sm:h-[114px] overflow-hidden items-start px-2 mt-1">
        {queues.map((queue, qIdx) => (
            <div key={qIdx} className="flex flex-col gap-0 items-center" ref={el => { if(el) queueRefs.current[qIdx] = el }}>
              {queue.map((blob, bIdx) => {
                const isJumping = bIdx === 0 && jumpAnims.some(a => !a.isBounce && selectedBlob?.source === 'queue' && selectedBlob.index === qIdx);
                return (
                    <motion.button layout="position" transition={{ type: "spring", stiffness: 400, damping: 30 }}  key={blob.id || `${qIdx}-${bIdx}`} whileTap={bIdx === 0 && !isJumping ? { scale: 0.95 } : {}} onClick={() => bIdx === 0 && handleQueueClick(qIdx)} disabled={bIdx !== 0 || (activeCounter >= MAX_SIMULTANEOUS_ANTS)} className={`flex items-center justify-center transition-all ${bIdx === 0 ? 'cursor-pointer hover:brightness-110 drop-shadow-md z-10' : 'opacity-60 scale-95 pointer-events-none -mt-4 z-0'} ${bIdx === 0 && activeCounter >= MAX_SIMULTANEOUS_ANTS ? 'opacity-40 grayscale cursor-not-allowed' : ''}`} >
                      {!isJumping && <AntSVG color={blob.color} digit={blob.digit} scale={0.75} isIdle={true} />}
                    </motion.button>
                );
              })}
              {queue.length === 0 && <div style={{ width: '46px', height: '60px' }} className="flex items-center justify-center"></div>}
            </div>
        ))}
      </div>
            {/* Power-ups Section */}
      <div className="w-full max-w-md bg-white/90 backdrop-blur-md p-3 sm:p-4 rounded-[1.5rem] sm:rounded-[2rem] shadow-sm border border-white flex justify-center gap-3 sm:gap-4 mt-auto mb-2 z-0 relative shrink-0">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex flex-col items-center">
            <button disabled className="w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] bg-slate-100 rounded-2xl shadow-inner flex flex-col items-center justify-center text-slate-400 relative overflow-hidden opacity-80 cursor-not-allowed">
              <Lock size={20} strokeWidth={2.5} className="text-slate-400/80 mb-0.5" />
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Locked</span>
            </button>
          </div>
        ))}
      </div>

      

      <GameOverlay 
        status={status} 
        lossReason={lossReason} 
        onNextLevel={() => { const next = currentLevelNumber + 1; initLevel(next); }} 
        onRestart={() => initLevel(currentLevelNumber)} 
        onHome={() => setStatus("start_screen")} 
        coinsEarned={50 + (currentLevelNumber * 5)} 
        level={level} 
      />
      
    </div>
  );
}
