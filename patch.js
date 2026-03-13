const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Update imports
code = code.replace("import { Tile, TileState, Level, GameStatus, Blob } from './types';", "import { Tile, TileState, Level, GameStatus, Blob, GameMode } from './types';");

// Add gameMode state
code = code.replace("const [status, setStatus] = useState<GameStatus>('selecting');", "const [status, setStatus] = useState<GameStatus>('start_screen');\n  const [gameMode, setGameMode] = useState<GameMode>('path');");

// Update initLevel to use gameMode
code = code.replace("const l = generateLevel(lvlNum, Date.now() + lvlNum);", "const l = generateLevel(lvlNum, Date.now() + lvlNum, gameMode === 'clear');");

// Update handleQueueClick to launch directly in clear mode
code = code.replace(
  /const handleQueueClick = \(queueIdx: number\) => \{[\s\S]*?playSound\(220, 'sawtooth', 0\.1\);\n    \}\n  \};/,
  `const handleQueueClick = (queueIdx: number) => {
    if ((status !== 'selecting' && status !== 'start_screen') || queues[queueIdx].length === 0 || !level) return;
    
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
      if (gameMode === 'clear') {
         setStatus('lost');
         setLossReason('No matching colors left on the board!');
      }
    }
  };`
);

code = code.replace(
  /const handleWaitingSlotClick = \(slotIdx: number\) => \{[\s\S]*?playSound\(220, 'sawtooth', 0\.1\);\n    \}\n  \};/,
  `const handleWaitingSlotClick = (slotIdx: number) => {
    if ((status !== 'selecting' && status !== 'start_screen') || !waitingSlots[slotIdx] || !level) return;
    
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
      if (gameMode === 'clear') {
         setStatus('lost');
         setLossReason('No matching colors left on the board!');
      }
    }
  };`
)

code = code.replace(
    /const qPath = findQueenPath\(grid\);\n    if \(qPath\) \{\n      setWinningPath\(qPath\);\n      setStatus\('animating'\);\n      setQueenPos\(qPath\[0\]\);\n      setQueenPathIndex\(0\);\n      return;\n    \}/,
    `if (gameMode === 'clear') {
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
        if (qPath) {
          setWinningPath(qPath);
          setStatus('animating');
          setQueenPos(qPath[0]);
          setQueenPathIndex(0);
          return;
        }
    }`
);


code = code.replace(
    /if \(allQueuesEmpty && noWaitingBlobs\) \{\n        setStatus\('lost'\);\n        setLossReason\('Out of blobs and no path created!'\);\n        playSound\(110, 'sawtooth', 0\.3\);\n        return;\n      \}/,
    `if (allQueuesEmpty && noWaitingBlobs) {
        setStatus('lost');
        setLossReason(gameMode === 'clear' ? 'Out of blobs and board is not clear!' : 'Out of blobs and no path created!');
        playSound(110, 'sawtooth', 0.3);
        return;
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
            onClick={() => { setGameMode('path'); setStatus('selecting'); initLevel(1); setShowTutorial(true); }}
            className="bg-blue-500 hover:bg-blue-400 py-4 rounded-2xl font-bold text-xl shadow-lg border-b-4 border-blue-700 transition-all active:scale-95 text-white flex flex-col items-center justify-center gap-1"
          >
            <span>PATH MODE</span>
            <span className="text-xs font-normal text-blue-100">Rescue the Queen & Get Stars</span>
          </button>
          
          <button 
             onClick={() => { setGameMode('clear'); setStatus('selecting'); initLevel(1); setShowTutorial(false); }}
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
code = code.replace("if (queenPos) {", "if (queenPos && gameMode !== 'clear') {");
code = code.replace("PATH PUZZLE", "{gameMode === 'clear' ? 'CLEAR DROP' : 'PATH PUZZLE'}");
code = code.replace(`<p className="text-slate-400 mb-8">The Queen has reached her destination.</p>`, `<p className="text-slate-400 mb-8">{gameMode === 'clear' ? 'You cleared the board!' : 'The Queen has reached her destination.'}</p>`);

// Add dependency
code = code.replace("useEffect(() => {\n    initLevel(currentLevelNumber);\n  }, [currentLevelNumber, initLevel]);", "useEffect(() => {\n    initLevel(currentLevelNumber);\n  }, [currentLevelNumber, initLevel, gameMode]);");

fs.writeFileSync('src/App.tsx', code);
