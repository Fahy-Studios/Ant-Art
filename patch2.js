const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// The original code was completely missing handleQueueClick because my regex replacement wasn't generic enough.
code = code.replace(
  /const handleQueueClick = \(queueIdx: number\) => \{[\s\S]*?playSound\(440, 'sine', 0\.05\);\n    \} else \{\n      playSound\(220, 'sawtooth', 0\.1\);\n    \}\n  \};/,
  `const handleQueueClick = (queueIdx: number) => {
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
      if (gameMode === 'clear') {
         setStatus('lost');
         setLossReason('No matching colors left on the board!');
      }
    }
  };`
);


code = code.replace(
  /const handleWaitingSlotClick = \(slotIdx: number\) => \{[\s\S]*?playSound\(440, 'sine', 0\.05\);\n    \} else \{\n      playSound\(220, 'sawtooth', 0\.1\);\n    \}\n  \};/,
  `const handleWaitingSlotClick = (slotIdx: number) => {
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
      if (gameMode === 'clear') {
         setStatus('lost');
         setLossReason('No matching colors left on the board!');
      }
    }
  };`
)

fs.writeFileSync('src/App.tsx', code);
