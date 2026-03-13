const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Update imports
code = code.replace("import { Tile, TileState, Level, GameStatus, Blob } from './types';", "import { Tile, TileState, Level, GameStatus, Blob, GameMode } from './types';");

// Add gameMode state
code = code.replace("const [status, setStatus] = useState<GameStatus>('selecting_blob');", "const [status, setStatus] = useState<GameStatus>('start_screen');\n  const [gameMode, setGameMode] = useState<GameMode>('path');");

// Update initLevel to use gameMode
code = code.replace("const l = generateLevel(lvlNum, Date.now() + lvlNum);", "const l = generateLevel(lvlNum, Date.now() + lvlNum, gameMode === 'clear');");

// Add dependency
code = code.replace("useEffect(() => {\n    initLevel(currentLevelNumber);\n  }, [currentLevelNumber, initLevel]);", "useEffect(() => {\n    initLevel(currentLevelNumber);\n  }, [currentLevelNumber, initLevel, gameMode]);");

// Add Auto Launch feature for clear mode
code = code.replace(
    "const getAccessibleTarget = (col: number, color: string) => {",
    `
  const findNearestTarget = (color: string) => {
      if(!level) return null;
      let targets: {r: number, c: number, dist: number}[] = [];
      for(let r = 0; r < level.rows; r++) {
          for(let c = 0; c < level.cols; c++) {
              if (grid[r][c].state === 'colored' && grid[r][c].color === color) {
                  targets.push({r, c, dist: level.rows - 1 - r});
              }
          }
      }
      if (targets.length === 0) return null;
      targets.sort((a,b) => a.dist - b.dist);
      return targets[0];
  };

  const handleAutoLaunch = (blob: Blob, target: {r: number, c: number}, source: 'queue' | 'waiting', sourceIdx: number) => {
      const startPos = getAbsoluteElementCenter(source, sourceIdx);
      const endPos = getAbsoluteCellCenter(level!.rows - 1, target.c);

      setJumpAnim({
          startX: startPos.x, startY: startPos.y,
          endX: endPos.x, endY: endPos.y,
          progress: 0,
          blob: blob,
          targetCol: target.c,
          targetRow: level!.rows - 1,
          isBounce: false,
          finalTargetCol: target.c,
          finalTargetRow: target.r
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

  const getAccessibleTarget = (col: number, color: string) => {
      if(gameMode === 'clear') return null;
`
);

code = code.replace(
    /const handleQueueClick = \(queueIdx: number\) => \{[\s\S]*?playSound\(440, 'sine', 0\.05\);\n  \};/,
    `const handleQueueClick = (queueIdx: number) => {
    if ((status !== 'selecting_blob' && status !== 'selecting_column') || queues[queueIdx].length === 0) return;
    const blob = queues[queueIdx][0];
    
    if (gameMode === 'clear') {
        const target = findNearestTarget(blob.color);
        if (target) {
            handleAutoLaunch(blob, target, 'queue', queueIdx);
        } else {
            setStatus('lost');
            setLossReason('No matching colors left on the board!');
            playSound(110, 'sawtooth', 0.3);
        }
        return;
    }
    
    setSelectedBlob({ source: 'queue', index: queueIdx, blob });
    setStatus('selecting_column');
    playSound(440, 'sine', 0.05);
  };`
);

code = code.replace(
    /const handleWaitingSlotSelect = \(slotIdx: number\) => \{[\s\S]*?playSound\(440, 'sine', 0\.05\);\n  \};/,
    `const handleWaitingSlotSelect = (slotIdx: number) => {
    if ((status !== 'selecting_blob' && status !== 'selecting_column') || !waitingSlots[slotIdx]) return;
    const blob = waitingSlots[slotIdx];
    
    if (gameMode === 'clear') {
        const target = findNearestTarget(blob.color);
        if (target) {
            handleAutoLaunch(blob, target, 'waiting', slotIdx);
        } else {
            setStatus('lost');
            setLossReason('No matching colors left on the board!');
            playSound(110, 'sawtooth', 0.3);
        }
        return;
    }

    setSelectedBlob({ source: 'waiting', index: slotIdx, blob });
    setStatus('selecting_column');
    playSound(440, 'sine', 0.05);
  };`
);


