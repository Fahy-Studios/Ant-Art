const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// 1. Remove the early assignment in finishBlobMove
const oldFinishBlobRegex = /if \(digit <= 0\) \{\s*\/\/ Start disappearing animation\s*setActiveBlobs\(prevAbs => prevAbs\.map\(a => a\.id === id \? \{ \.\.\.a, isDisappearing: true, startTime: performance\.now\(\), duration: 500, moveProgress: 0, prevRow: a\.row, prevCol: a\.col \} : a\)\);\s*\} else \{\s*\/\/ Ant needs to exit to the waiting area!\s*let targetWaitingSlot = -1;\s*for\(let i = 0; i < MAX_WAITING_SLOTS; i\+\+\) \{\s*if\(!waitingSlots\[i\] && !reservedSlotsRef\.current\.has\(i\)\) \{\s*targetWaitingSlot = i; break;\s*\}\s*\}\s*if\(targetWaitingSlot !== -1\) \{\s*reservedSlotsRef\.current\.add\(targetWaitingSlot\);\s*setActiveBlobs\(prevAbs => prevAbs\.map\(a => a\.id === id \? \{ \.\.\.a, isExiting: true, targetWaitingSlot: targetWaitingSlot, startTime: performance\.now\(\), duration: 120, moveProgress: 1, prevRow: a\.row, prevCol: a\.col \} : a\)\);\s*\} else \{\s*setStatus\('lost'\);\s*setLossReason\('Waiting area is full! Nowhere to place the stuck ant\.'\);\s*playSound\(110, 'sawtooth', 0\.3\);\s*setActiveBlobs\(prevAbs => prevAbs\.filter\(a => a\.id !== id\)\);\s*\}\s*\}/;

const newFinishBlob = `if (digit <= 0) {
        // Start disappearing animation
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 500, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      } else {
        // Ant needs to exit to the waiting area! Wait until it reaches the corner to assign slot.
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, startTime: performance.now(), duration: 120, moveProgress: 1, prevRow: a.row, prevCol: a.col } : a));
      }`;

appContent = appContent.replace(oldFinishBlobRegex, newFinishBlob);

// 2. Add the assignment at the jump coordinate
const oldJumpRegex = /if \(row === DEST_ROW && col === DEST_COL\) \{\s*\/\/ Reached the jump point! Find our reserved slot and jump\.\s*let targetWaitingSlot = -1;\s*if \(ant\.targetWaitingSlot !== undefined && ant\.targetWaitingSlot !== -1\) \{\s*const startPos = getAbsoluteCellCenter\(row, col\);\s*const endPos = getAbsoluteElementCenter\('waiting', ant\.targetWaitingSlot\);\s*setJumpAnims\(prev => \[\.\.\.prev, \{ id: crypto\.randomUUID\(\), startX: startPos\.x, startY: startPos\.y, endX: endPos\.x, endY: endPos\.y, startTime: performance\.now\(\), duration: 500, progress: 0, blob: \{ color, digit \}, targetCol: ant\.targetWaitingSlot, targetRow: -1, isBounce: true, finalTargetCol: -1, finalTargetRow: -1 \}\]\);\s*\}\s*\/\/ Remove ant from grid\s*setActiveBlobs\(prevAbs => prevAbs\.filter\(a => a\.id !== id\)\);\s*return;\s*\}/;

const newJump = `if (row === DEST_ROW && col === DEST_COL) {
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

appContent = appContent.replace(oldJumpRegex, newJump);

fs.writeFileSync(appPath, appContent);
console.log('Successfully deferred slot assignment to the jump moment.');
