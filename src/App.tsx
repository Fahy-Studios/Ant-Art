import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Tile, TileState, Level, GameStatus, Blob } from './types';
import { generateLevel } from './generator';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RotateCcw, ChevronRight, Play, Info, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, XCircle } from 'lucide-react';

// --- Constants ---
const CELL_SIZE = 50;
const GRID_GAP = 4;
const MAX_WAITING_SLOTS = 5;

// Audio Helper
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

export default function App() {
  const [currentLevelNumber, setCurrentLevelNumber] = useState(1);
  const [level, setLevel] = useState<Level | null>(null);
  const [grid, setGrid] = useState<Tile[][]>([]);
  const [status, setStatus] = useState<GameStatus>('selecting');
  const [queues, setQueues] = useState<Blob[][]>([]);
  const [waitingSlots, setWaitingSlots] = useState<Blob[]>([]);
  const [activeBlob, setActiveBlob] = useState<{ row: number; col: number; color: string; digit: number; lastDir: string | null } | null>(null);
  
  const [queenPos, setQueenPos] = useState<{ row: number; col: number } | null>(null);
  const [winningPath, setWinningPath] = useState<{ row: number; col: number }[]>([]);
  const [queenPathIndex, setQueenPathIndex] = useState(0);
  
  const [showTutorial, setShowTutorial] = useState(true);
  const [gameComplete, setGameComplete] = useState(false);
  const [lossReason, setLossReason] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const getEntryPoint = (color: string) => {
    if (!level || !grid) return null;
    for (let c = 0; c < level.cols; c++) {
      let currentRow = level.rows - 1;
      while (currentRow >= 0 && grid[currentRow][c].state === 'path') {
        currentRow--;
      }
      if (currentRow >= 0 && grid[currentRow][c].color === color && grid[currentRow][c].state === 'colored') {
        return { row: currentRow, col: c };
      }
    }
    return null;
  };

  const handleWaitingSlotClick = (slotIdx: number) => {
    if (status !== 'selecting' || !waitingSlots[slotIdx] || !level) return;
    
    // Only allow if all main queues are empty
    const allQueuesEmpty = queues.every(q => q.length === 0);
    if (!allQueuesEmpty) {
      playSound(220, 'sawtooth', 0.1);
      return;
    }

    const blob = waitingSlots[slotIdx];
    const entryPoint = getEntryPoint(blob.color);

    if (entryPoint) {
      const newWaitingSlots = [...waitingSlots];
      newWaitingSlots.splice(slotIdx, 1);
      setWaitingSlots(newWaitingSlots);
      
      const newGrid = [...grid];
      newGrid[entryPoint.row][entryPoint.col] = { ...newGrid[entryPoint.row][entryPoint.col], state: 'path' };
      setGrid(newGrid);
      
      setActiveBlob({ ...entryPoint, color: blob.color, digit: blob.digit - 1, lastDir: 'up' });
      setStatus('moving');
      playSound(440, 'sine', 0.05);
    } else {
      playSound(220, 'sawtooth', 0.1);
    }
  };

  // Initialize Level
  const initLevel = useCallback((lvlNum: number) => {
    const l = generateLevel(lvlNum, Date.now() + lvlNum);
    setLevel(l);
    const newGrid: Tile[][] = [];
    for (let r = 0; r < l.rows; r++) {
      const row: Tile[] = [];
      for (let c = 0; c < l.cols; c++) {
        row.push({
          row: r,
          col: c,
          color: l.gridColors![r][c],
          state: 'colored'
        });
      }
      newGrid.push(row);
    }
    setGrid(newGrid);
    setQueues(l.queues.map(q => [...q]));
    setWaitingSlots([]);
    setStatus('selecting');
    setActiveBlob(null);
    setQueenPos(null);
    setWinningPath([]);
    setQueenPathIndex(0);
    setLossReason('');
  }, []);

  useEffect(() => {
    initLevel(currentLevelNumber);
  }, [currentLevelNumber, initLevel]);

  // Pathfinding for Queen (BFS)
  const findQueenPath = (gridState: Tile[][]) => {
    if (!level) return null;
    const startCols = gridState[level.rows - 1].filter(t => t.state === 'path').map(t => t.col);
    if (startCols.length === 0) return null;

    const queue: { row: number; col: number; path: { row: number; col: number }[] }[] = startCols.map(c => ({
      row: level.rows - 1,
      col: c,
      path: [{ row: level.rows - 1, col: c }],
    }));
    const visited = new Set<string>();

    while (queue.length > 0) {
      const { row, col, path } = queue.shift()!;
      const key = `${row},${col}`;
      if (visited.has(key)) continue;
      visited.add(key);

      if (row === 0) return path;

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

  const handleQueueClick = (queueIdx: number) => {
    if (status !== 'selecting' || queues[queueIdx].length === 0 || !level) return;
    
    const blob = queues[queueIdx][0];
    const entryPoint = getEntryPoint(blob.color);

    if (entryPoint) {
      const newQueues = [...queues];
      newQueues[queueIdx] = newQueues[queueIdx].slice(1);
      setQueues(newQueues);
      
      const newGrid = [...grid];
      newGrid[entryPoint.row][entryPoint.col] = { ...newGrid[entryPoint.row][entryPoint.col], state: 'path' };
      setGrid(newGrid);
      
      setActiveBlob({ ...entryPoint, color: blob.color, digit: blob.digit - 1, lastDir: 'up' });
      setStatus('moving');
      playSound(440, 'sine', 0.05);
    } else {
      playSound(220, 'sawtooth', 0.1);
    }
  };

  // Blob Automatic Movement Logic
  useEffect(() => {
    if (status !== 'moving' || !activeBlob || !level) return;

    const moveTimer = setTimeout(() => {
      const { row, col, color, digit } = activeBlob;
      
      if (digit <= 0) {
        finishBlobMove(false);
        return;
      }

      const neighbors = [
        { r: row + 1, c: col, dir: 'down' },
        { r: row - 1, c: col, dir: 'up' },
        { r: row, c: col + 1, dir: 'right' },
        { r: row, c: col - 1, dir: 'left' },
      ];

      const validMoves = neighbors.filter(n => 
        n.r >= 0 && n.r < level.rows &&
        n.c >= 0 && n.c < level.cols &&
        grid[n.r][n.c].color === color &&
        grid[n.r][n.c].state === 'colored'
      );

      if (validMoves.length > 0) {
        // Direction Persistence & Priority: Up > Left > Right > Down
        const priority = ['up', 'left', 'right', 'down'];
        let move = null;
        
        // 1. Try to continue in the same direction first
        if (activeBlob.lastDir) {
          move = validMoves.find(m => m.dir === activeBlob.lastDir);
        }
        
        // 2. Otherwise follow the priority list
        if (!move) {
          for (const pDir of priority) {
            const found = validMoves.find(m => m.dir === pDir);
            if (found) {
              move = found;
              break;
            }
          }
        }

        // Fallback to first valid move if somehow still null
        if (!move) move = validMoves[0];

        const newGrid = [...grid];
        newGrid[move.r][move.c] = { ...newGrid[move.r][move.c], state: 'path' };
        setGrid(newGrid);
        setActiveBlob({ row: move.r, col: move.c, color, digit: digit - 1, lastDir: move.dir });
        playSound(440 + (digit * 10), 'sine', 0.05);
      } else {
        finishBlobMove(true);
      }
    }, 250);

    return () => clearTimeout(moveTimer);
  }, [status, activeBlob, grid, level]);

  const finishBlobMove = (isStuck: boolean) => {
    if (!activeBlob) return;

    const qPath = findQueenPath(grid);
    if (qPath) {
      setWinningPath(qPath);
      setStatus('animating');
      setQueenPos(qPath[0]);
      setQueenPathIndex(0);
      return;
    }

    // Only add to waiting slots if it still has digits left
    if (activeBlob.digit > 0) {
      if (waitingSlots.length >= MAX_WAITING_SLOTS) {
        setStatus('lost');
        setLossReason('Waiting area is full! Nowhere to place the stuck blob.');
        playSound(110, 'sawtooth', 0.3);
        return;
      }

      const finishedBlob: Blob = { color: activeBlob.color, digit: activeBlob.digit };
      const newWaitingSlots = [...waitingSlots, finishedBlob];
      setWaitingSlots(newWaitingSlots);
    }

    setActiveBlob(null);
    setStatus('selecting');
  };

  useEffect(() => {
    if (status === 'selecting' && level) {
      const allQueuesEmpty = queues.every(q => q.length === 0);
      const noWaitingBlobs = waitingSlots.length === 0;

      // 1. Check if completely out of blobs
      if (allQueuesEmpty && noWaitingBlobs) {
        setStatus('lost');
        setLossReason('Out of blobs and no path created!');
        playSound(110, 'sawtooth', 0.3);
        return;
      }

      // 2. Check if any valid moves are still possible
      let possibleMove = false;
      
      // Check main queues
      for (const q of queues) {
        if (q.length > 0 && getEntryPoint(q[0].color)) {
          possibleMove = true;
          break;
        }
      }

      // Check waiting slots (only if queues are empty)
      if (!possibleMove && allQueuesEmpty) {
        for (const blob of waitingSlots) {
          if (getEntryPoint(blob.color)) {
            possibleMove = true;
            break;
          }
        }
      }

      if (!possibleMove) {
        setStatus('lost');
        setLossReason('No more valid moves possible with remaining blobs!');
        playSound(110, 'sawtooth', 0.3);
      }
    }
  }, [status, queues, waitingSlots, level, grid]);

  // Queen Animation
  useEffect(() => {
    if (status !== 'animating' || !queenPos || winningPath.length === 0) return;

    const timer = setTimeout(() => {
      if (queenPathIndex < winningPath.length - 1) {
        const nextIndex = queenPathIndex + 1;
        setQueenPathIndex(nextIndex);
        setQueenPos(winningPath[nextIndex]);
        playSound(220 + (nextIndex * 20), 'sine', 0.05);
      } else {
        setStatus('won');
        playSound(523.25, 'square', 0.1);
        setTimeout(() => playSound(659.25, 'square', 0.1), 100);
        setTimeout(() => playSound(783.99, 'square', 0.2), 200);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [status, queenPathIndex, winningPath, queenPos]);

  // Canvas Rendering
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

          if (tile.state === 'colored') {
            ctx.fillStyle = tile.color;
          } else {
            ctx.fillStyle = '#cbd5e1';
          }

          ctx.beginPath();
          ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, 8);
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.1)';
          ctx.stroke();
        });
      });

      if (activeBlob) {
        const bx = activeBlob.col * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const by = activeBlob.row * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        ctx.fillStyle = activeBlob.color;
        ctx.beginPath();
        ctx.arc(bx, by, CELL_SIZE / 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(activeBlob.digit.toString(), bx, by);
      }

      if (queenPos) {
        const qx = queenPos.col * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const qy = queenPos.row * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(qx, qy, CELL_SIZE / 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('👑', qx, qy);
      }
    };

    render();
  }, [grid, activeBlob, queenPos, level]);

  const nextLevel = () => {
    setCurrentLevelNumber(prev => prev + 1);
  };

  if (!level) return null;

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans flex flex-col items-center p-4 select-none touch-none">
      <header className="w-full max-w-md flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tighter text-white uppercase">PATH PUZZLE</h1>
          <p className="text-xs text-slate-400 uppercase tracking-widest">Level {currentLevelNumber}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowTutorial(true)} className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 transition-colors"><Info size={20} /></button>
          <button onClick={() => initLevel(currentLevelNumber)} className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 transition-colors"><RotateCcw size={20} /></button>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center w-full mb-6">
        <div className="relative bg-slate-900/50 p-4 rounded-3xl border border-white/5 shadow-2xl overflow-hidden">
          <canvas ref={canvasRef} width={level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP} height={level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP} className="touch-none" />

          <AnimatePresence>
            {status === 'won' && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6">
                <motion.div initial={{ y: 20 }} animate={{ y: 0 }} className="bg-slate-800 p-8 rounded-3xl border border-emerald-500/30 shadow-2xl">
                  <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4"><Trophy className="text-emerald-500" size={40} /></div>
                  <h2 className="text-3xl font-bold mb-2 text-white">Level Clear!</h2>
                  <p className="text-slate-400 mb-8">The Queen has reached her destination.</p>
                  <button onClick={nextLevel} className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95">NEXT LEVEL <ChevronRight size={20} /></button>
                </motion.div>
              </motion.div>
            )}
            {status === 'lost' && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6">
                <motion.div initial={{ y: 20 }} animate={{ y: 0 }} className="bg-slate-800 p-8 rounded-3xl border border-red-500/30 shadow-2xl">
                  <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4"><XCircle className="text-red-500" size={40} /></div>
                  <h2 className="text-3xl font-bold mb-2 text-white">Game Over</h2>
                  <p className="text-slate-400 mb-8 text-sm">{lossReason}</p>
                  <button onClick={() => initLevel(currentLevelNumber)} className="w-full py-4 bg-red-500 hover:bg-red-400 text-white font-bold rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95"><RotateCcw size={20} /> TRY AGAIN</button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="w-full max-w-md flex gap-4 mb-6">
        <div className="flex-1 flex flex-col gap-2">
          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Queues</p>
          <div className="flex gap-2">
            {queues.map((queue, qIdx) => (
              <div key={qIdx} className="flex-1 flex flex-col gap-1 bg-slate-900/50 p-1.5 rounded-xl border border-white/5">
                {queue.slice(0, 3).map((blob, bIdx) => (
                  <motion.button
                    key={bIdx}
                    whileTap={bIdx === 0 ? { scale: 0.95 } : {}}
                    onClick={() => bIdx === 0 && handleQueueClick(qIdx)}
                    disabled={bIdx !== 0 || status !== 'selecting'}
                    className={`w-full aspect-square rounded-lg flex items-center justify-center transition-all ${
                      bIdx === 0 ? 'shadow-lg cursor-pointer' : 'opacity-20 grayscale scale-90'
                    }`}
                    style={{ backgroundColor: blob.color }}
                  >
                    <span className="text-white font-black text-sm">{blob.digit}</span>
                  </motion.button>
                ))}
                {queue.length === 0 && <div className="w-full aspect-square rounded-lg border border-dashed border-slate-800 flex items-center justify-center text-[8px] text-slate-700">EMPTY</div>}
              </div>
            ))}
          </div>
        </div>

        <div className="w-24 flex flex-col gap-2">
          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Waiting</p>
          <div className="flex-1 grid grid-cols-1 gap-1 bg-slate-900/50 p-1.5 rounded-xl border border-white/5">
            {Array.from({ length: MAX_WAITING_SLOTS }).map((_, idx) => {
              const blob = waitingSlots[idx];
              const queuesEmpty = queues.every(q => q.length === 0);
              const isAvailable = blob && queuesEmpty && status === 'selecting';
              
              return (
                <motion.button
                  key={idx}
                  whileTap={isAvailable ? { scale: 0.95 } : {}}
                  onClick={() => isAvailable && handleWaitingSlotClick(idx)}
                  disabled={!isAvailable}
                  className={`w-full h-8 rounded-md bg-slate-950/50 border border-white/5 flex items-center justify-center overflow-hidden transition-all ${
                    isAvailable ? 'cursor-pointer ring-1 ring-blue-500/50 shadow-lg shadow-blue-500/20' : 'cursor-default'
                  }`}
                >
                  {blob && (
                    <motion.div 
                      initial={{ scale: 0 }} 
                      animate={{ scale: 1 }} 
                      className={`w-full h-full flex items-center justify-center ${!queuesEmpty ? 'opacity-40 grayscale' : ''}`} 
                      style={{ backgroundColor: blob.color }}
                    >
                      <span className="text-white font-bold text-[10px]">{blob.digit}</span>
                    </motion.div>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      <footer className="mt-auto w-full max-w-md py-6 text-center">
        <p className="text-xs text-slate-500 uppercase tracking-widest">
          {status === 'selecting' ? "Select a blob to carve the path" : "Processing..."}
        </p>
      </footer>

      <AnimatePresence>
        {showTutorial && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="max-w-sm bg-slate-900 border border-white/10 p-8 rounded-[2rem] shadow-2xl">
              <div className="w-16 h-16 bg-blue-500/20 rounded-2xl flex items-center justify-center mb-6"><Play className="text-blue-500 fill-blue-500" size={32} /></div>
              <h2 className="text-2xl font-bold mb-4">Procedural Worlds!</h2>
              <p className="text-slate-400 text-sm mb-6">Every level is now randomly generated and guaranteed to be solvable. As you progress, the worlds get larger and more complex.</p>
              <ul className="space-y-4 text-slate-400 text-sm mb-8">
                <li className="flex gap-3"><span className="text-blue-500 font-bold">AUTO-PATH:</span>Blobs move automatically! Priority: Up &gt; Left &gt; Right &gt; Down.</li>
                <li className="flex gap-3"><span className="text-blue-500 font-bold">REDEPLOY:</span>Stuck blobs go to the <b>Waiting Area</b>. Once your main queues are empty, you can reuse them!</li>
                <li className="flex gap-3"><span className="text-blue-500 font-bold">Lvl 1-5:</span>Small grids, 2 colors.</li>
                <li className="flex gap-3"><span className="text-blue-500 font-bold">Lvl 6-15:</span>3 colors, forks appear.</li>
                <li className="flex gap-3"><span className="text-blue-500 font-bold">Lvl 16-30:</span>4 colors, complex branches.</li>
                <li className="flex gap-3"><span className="text-blue-500 font-bold">Lvl 30+:</span>Massive grids, 5 colors.</li>
              </ul>
              <button onClick={() => setShowTutorial(false)} className="w-full py-4 bg-white text-slate-950 font-bold rounded-2xl transition-all active:scale-95">START ADVENTURE</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {gameComplete && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[60] bg-slate-950 flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.8, y: 20 }} animate={{ scale: 1, y: 0 }} className="text-center">
              <div className="w-32 h-32 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-8 animate-bounce"><Trophy className="text-amber-500" size={64} /></div>
              <h2 className="text-5xl font-black mb-4 text-white tracking-tighter">CONGRATULATIONS!</h2>
              <p className="text-slate-400 text-lg mb-12">You've completed all levels and saved the Queen!</p>
              <button onClick={() => { setGameComplete(false); setCurrentLevelNumber(1); }} className="px-12 py-4 bg-white text-slate-950 font-bold rounded-2xl hover:bg-slate-200 transition-all active:scale-95">PLAY AGAIN</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