// Clear Win Condition
code = code.replace(
    /const qPath = findQueenPath\(grid\);\n    if \(qPath && collectedStars === totalStars\) \{\n      setWinningPath\(qPath\); setStatus\('animating'\); setQueenPos\(qPath\[0\]\); setQueenPathIndex\(0\); return;\n    \}/,
    `    if (gameMode === 'clear') {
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
    }`
);

// Check Lost Condition
code = code.replace(
    /if \(allQueuesEmpty && noWaitingBlobs\) \{[\s\S]*?if\(possibleValidPath\) break;\n      \}/,
    `      if (allQueuesEmpty && noWaitingBlobs) {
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
      
      if (gameMode === 'clear') {
          for(const blob of checkBlobs) {
              if (findNearestTarget(blob.color)) { possibleValidPath = true; break; }
          }
      } else {
          for(const blob of checkBlobs) {
              for(let c=0; c < level.cols; c++) {
                  if (getAccessibleTarget(c, blob.color)) { possibleValidPath = true; break; }
              }
              if(possibleValidPath) break;
          }
      }`
);


// Start screen logic
code = code.replace(
    "if (!level) return null;",
    `  if (status === 'start_screen') {
    return (
      <div className="min-h-screen bg-[#4a5568] text-slate-100 font-sans flex flex-col items-center justify-center p-4 select-none">
        <h1 className="text-5xl font-black mb-8 text-white drop-shadow-lg tracking-tighter">ANT DROP</h1>
        <div className="flex flex-col gap-4 w-full max-w-sm">
          <button 
            onClick={() => { setGameMode('path'); setStatus('selecting_blob'); initLevel(1); setShowTutorial(true); }}
            className="bg-blue-500 hover:bg-blue-400 py-4 rounded-2xl font-bold text-xl shadow-lg border-b-4 border-blue-700 transition-all active:scale-95 text-white flex flex-col items-center justify-center gap-1"
          >
            <span>PATH MODE</span>
            <span className="text-xs font-normal text-blue-100">Rescue the Queen & Get Stars</span>
          </button>
          
          <button 
             onClick={() => { setGameMode('clear'); setStatus('selecting_blob'); initLevel(1); setShowTutorial(false); }}
             className="bg-amber-500 hover:bg-amber-400 py-4 rounded-2xl font-bold text-xl shadow-lg border-b-4 border-amber-700 transition-all active:scale-95 text-white flex flex-col items-center justify-center gap-1"
          >
            <span>CLEAR MODE</span>
             <span className="text-xs font-normal text-amber-100">Clear all colored tiles</span>
          </button>
        </div>
      </div>
    );
  }

  if (!level) return null;`
);

// UI tweaks
code = code.replace("if (r === 0 && c === level.queenCol) {", "if (gameMode !== 'clear' && r === 0 && c === level.queenCol) {");
code = code.replace("if (tile.hasStar) {", "if (gameMode !== 'clear' && tile.hasStar) {");
code = code.replace("PATH DROP", "{gameMode === 'clear' ? 'CLEAR DROP' : 'PATH DROP'}");
code = code.replace(`<span className="flex items-center text-amber-400 text-lg bg-slate-800 px-2 rounded-full border border-slate-600"><Star size={16} className="fill-amber-400 mr-1"/>{collectedStars}/{totalStars}</span>`, `{gameMode === 'path' && <span className="flex items-center text-amber-400 text-lg bg-slate-800 px-2 rounded-full border border-slate-600"><Star size={16} className="fill-amber-400 mr-1"/>{collectedStars}/{totalStars}</span>}`);
code = code.replace(`<p className="text-slate-400 mb-8">You created a path and collected all stars.</p>`, `<p className="text-slate-400 mb-8">{gameMode === 'clear' ? 'You cleared the board!' : 'You created a path and collected all stars.'}</p>`);

fs.writeFileSync('src/App.tsx', code);
