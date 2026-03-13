import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Tile, TileState, Level, GameStatus, Blob, GameMode } from './types';
import { generateLevel } from './generator';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RotateCcw, ChevronRight, Play, Info, ArrowUp, XCircle, Star, Sparkles, ArrowLeft } from 'lucide-react';

const CELL_SIZE = 50;
const GRID_GAP = 4;
const MAX_WAITING_SLOTS = 5;

const playSound = (freq: number, type: OscillatorType = 'sine', duration: number = 0.1) => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration);
  } catch (e) {}
};

// Custom React component for drawing the minimal Ant SVG (no legs/antennae)
const AntSVG = ({ color, digit, className = "", scale = 1, rotation = 0 }: { color: string, digit: number, className?: string, scale?: number, rotation?: number }) => {
    const adjustColor = (col: string, amt: number) => {
        let usePound = false;
        if (col[0] == "#") {
            col = col.slice(1);
            usePound = true;
        }
        let num = parseInt(col, 16);
        let r = (num >> 16) + amt;
        if (r > 255) r = 255;
        else if (r < 0) r = 0;
        let b = ((num >> 8) & 0x00FF) + amt;
        if (b > 255) b = 255;
        else if (b < 0) b = 0;
        let g = (num & 0x0000FF) + amt;
        if (g > 255) g = 255;
        else if (g < 0) g = 0;
        return (usePound ? "#" : "") + (g | (b << 8) | (r << 16)).toString(16).padStart(6, '0');
    };

    const darkColor = adjustColor(color, -30); 
    const outlineColor = "#111827"; 
    const lightColor = adjustColor(color, 50);

    return (
        <div className={`relative flex items-center justify-center ${className}`} style={{ transform: `scale(${scale}) rotate(${rotation}deg)`, transformOrigin: 'center' }}>
            <svg width="46" height="60" viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" style={{filter: 'drop-shadow(0px 3px 2px rgba(0,0,0,0.2))'}}>
                <ellipse cx="50" cy="82" rx="35" ry="32" fill={color} stroke={outlineColor} strokeWidth="4"/>
                <path d="M 20 80 Q 50 95 80 80" stroke={darkColor} strokeWidth="3" fill="none" strokeLinecap="round"/>
                <path d="M 25 96 Q 50 108 75 96" stroke={darkColor} strokeWidth="3" fill="none" strokeLinecap="round"/>
                <ellipse cx="50" cy="65" rx="22" ry="12" fill={lightColor} opacity="0.6"/>
                <ellipse cx="50" cy="35" rx="30" ry="26" fill={color} stroke={outlineColor} strokeWidth="4"/>
                <ellipse cx="50" cy="22" rx="16" ry="8" fill={lightColor} opacity="0.6"/>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center z-10" style={{ transform: `rotate(${-rotation}deg)`, top: '4px' }}>
                <span className="text-white font-black text-[26px] drop-shadow-[0_2px_1px_rgba(0,0,0,0.4)]" style={{ WebkitTextStroke: '2px black', letterSpacing: '-1px' }}>
                    {digit}
                </span>
            </div>
        </div>
    );
};

// Canvas drawing helper for the active ant
const drawAntOnCanvas = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string, digit: number, rotation: number, scaleOverride?: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    const baseScale = 0.29; 
    ctx.scale(baseScale * (scaleOverride || 1), baseScale * (scaleOverride || 1)); 

    const adjustColor = (col: string, amt: number) => {
        let usePound = false;
        if (col[0] == "#") {
            col = col.slice(1);
            usePound = true;
        }
        let num = parseInt(col, 16);
        let r = (num >> 16) + amt;
        if (r > 255) r = 255;
        else if (r < 0) r = 0;
        let b = ((num >> 8) & 0x00FF) + amt;
        if (b > 255) b = 255;
        else if (b < 0) b = 0;
        let g = (num & 0x0000FF) + amt;
        if (g > 255) g = 255;
        else if (g < 0) g = 0;
        return (usePound ? "#" : "") + (g | (b << 8) | (r << 16)).toString(16).padStart(6, '0');
    };

    const darkColor = adjustColor(color, -30);
    const lightColor = adjustColor(color, 50);
    const outlineColor = "#111827";

    ctx.translate(-50, -60);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawEllipse = (cx: number, cy: number, rx: number, ry: number, fill: string, stroke?: string, strokeWidth: number = 4) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = strokeWidth; ctx.stroke(); }
        ctx.fillStyle = fill;
        ctx.fill();
    };

    drawEllipse(50, 82, 35, 32, color, outlineColor);
    ctx.strokeStyle = darkColor; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, 80); ctx.quadraticCurveTo(50, 95, 80, 80); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(25, 96); ctx.quadraticCurveTo(50, 108, 75, 96); ctx.stroke();
    ctx.globalAlpha = 0.6; drawEllipse(50, 65, 22, 12, lightColor); ctx.globalAlpha = 1.0;
    drawEllipse(50, 35, 30, 26, color, outlineColor);
    ctx.globalAlpha = 0.6; drawEllipse(50, 22, 16, 8, lightColor); ctx.globalAlpha = 1.0;

    ctx.restore(); 
    ctx.fillStyle = 'white';
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 1; 
    ctx.font = '900 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textYOffset = 1;
    ctx.strokeText(digit.toString(), 0, textYOffset);
    ctx.fillText(digit.toString(), 0, textYOffset);
};


