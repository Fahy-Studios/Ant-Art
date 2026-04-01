const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// I can see the same block of logic appears TWICE in finishBlobMove.
// Let's completely wipe `finishBlobMove` and write it cleanly so there are no bugs.
const regex = /const finishBlobMove = useCallback\(\(ant: ActiveBlob\) => \{[\s\S]*?\}, \[grid, level, waitingSlots, scale\]\);/;

const cleanFinishBlobMove = `const finishBlobMove = useCallback((ant: ActiveBlob) => {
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
        // Ant needs to exit to the waiting area!
        let targetWaitingSlot = -1;
        for(let i = 0; i < MAX_WAITING_SLOTS; i++) { 
            if(!waitingSlots[i] && !reservedSlotsRef.current.has(i)) { 
                targetWaitingSlot = i; break; 
            } 
        }
        if(targetWaitingSlot !== -1) {
            reservedSlotsRef.current.add(targetWaitingSlot);
            setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, targetWaitingSlot: targetWaitingSlot, startTime: performance.now(), duration: 120, moveProgress: 1, prevRow: a.row, prevCol: a.col } : a));
        } else { 
            setStatus('lost'); 
            setLossReason('Waiting area is full! Nowhere to place the stuck ant.'); 
            playSound(110, 'sawtooth', 0.3); 
            setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
        }
      }
  }, [grid, level, waitingSlots, scale]);`;

appContent = appContent.replace(regex, cleanFinishBlobMove);
fs.writeFileSync(appPath, appContent);
console.log('Cleaned up finishBlobMove.');
