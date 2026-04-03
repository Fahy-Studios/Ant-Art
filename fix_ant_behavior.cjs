const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Update currentActiveCount to ONLY count ants ON the board (not jumping)
appContent = appContent.replace(
  /const currentActiveCount = activeBlobs\.filter\(a => !a\.isDisappearing\)\.length \+ jumpAnims\.filter\(a => !a\.isBounce\)\.length;/,
  `const currentActiveCount = activeBlobs.filter(a => !a.isDisappearing).length;`
);

// 2. Restore Early Reservation Logic in finishBlobMove
const oldFinishBlobMove = `      if (digit <= 0) {
        // Start disappearing animation
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 500, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      } else {
        // Ant needs to exit to the waiting area! Wait until it reaches the corner to assign slot.
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, startTime: performance.now(), duration: 50, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      }`;

const newFinishBlobMove = `      if (digit <= 0) {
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
      }`;

appContent = appContent.replace(oldFinishBlobMove, newFinishBlobMove);

// 3. Update the exit arrival logic to use the pre-reserved slot
const oldExitLogic = `                if (row === DEST_ROW && col === DEST_COL) {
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
                }`;

const newExitLogic = `                if (row === DEST_ROW && col === DEST_COL) {
                    // Reached the OUT pad! Now we bounce to the reserved slot.
                    const targetWaitingSlot = ant.targetWaitingSlot !== undefined ? ant.targetWaitingSlot : -1;
                    
                    if (targetWaitingSlot !== -1) {
                        const startPos = getAbsoluteCellCenter(row, col);
                        const endPos = getAbsoluteElementCenter('waiting', targetWaitingSlot);
                        setJumpAnims(prev => [...prev, { id: crypto.randomUUID(), startX: startPos.x, startY: startPos.y, endX: endPos.x, endY: endPos.y, startTime: performance.now(), duration: 500, progress: 0, blob: { color, digit }, targetCol: targetWaitingSlot, targetRow: -1, isBounce: true, finalTargetCol: -1, finalTargetRow: -1 }]);
                    }
                    
                    // Remove ant from grid (this immediately drops it from the active counter!)
                    setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
                    return;
                }`;

appContent = appContent.replace(oldExitLogic, newExitLogic);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Restored ant behavior, slot reservation, and strictly isolated counter logic.');