export default function App() {
  const [currentLevelNumber, setCurrentLevelNumber] = useState(1);
  const [level, setLevel] = useState<Level | null>(null);
  const [grid, setGrid] = useState<Tile[][]>([]);
  const [status, setStatus] = useState<GameStatus>('start_screen');
  const [gameMode, setGameMode] = useState<GameMode>('path');
  const [queues, setQueues] = useState<Blob[][]>([]);
  const [waitingSlots, setWaitingSlots] = useState<Blob[]>([]);
  const [selectedBlob, setSelectedBlob] = useState<{ source: 'queue' | 'waiting'; index: number; blob: Blob } | null>(null);
  const [activeBlob, setActiveBlob] = useState<{ row: number; col: number; color: string; digit: number; lastDir: string | null; pathVisited: Set<string> } | null>(null);
  
  const [jumpAnim, setJumpAnim] = useState<{
      startX: number, startY: number, 
      endX: number, endY: number, 
      progress: number,
      blob: Blob,
      targetCol: number,
      targetRow: number,
      isBounce: boolean,
      finalTargetCol: number, 
      finalTargetRow: number  
  } | null>(null);

  const [collectedStars, setCollectedStars] = useState<number>(0);
  const [totalStars, setTotalStars] = useState<number>(0);
  
  const [queenPos, setQueenPos] = useState<{ row: number; col: number } | null>(null);
  const [winningPath, setWinningPath] = useState<{ row: number; col: number }[]>([]);
  const [queenPathIndex, setQueenPathIndex] = useState(0);
  
  const [showTutorial, setShowTutorial] = useState(true);
  const [gameComplete, setGameComplete] = useState(false);
  const [lossReason, setLossReason] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const queueRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const waitingRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const initLevel = useCallback((lvlNum: number) => {
    const l = generateLevel(lvlNum, Date.now() + lvlNum, gameMode === 'clear');
    
    // ART STYLE OVERRIDE: Soft pastel palette matching the reference screenshot
    const pastelPalette = ['#4ade80', '#f472b6', '#fbbf24', '#60a5fa', '#a855f7', '#2dd4bf'];
    const colorMap = new Map<string, string>();
    let paletteIdx = 0;

    if (l.gridColors) {
      for (let r = 0; r < l.rows; r++) {
        for (let c = 0; c < l.cols; c++) {
          const oldColor = l.gridColors[r][c];
          if (!colorMap.has(oldColor)) {
            colorMap.set(oldColor, pastelPalette[paletteIdx % pastelPalette.length]);
            paletteIdx++;
          }
          l.gridColors[r][c] = colorMap.get(oldColor)!;
        }
      }
    }

    l.queues.forEach(q => {
      q.forEach(blob => {
        if (!colorMap.has(blob.color)) {
          colorMap.set(blob.color, pastelPalette[paletteIdx % pastelPalette.length]);
          paletteIdx++;
        }
        blob.color = colorMap.get(blob.color)!;
      });
    });

    setLevel(l);
    const newGrid: Tile[][] = [];
    let tStars = 0;

    for (let r = 0; r < l.rows; r++) {
      const row: Tile[] = [];
      for (let c = 0; c < l.cols; c++) {
        const isStar = l.stars?.some(s => s.row === r && s.col === c) || false;
        if(isStar) tStars++;
        row.push({
          row: r,
          col: c,
          color: l.gridColors![r][c],
          state: 'colored',
          hasStar: isStar
        });
      }
      newGrid.push(row);
    }
    setGrid(newGrid);
    setQueues(l.queues.map(q => [...q]));
    setWaitingSlots([]);
    setStatus('selecting_blob');
    setSelectedBlob(null);
    setActiveBlob(null);
    setJumpAnim(null);
    setQueenPos(null);
    setWinningPath([]);
    setQueenPathIndex(0);
    setLossReason('');
    setCollectedStars(0);
    setTotalStars(tStars);
  }, [gameMode]);

  useEffect(() => {
    // Only re-initialize when level number changes.
    // 'initLevel' internally depends on 'gameMode'.
  }, [currentLevelNumber, initLevel]);

  const findQueenPath = (gridState: Tile[][]) => {
    if (!level || level.queenCol === undefined) return null;
    
    if (gridState[0][level.queenCol].state !== 'path') return null;

    const queue: { row: number; col: number; path: { row: number; col: number }[] }[] = [
        { row: 0, col: level.queenCol, path: [{ row: 0, col: level.queenCol }] }
    ];
    const visited = new Set<string>();

    while (queue.length > 0) {
      const { row, col, path } = queue.shift()!;
      const key = `${row},${col}`;
      if (visited.has(key)) continue;
      visited.add(key);

      if (row === level.rows - 1) return path;

      const neighbors = [
        { r: row + 1, c: col },
        { r: row - 1, c: col },
        { r: row, c: col + 1 },
        { r: row, c: col - 1 },
      ];

      for (const n of neighbors) {
        if (
          n.r >= 0 && n.r < level.rows &&
          n.c >= 0 && n.c < level.cols &&
          gridState[n.r][n.c].state === 'path'
        ) {
          queue.push({ row: n.r, col: n.c, path: [...path, { row: n.r, col: n.c }] });
        }
      }
    }
    return null;
  };

  
    const findNearestTarget = (color: string) => {
      if(!level) return null;
      let targets: {r: number, c: number, dist: number, entryCol: number}[] = [];
      
      for (let entryCol = 0; entryCol < level.cols; entryCol++) {
          const startR = level.rows - 1;
          
          if (grid[startR][entryCol].state === 'colored' && grid[startR][entryCol].color === color) {
              targets.push({ r: startR, c: entryCol, dist: 0, entryCol: entryCol });
              continue;
          }
          
          if (grid[startR][entryCol].state === 'path') {
              const queue = [{ r: startR, c: entryCol }];
              const visited = new Set([`${startR},${entryCol}`]);
              
              while(queue.length > 0) {
                  const { r, c } = queue.shift();
                  
                  const neighbors = [
                      { nr: r - 1, nc: c },
                      { nr: r, nc: c + 1 },
                      { nr: r, nc: c - 1 },
                      { nr: r + 1, nc: c }
                  ];
                  
                  for (const { nr, nc } of neighbors) {
                      if (nr >= 0 && nr < level.rows && nc >= 0 && nc < level.cols) {
                          const key = `${nr},${nc}`;
                          if (!visited.has(key)) {
                              visited.add(key);
                              if (grid[nr][nc].state === 'colored' && grid[nr][nc].color === color) {
                                  targets.push({ r: nr, c: nc, dist: level.rows - 1 - nr, entryCol: entryCol });
                              } else if (grid[nr][nc].state === 'path') {
                                  queue.push({ r: nr, c: nc });
                              }
                          }
                      }
                  }
              }
          }
      }
      
      if (targets.length === 0) return null;
      targets.sort((a,b) => a.dist - b.dist);
      return targets[0];
  };

  const handleAutoLaunch = (blob: Blob, target: {r: number, c: number, entryCol: number}, source: 'queue' | 'waiting', sourceIdx: number) => {
      const startPos = getAbsoluteElementCenter(source, sourceIdx);
      const endPos = getAbsoluteCellCenter(level!.rows - 1, target.entryCol);

      setJumpAnim({
          startX: startPos.x, startY: startPos.y,
          endX: endPos.x, endY: endPos.y,
          progress: 0,
          blob: blob,
          targetCol: target.entryCol,
          targetRow: level!.rows - 1,
          isBounce: false,
          finalTargetCol: target.entryCol,
          finalTargetRow: level!.rows - 1
      });
      setStatus('jumping');

      if (source === 'queue') {
          const newQueues = [...queues];
          newQueues[sourceIdx] = newQueues[sourceIdx].slice(1);
          setQueues(newQueues);
      } else {
          const newWaitingSlots = [...waitingSlots];
          newWaitingSlots[sourceIdx] = undefined as any;
          setWaitingSlots(newWaitingSlots);
      }

      playSound(440, 'square', 0.1);
  };

    const handleQueueClick = (queueIdx: number) => {
    if ((status !== 'selecting_blob' && status !== 'selecting_column') || queues[queueIdx].length === 0) return;
    const blob = queues[queueIdx][0];
    
    if (gameMode === 'clear') {
        const target = findNearestTarget(blob.color);
        if (target) {
            handleAutoLaunch(blob, target, 'queue', queueIdx);
        } else {
            let targetWaitingSlot = -1;
            const newWaitingSlots = [...waitingSlots];
            for(let i = 0; i < level!.cols; i++) {
                if (!newWaitingSlots[i]) {
                    targetWaitingSlot = i;
                    break;
                }
            }
            
            if (targetWaitingSlot !== -1) {
                const startPos = getAbsoluteElementCenter('queue', queueIdx);
                const endPos = getAbsoluteCellCenter(level!.rows, targetWaitingSlot);

                setJumpAnim({
                    startX: startPos.x, startY: startPos.y,
                    endX: endPos.x, endY: endPos.y + 40,
                    progress: 0,
                    blob: blob,
                    targetCol: targetWaitingSlot,
                    targetRow: -1,
                    isBounce: true,
                    finalTargetCol: -1,
                    finalTargetRow: -1
                });
                setStatus('jumping');
                
                const newQueues = [...queues];
                newQueues[queueIdx] = newQueues[queueIdx].slice(1);
                setQueues(newQueues);
                
                playSound(330, 'sine', 0.1);
            } else {
                setStatus('lost');
                setLossReason('Waiting area is full! No matching colors available.');
                playSound(110, 'sawtooth', 0.3);
            }
        }
        return;
    }

    setSelectedBlob({ source: 'queue', index: queueIdx, blob });
    setStatus('selecting_column');
    playSound(440, 'sine', 0.05);
  };

    const handleWaitingSlotSelect = (slotIdx: number) => {
    if ((status !== 'selecting_blob' && status !== 'selecting_column') || !waitingSlots[slotIdx]) return;
    const blob = waitingSlots[slotIdx];

    if (gameMode === 'clear') {
        const target = findNearestTarget(blob.color);
        if (target) {
            handleAutoLaunch(blob, target, 'waiting', slotIdx);
        } else {
            playSound(220, 'sawtooth', 0.1); // Reject click if no valid target
        }
        return;
    }

    setSelectedBlob({ source: 'waiting', index: slotIdx, blob });
    setStatus('selecting_column');
    playSound(440, 'sine', 0.05);
  };

  const getAccessibleTarget = (col: number, color: string) => {
      if(!level || gameMode === 'clear') return null;
      let startR = -1;
      for(let r = level.rows - 1; r >= 0; r--) {
          if (grid[r][col].state === 'colored') {
              startR = r;
              break;
          }
      }

      if (startR === -1) return null;
      if (grid[startR][col].color === color) return {r: startR, c: col};

      const pathQueue: {r: number, c: number}[] = [];
      const pathVisited = new Set<string>();
      const matchingTargets: {r: number, c: number}[] = [];
      
      for (let r = level.rows - 1; r > startR; r--) {
         pathQueue.push({r, c: col});
         pathVisited.add(`${r},${col}`);
      }

      if (startR === level.rows - 1) return null;
      
      while (pathQueue.length > 0) {
          const {r, c} = pathQueue.shift()!;
          const neighbors = [
              { r: r - 1, c: c }, 
              { r: r, c: c + 1 }, 
              { r: r, c: c - 1 }, 
              { r: r + 1, c: c }  
          ];
          
          for(const n of neighbors) {
              if (n.r >= 0 && n.r < level.rows && n.c >= 0 && n.c < level.cols) {
                  const key = `${n.r},${n.c}`;
                  if (!pathVisited.has(key)) {
                      pathVisited.add(key);
                      if (grid[n.r][n.c].state === 'path') {
                          pathQueue.push({r: n.r, c: n.c});
                      } else if (grid[n.r][n.c].state === 'colored' && grid[n.r][n.c].color === color) {
                          matchingTargets.push({r: n.r, c: n.c});
                      }
                  }
              }
          }
      }
      
      if (matchingTargets.length > 0) {
          matchingTargets.sort((a, b) => {
             if (a.r !== b.r) return a.r - b.r;
             return b.c - a.c;
          });
          return matchingTargets[0];
      }
      return null;
  };

  const getAbsoluteElementCenter = (source: 'queue' | 'waiting', index: number) => {
      let el: HTMLElement | null = null;
      if (source === 'queue') el = queueRefs.current[index];
      else el = waitingRefs.current[index];
      if (!el) return {x: 0, y: 0};
      const rect = el.getBoundingClientRect();
      return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2
      };
  };

  const getAbsoluteCellCenter = (r: number, c: number) => {
      const canvasRect = canvasRef.current?.getBoundingClientRect();
      if(!canvasRect) return {x: 0, y: 0};
      return {
          x: canvasRect.left + c * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2,
          y: canvasRect.top + r * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2
      };
  };

  const handleColumnSelect = (col: number) => {
      if (status !== 'selecting_column' || !selectedBlob || !level || gameMode === 'clear') return;

      const target = getAccessibleTarget(col, selectedBlob.blob.color);
      const startPos = getAbsoluteElementCenter(selectedBlob.source, selectedBlob.index);

      if (!target) {
          let targetWaitingSlot = col;
          const newWaitingSlots = [...waitingSlots];
          
          if (selectedBlob.source === 'waiting') {
              newWaitingSlots[selectedBlob.index] = undefined as any;
          }

          if (!newWaitingSlots[col] || (selectedBlob.source === 'waiting' && selectedBlob.index === col)) {
             targetWaitingSlot = col;
          } else {
             let placed = false;
             for(let i = 0; i < level.cols; i++) {
                 if (!newWaitingSlots[i]) {
                     targetWaitingSlot = i;
                     placed = true;
                     break;
                 }
             }
             if (!placed) {
                 playSound(220, 'sawtooth', 0.1);
                 setStatus('selecting_blob');
                 setSelectedBlob(null);
                 return;
             }
          }

          const endPos = getAbsoluteCellCenter(level.rows, targetWaitingSlot);

          setJumpAnim({
              startX: startPos.x, startY: startPos.y,
              endX: endPos.x, endY: endPos.y + 40,
              progress: 0,
              blob: selectedBlob.blob,
              targetCol: targetWaitingSlot,
              targetRow: -1,
              isBounce: true,
              finalTargetCol: -1,
              finalTargetRow: -1
          });
          setStatus('jumping');
          
          if (selectedBlob.source === 'queue') {
              const newQueues = [...queues];
              newQueues[selectedBlob.index] = newQueues[selectedBlob.index].slice(1);
              setQueues(newQueues);
          } else {
               setWaitingSlots(newWaitingSlots);
          }

          playSound(330, 'sine', 0.1);
          return;
      }

      const endPos = getAbsoluteCellCenter(level.rows - 1, col);

      setJumpAnim({
          startX: startPos.x, startY: startPos.y,
          endX: endPos.x, endY: endPos.y,
          progress: 0,
          blob: selectedBlob.blob,
          targetCol: col,
          targetRow: level.rows - 1, 
          isBounce: false,
          finalTargetCol: target.c,  
          finalTargetRow: target.r   
      });
      setStatus('jumping');

      if (selectedBlob.source === 'queue') {
          const newQueues = [...queues];
          newQueues[selectedBlob.index] = newQueues[selectedBlob.index].slice(1);
          setQueues(newQueues);
      } else {
          const newWaitingSlots = [...waitingSlots];
          newWaitingSlots[selectedBlob.index] = undefined as any;
          setWaitingSlots(newWaitingSlots);
      }

      playSound(440, 'square', 0.1);
  };

  useEffect(() => {
      if (status !== 'jumping' || !jumpAnim) return;
      let frameId: number;
      const startTime = performance.now();
      const duration = 500;

      const animate = (time: number) => {
          const elapsed = time - startTime;
          let p = elapsed / duration;
          if (p > 1) p = 1;
          const easeProgress = p * (2 - p);
          
          setJumpAnim(prev => prev ? { ...prev, progress: easeProgress } : null);

          if (p < 1) {
              frameId = requestAnimationFrame(animate);
          } else {
              const { isBounce, targetCol, targetRow, finalTargetCol, finalTargetRow, blob } = jumpAnim;
              if (isBounce) {
                  const newWaitingSlots = [...waitingSlots];
                  newWaitingSlots[targetCol] = blob;
                  setWaitingSlots(newWaitingSlots);
                  playSound(220, 'sawtooth', 0.1);
                  setStatus('selecting_blob');
                  setSelectedBlob(null);
                  setJumpAnim(null);
              } else {
                  const newGrid = [...grid];
                  let starGained = false;
                  
                                    if (targetRow === finalTargetRow && targetCol === finalTargetCol) {
                      if(newGrid[targetRow][targetCol].hasStar) {
                          newGrid[targetRow][targetCol].hasStar = false;
                          starGained = true;
                          setCollectedStars(prev => prev + 1);
                          playSound(880, 'square', 0.2);
                      }
                      // Deduct only if landing on a colored tile
                      const wasColored = newGrid[targetRow][targetCol].state === 'colored';
                      newGrid[targetRow][targetCol] = { ...newGrid[targetRow][targetCol], state: 'path' };
                      setGrid(newGrid);
                      setActiveBlob({ 
                          row: targetRow, 
                          col: targetCol, 
                          color: blob.color, 
                          digit: wasColored ? blob.digit - 1 : blob.digit, 
                          lastDir: 'up', 
                          pathVisited: new Set([`${targetRow},${targetCol}`]) 
                      });
                      if(!starGained) playSound(523, 'sine', 0.1);
                  } else {
                      setActiveBlob({ 
                          row: targetRow, 
                          col: targetCol, 
                          color: blob.color, 
                          digit: blob.digit, 
                          lastDir: 'up', 
                          pathVisited: new Set([`${targetRow},${targetCol}`]) 
                      });
                  }

                  setSelectedBlob(null);
                  setJumpAnim(null);
                  setStatus('moving');
              }
          }
      };

      frameId = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(frameId);
  }, [status]); 

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (status !== 'selecting_column' || !canvasRef.current || !level || gameMode === 'clear') return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const row = Math.floor(y / (CELL_SIZE + GRID_GAP));
    const col = Math.floor(x / (CELL_SIZE + GRID_GAP));
    if (row === level.rows - 1 && col >= 0 && col < level.cols) {
        handleColumnSelect(col);
    }
  };

  useEffect(() => {
    if (status !== 'moving' || !activeBlob || !level) return;
    const moveTimer = setTimeout(() => {
      const { row, col, color, digit, pathVisited } = activeBlob;
      if (digit <= 0) { finishBlobMove(false); return; }

      const neighbors = [
        { r: row - 1, c: col, dir: 'up' },
        { r: row, c: col + 1, dir: 'right' },
        { r: row, c: col - 1, dir: 'left' },
        { r: row + 1, c: col, dir: 'down' },
      ];
      
      const validMoves = neighbors.filter(n => 
        n.r >= 0 && n.r < level.rows && n.c >= 0 && n.c < level.cols &&
        grid[n.r][n.c].color === color && grid[n.r][n.c].state === 'colored'
      );

      if (validMoves.length > 0) {
        const priority = ['up', 'right', 'left', 'down'];
        let move = null;
        for (const pDir of priority) {
          const found = validMoves.find(m => m.dir === pDir);
          if (found) { move = found; break; }
        }
        if (!move) move = validMoves[0];

        const newGrid = [...grid];
        let starGained = false;
        if(newGrid[move.r][move.c].hasStar) {
            newGrid[move.r][move.c].hasStar = false;
            starGained = true;
            setCollectedStars(prev => prev + 1);
            playSound(880, 'square', 0.2);
        }
        newGrid[move.r][move.c] = { ...newGrid[move.r][move.c], state: 'path' };
        setGrid(newGrid);
        
        const newVisited = new Set(pathVisited);
        newVisited.add(`${move.r},${move.c}`);

        setActiveBlob({ row: move.r, col: move.c, color, digit: digit - 1, lastDir: move.dir, pathVisited: newVisited });
        if(!starGained) playSound(523 + (digit * 10), 'sine', 0.05);
      } else {
        const pathQueue = [{r: row, c: col, path: [] as {r: number, c: number, dir: string}[]}];
        const searchVisited = new Set([`${row},${col}`]);
        let foundPath = null;
        let bestTarget = {r: Infinity, c: -1}; 

        while (pathQueue.length > 0) {
            const current = pathQueue.shift()!;
            
            const currentNeighbors = [
                { r: current.r - 1, c: current.c, dir: 'up' },
                { r: current.r, c: current.c + 1, dir: 'right' },
                { r: current.r, c: current.c - 1, dir: 'left' },
                { r: current.r + 1, c: current.c, dir: 'down' }
            ];

            const eatableNeighbors = currentNeighbors.filter(n => 
                n.r >= 0 && n.r < level.rows && n.c >= 0 && n.c < level.cols &&
                grid[n.r][n.c].color === color && grid[n.r][n.c].state === 'colored'
            );

            if (eatableNeighbors.length > 0 && current.path.length > 0) {
                eatableNeighbors.sort((a, b) => a.r - b.r);
                const localBestTarget = eatableNeighbors[0];
                
                if (localBestTarget.r < bestTarget.r) {
                    bestTarget = localBestTarget;
                    foundPath = current.path;
                }
            }

            for (const n of currentNeighbors) {
                if (n.r >= 0 && n.r < level.rows && n.c >= 0 && n.c < level.cols) {
                    const key = `${n.r},${n.c}`;
                    if (!searchVisited.has(key) && grid[n.r][n.c].state === 'path' && !pathVisited.has(key)) {
                        searchVisited.add(key);
                        pathQueue.push({r: n.r, c: n.c, path: [...current.path, {r: n.r, c: n.c, dir: n.dir}]});
                    }
                }
            }
        }

        if (foundPath && foundPath.length > 0) {
            const nextStep = foundPath[0];
            const newVisited = new Set(pathVisited);
            newVisited.add(`${nextStep.r},${nextStep.c}`);
            setActiveBlob({ row: nextStep.r, col: nextStep.c, color, digit: digit, lastDir: nextStep.dir, pathVisited: newVisited });
            playSound(300, 'sine', 0.05); 
        } else {
             finishBlobMove(true);
        }
      }
    }, 200);
    return () => clearTimeout(moveTimer);
  }, [status, activeBlob, grid, level]);

  const finishBlobMove = (isStuck: boolean) => {
    if (!activeBlob) return;
    
    if (gameMode === 'clear') {
        let isClear = true;
        for(let r=0; r<grid.length; r++) {
            for(let c=0; c<grid[r].length; c++) {
                if (grid[r][c].state === 'colored') {
                    isClear = false;
                    break;
                }
            }
        }
        if (isClear) {
            setStatus('won');
            playSound(523.25, 'square', 0.1);
            setTimeout(() => playSound(659.25, 'square', 0.1), 100);
            setTimeout(() => playSound(783.99, 'square', 0.2), 200);
            return;
        }
    } else {
        const qPath = findQueenPath(grid);
        if (qPath && collectedStars === totalStars) {
          setWinningPath(qPath); setStatus('animating'); setQueenPos(qPath[0]); setQueenPathIndex(0); return;
        }
    }
    
    if (activeBlob.digit > 0) {
      const finishedBlob: Blob = { color: activeBlob.color, digit: activeBlob.digit };
      const newWaitingSlots = [...waitingSlots];
      if (!newWaitingSlots[activeBlob.col]) { newWaitingSlots[activeBlob.col] = finishedBlob; } 
      else {
          let placed = false;
          for(let i = 0; i < level!.cols; i++) {
              if(!newWaitingSlots[i]) { newWaitingSlots[i] = finishedBlob; placed = true; break; }
          }
          if(!placed) {
              setStatus('lost'); setLossReason('Waiting area is full! Nowhere to place the stuck ant.'); playSound(110, 'sawtooth', 0.3); return;
          }
      }
      setWaitingSlots(newWaitingSlots);
    }
    setActiveBlob(null);
    setStatus('selecting_blob');
  };

  useEffect(() => {
    if (status === 'selecting_blob' && level) {
      const allQueuesEmpty = queues.every(q => q.length === 0);
      const noWaitingBlobs = waitingSlots.every(w => w === undefined);
      
      if (allQueuesEmpty && noWaitingBlobs) {
        if (gameMode === 'clear') {
            setStatus('lost'); setLossReason('Out of ants! Did not clear the board.'); playSound(110, 'sawtooth', 0.3); return;
        } else {
            setStatus('lost'); setLossReason(collectedStars < totalStars ? 'Out of ants! Did not collect all stars.' : 'Out of ants! Did not reach the top.'); playSound(110, 'sawtooth', 0.3); return;
        }
      }
      
            let possibleValidPath = false;
      const checkBlobs: Blob[] = [];
      queues.forEach(q => { if(q.length > 0) checkBlobs.push(q[0]); });
      waitingSlots.forEach(w => { if(w !== undefined) checkBlobs.push(w); });
      
      let openWaitingSlots = 0;
      if (gameMode === 'clear') {
          for(let i = 0; i < level.cols; i++) {
              if (!waitingSlots[i]) openWaitingSlots++;
          }
      }
      
      if (gameMode === 'clear') {
          for(const blob of checkBlobs) {
              if (findNearestTarget(blob.color)) { possibleValidPath = true; break; }
          }
          // If we have open waiting slots and items in the queue, we can still move items to waiting
          if (!possibleValidPath && openWaitingSlots > 0 && queues.some(q => q.length > 0)) {
              possibleValidPath = true; 
          }
      } else {
          for(const blob of checkBlobs) {
              for(let c=0; c < level.cols; c++) {
                  if (getAccessibleTarget(c, blob.color)) { possibleValidPath = true; break; }
              }
              if(possibleValidPath) break;
          }
      }
      
      if (!possibleValidPath) {
        setStatus('lost'); setLossReason('No valid colors left to match your remaining ants!'); playSound(110, 'sawtooth', 0.3);
      }
    }
  }, [status, queues, waitingSlots, level, grid, collectedStars, totalStars, gameMode]);

  useEffect(() => {
    if (status !== 'animating' || !queenPos || winningPath.length === 0) return;
    const timer = setTimeout(() => {
      if (queenPathIndex < winningPath.length - 1) {
        const nextIndex = queenPathIndex + 1;
        setQueenPathIndex(nextIndex); setQueenPos(winningPath[nextIndex]); playSound(220 + (nextIndex * 20), 'sine', 0.05);
      } else {
        setStatus('won'); playSound(523.25, 'square', 0.1);
        setTimeout(() => playSound(659.25, 'square', 0.1), 100);
        setTimeout(() => playSound(783.99, 'square', 0.2), 200);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [status, queenPathIndex, winningPath, queenPos]);

  const nextLevel = useCallback(() => setCurrentLevelNumber(prev => prev + 1), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !level) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      grid.forEach((rowTiles, r) => {
        rowTiles.forEach((tile, c) => {
          const px = c * (CELL_SIZE + GRID_GAP);
          const py = r * (CELL_SIZE + GRID_GAP);
          const radius = 12; // matching the soft pastel rounded look

          if (tile.state === 'colored') { 
              ctx.fillStyle = tile.color; 
              ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
              
              // Top highlight for the soft jelly look
              ctx.fillStyle = 'rgba(255,255,255,0.2)';
              ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE/2, {tl: radius, tr: radius, bl: 0, br: 0}); ctx.fill();
          } else { 
              // Soft pastel blue for empty path matching background
              ctx.fillStyle = '#dbeafe'; 
              ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
          }

          if (gameMode !== 'clear' && r === 0 && c === level.queenCol) {
              const cx = px + CELL_SIZE / 2; 
              const cy = py + CELL_SIZE / 2;
              
              ctx.fillStyle = 'rgba(251, 191, 36, 0.3)'; 
              ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
              
              ctx.fillStyle = '#fbbf24'; 
              ctx.font = '24px Arial';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('👑', cx, cy - 2); 
          }

          if (status === 'selecting_column' && r === level.rows - 1 && gameMode !== 'clear') {
              ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'; ctx.fill();
              ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 2; ctx.stroke();
              ctx.fillStyle = 'white'; ctx.beginPath();
              const arrowY = py + CELL_SIZE/2 + (Math.sin(Date.now() / 200) * 3);
              ctx.moveTo(px + CELL_SIZE/2 - 8, arrowY); ctx.lineTo(px + CELL_SIZE/2 + 8, arrowY); ctx.lineTo(px + CELL_SIZE/2, arrowY - 10); ctx.fill();
          }

          if (gameMode !== 'clear' && tile.hasStar) {
              const cx = px + CELL_SIZE / 2; const cy = py + CELL_SIZE / 2;
              const spikes = 5; const outerRadius = CELL_SIZE * 0.3; const innerRadius = CELL_SIZE * 0.15;
              ctx.beginPath(); let rot = Math.PI / 2 * 3; let x = cx; let y = cy; const step = Math.PI / spikes;
              ctx.moveTo(cx, cy - outerRadius)
              for(let i=0; i<spikes; i++){
                x = cx + Math.cos(rot) * outerRadius; y = cy + Math.sin(rot) * outerRadius; ctx.lineTo(x,y); rot += step;
                x = cx + Math.cos(rot) * innerRadius; y = cy + Math.sin(rot) * innerRadius; ctx.lineTo(x,y); rot += step;
              }
              ctx.lineTo(cx, cy - outerRadius); ctx.closePath();
              ctx.lineWidth = 2; ctx.strokeStyle = '#fbbf24'; ctx.stroke(); ctx.fillStyle = '#fef08a'; ctx.fill();
          }
        });
      });

      if (activeBlob && status !== 'jumping') {
        const bx = activeBlob.col * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const by = activeBlob.row * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        let rotation = 0;
        if (activeBlob.lastDir === 'right') rotation = Math.PI / 2;
        else if (activeBlob.lastDir === 'down') rotation = Math.PI;
        else if (activeBlob.lastDir === 'left') rotation = -Math.PI / 2;
        
        drawAntOnCanvas(ctx, bx, by, activeBlob.color, activeBlob.digit, rotation);
      }

      if (gameMode !== 'clear' && queenPos) {
        const qx = queenPos.col * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2; const qy = queenPos.row * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(qx, qy, CELL_SIZE / 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000'; ctx.font = '20px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👑', qx, qy);
      }
    };
    render();
    let animationId: number;
    if(status === 'selecting_column' || status === 'jumping') {
        const loop = () => { render(); animationId = requestAnimationFrame(loop); }; loop();
    }
    return () => cancelAnimationFrame(animationId);
  }, [grid, activeBlob, queenPos, level, status, selectedBlob, jumpAnim, gameMode]);

  if (status === 'start_screen') {
    return (
      <div className="min-h-screen bg-[#eff6ff] text-slate-800 font-sans flex flex-col items-center justify-center p-4 select-none">
        <h1 className="text-5xl font-black mb-8 text-blue-900 drop-shadow-sm tracking-tighter">ANT DROP</h1>
        <div className="flex flex-col gap-4 w-full max-w-sm">
          <button 
            onClick={() => { setGameMode('path'); setStatus('selecting_blob'); initLevel(1); setShowTutorial(true); }}
            className="bg-blue-400 hover:bg-blue-500 py-4 rounded-2xl font-bold text-xl shadow-lg border-b-4 border-blue-500 transition-all active:scale-95 text-white flex flex-col items-center justify-center gap-1"
          >
            <span>PATH MODE</span>
            <span className="text-xs font-normal text-blue-50">Rescue the Queen & Get Stars</span>
          </button>
          
          <button 
             onClick={() => { setGameMode('clear'); setStatus('selecting_blob'); initLevel(1); setShowTutorial(false); }}
             className="bg-pink-400 hover:bg-pink-500 py-4 rounded-2xl font-bold text-xl shadow-lg border-b-4 border-pink-500 transition-all active:scale-95 text-white flex flex-col items-center justify-center gap-1"
          >
            <span>CLEAR MODE</span>
             <span className="text-xs font-normal text-pink-50">Clear all colored tiles</span>
          </button>
        </div>
      </div>
    );
  }

  if (!level) return null;

  return (
    <div className="min-h-screen bg-[#eff6ff] text-slate-800 font-sans flex flex-col items-center p-4 select-none overflow-hidden" ref={gridContainerRef}>
      
      <header className="w-full max-w-md flex justify-between items-center mb-6 mt-2">
        <button onClick={() => setStatus('start_screen')} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-600 hover:bg-slate-50 transition-colors">
            <ArrowLeft size={20} />
        </button>
        
        <h1 className="text-xl font-black text-slate-800 tracking-tight">Level {currentLevelNumber}</h1>

        <div className="flex items-center gap-2">
           {gameMode === 'path' && (
             <div className="bg-white rounded-full px-3 py-1.5 shadow-sm flex items-center gap-1.5 text-sm font-bold text-slate-700">
                 <Star className="fill-amber-400 text-amber-400" size={16} /> {collectedStars} <span className="text-xs text-slate-400 font-normal">/ {totalStars}</span>
             </div>
           )}
           <button onClick={() => initLevel(currentLevelNumber)} className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-blue-500 hover:bg-blue-50 transition-colors">
               <RotateCcw size={18} />
           </button>
        </div>
      </header>

      {/* Global jumping overlay */}
      {status === 'jumping' && jumpAnim && (
        <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 9999 }}>
            <motion.div
                style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    x: jumpAnim.startX + (jumpAnim.endX - jumpAnim.startX) * jumpAnim.progress - 23, 
                    y: jumpAnim.startY + (jumpAnim.endY - jumpAnim.startY) * jumpAnim.progress - Math.sin(jumpAnim.progress * Math.PI) * 100 - 30,
                    scale: 1.0 - (jumpAnim.progress * 0.55) + (Math.sin(jumpAnim.progress * Math.PI) * 0.3),
                }}
            >
                <AntSVG color={jumpAnim.blob.color} digit={jumpAnim.blob.digit} scale={1} />
            </motion.div>
        </div>
      )}

      <div className="flex-1 flex flex-col items-center w-full max-w-md justify-center">
        
        <div className="relative w-full flex flex-col items-center justify-center z-0 pt-4 mb-4">
          <canvas 
              ref={canvasRef} 
              width={level?.cols ? level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP : 0} 
              height={level?.rows ? level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP : 0} 
              onClick={handleCanvasClick}
              className={status === 'selecting_column' && gameMode === 'path' ? 'cursor-pointer touch-none z-10' : 'touch-none z-10'}
              style={{ position: 'relative', zIndex: 10, overflow: 'visible' }} 
          />

          <AnimatePresence>
            {status === 'won' && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 z-20 rounded-3xl">
                <motion.div initial={{ y: 20 }} animate={{ y: 0 }} className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl w-full">
                  <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4"><Trophy className="text-emerald-500" size={40} /></div>
                  <h2 className="text-3xl font-black mb-2 text-slate-800">Level Clear!</h2>
                  <p className="text-slate-500 mb-8">{gameMode === 'clear' ? 'You cleared the board!' : 'You created a path and collected all stars.'}</p>
                  <button onClick={nextLevel} className="w-full py-4 bg-blue-500 hover:bg-blue-400 text-white font-bold rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md">NEXT LEVEL <ChevronRight size={20} /></button>
                </motion.div>
              </motion.div>
            )}
            {status === 'lost' && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 z-20 rounded-3xl">
                <motion.div initial={{ y: 20 }} animate={{ y: 0 }} className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl w-full">
                  <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><XCircle className="text-red-500" size={40} /></div>
                  <h2 className="text-3xl font-black mb-2 text-slate-800">Game Over</h2>
                  <p className="text-slate-500 mb-8 text-sm">{lossReason}</p>
                  <button onClick={() => initLevel(currentLevelNumber)} className="w-full py-4 bg-red-500 hover:bg-red-400 text-white font-bold rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md"><RotateCcw size={20} /> TRY AGAIN</button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      <div className="w-full max-w-md bg-white/60 backdrop-blur-md p-4 rounded-[2rem] shadow-sm border border-white flex justify-center mb-4 z-0 relative">
         <div className="flex gap-[4px]" style={{ width: level?.cols ? level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP : 0 }}>
          {Array.from({ length: level?.cols || 5 }).map((_, idx) => {
            const blob = waitingSlots[idx];
            const isSelected = selectedBlob?.source === 'waiting' && selectedBlob.index === idx;
            const isJumping = jumpAnim && jumpAnim.isBounce === false && selectedBlob?.source === 'waiting' && selectedBlob.index === idx && status === 'jumping';

            return (
              <div key={idx} className="flex flex-col items-center relative" style={{ width: CELL_SIZE }}>
                  <motion.button
                    ref={el => waitingRefs.current[idx] = el}
                    whileTap={blob && !isJumping ? { scale: 0.95 } : {}}
                    onClick={() => handleWaitingSlotSelect(idx)}
                    disabled={!blob || (status !== 'selecting_blob' && status !== 'selecting_column')}
                    className={`w-[50px] h-[50px] rounded-[16px] bg-slate-100 shadow-inner flex items-center justify-center overflow-hidden transition-all ${
                      blob && (status === 'selecting_blob' || status === 'selecting_column') ? 'cursor-pointer hover:brightness-105 ring-2 ring-blue-300' : 'cursor-default'
                    } ${isSelected ? 'ring-4 ring-blue-500 scale-110 shadow-lg z-20 bg-white' : 'z-10'}`}
                  >
                    {blob && !isJumping ? (
                       <AntSVG color={blob.color} digit={blob.digit} scale={0.65} />
                    ) : (
                      <div className="w-full h-full rounded-xl m-1 flex items-center justify-center bg-transparent"></div>
                    )}
                  </motion.button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="w-full max-w-md bg-white/90 backdrop-blur-md p-4 rounded-[2rem] shadow-lg border border-white flex gap-3 justify-center flex-wrap z-0 relative">
        {queues.map((queue, qIdx) => {
          const isSelected = selectedBlob?.source === 'queue' && selectedBlob.index === qIdx;
          return (
            <div key={qIdx} className="flex flex-col gap-2 items-center">
              {queue.slice(0, 4).map((blob, bIdx) => {
                const isJumping = bIdx === 0 && jumpAnim && selectedBlob?.source === 'queue' && selectedBlob.index === qIdx && status === 'jumping';

                return (
                    <motion.button
                      ref={el => { if(bIdx === 0) queueRefs.current[qIdx] = el }}
                      key={bIdx}
                      whileTap={bIdx === 0 && !isJumping ? { scale: 0.95 } : {}}
                      onClick={() => bIdx === 0 && handleQueueClick(qIdx)}
                      disabled={bIdx !== 0 || (status !== 'selecting_blob' && status !== 'selecting_column')}
                      className={`w-14 h-16 rounded-[1.25rem] flex items-center justify-center transition-all overflow-hidden ${
                        bIdx === 0 ? 'shadow-sm cursor-pointer hover:brightness-105' : 'opacity-60 scale-90 pointer-events-none border-0'
                      } ${bIdx === 0 && isSelected ? 'ring-4 ring-blue-500 scale-110 shadow-xl z-20' : 'z-10'}`}
                      style={{ 
                        backgroundColor: bIdx === 0 ? 'white' : '#f8fafc', 
                        borderColor: bIdx === 0 ? '#e2e8f0' : 'transparent',
                        borderWidth: bIdx === 0 ? '2px' : '0px',
                        borderBottomWidth: bIdx === 0 ? '4px' : '0px'
                      }}
                    >
                      {!isJumping && <AntSVG color={blob.color} digit={blob.digit} scale={0.65} />}
                    </motion.button>
                );
              })}
              {queue.length === 0 && (
                <div className="w-14 h-16 rounded-[1.25rem] border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center"></div>
              )}
            </div>
          );
        })}
      </div>

      <footer className="mt-4 w-full max-w-md py-2 text-center">
        <p className="text-sm text-slate-500 font-medium h-6">
          {status === 'selecting_blob' ? (gameMode === 'clear' ? "Tap an ant to clear its color" : "Select an ant to send up") : 
           status === 'selecting_column' ? "Tap a bottom tile to launch the ant" : 
           "Processing..."}
        </p>
        {status === 'selecting_column' && (
            <button onClick={() => { setSelectedBlob(null); setStatus('selecting_blob'); }} className="mt-2 text-xs bg-slate-200 px-3 py-1 rounded-full text-slate-600 font-bold">Cancel</button>
        )}
      </footer>

      <AnimatePresence>
        {showTutorial && gameMode === 'path' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="max-w-sm bg-white border border-slate-100 p-8 rounded-[2rem] shadow-2xl">
              <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mb-6 shadow-sm"><ArrowUp className="text-blue-500" size={32} /></div>
              <h2 className="text-2xl font-black mb-4 text-slate-800">Path Drop Strategy</h2>
              <p className="text-slate-600 text-sm mb-6">A new way to play! You now choose <span className="text-amber-500 font-bold">which column</span> to send your ants up into.</p>
              <ul className="space-y-4 text-slate-600 text-sm mb-8">
                <li className="flex gap-3"><span className="text-blue-500 font-bold">SEND UP:</span> Select an ant, then tap a tile on the BOTTOM ROW of the board to launch it up that column.</li>
                <li className="flex gap-3"><span className="text-blue-500 font-bold">EAT:</span> Ants automatically eat paths in this priority: <br/><b>Up &gt; Right &gt; Left &gt; Down</b>.</li>
                <li className="flex gap-3"><span className="text-amber-500 font-bold flex items-center gap-1"><Star size={14} className="fill-amber-400"/>STARS:</span> You MUST collect all stars on the board to win, as well as reaching the top to free the Queen.</li>
              </ul>
              <button onClick={() => setShowTutorial(false)} className="w-full py-4 bg-blue-500 text-white font-bold rounded-2xl transition-all active:scale-95 shadow-md">PLAY NOW</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
