const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

const regex = /if \(digit > 0\) \{\s*let targetWaitingSlot = -1;\s*for\(let i = 0; i < MAX_WAITING_SLOTS; i\+\+\) \{\s*if\(!waitingSlots\[i\] && !reservedSlotsRef\.current\.has\(i\)\) \{\s*targetWaitingSlot = i; break;\s*\}\s*\}\s*if\(targetWaitingSlot !== -1\) \{\s*reservedSlotsRef\.current\.add\(targetWaitingSlot\);\s*const startPos = getAbsoluteCellCenter\(row, col\);\s*const endPos = getAbsoluteElementCenter\('waiting', targetWaitingSlot\);\s*setJumpAnims\(prev => \[\.\.\.prev, \{ id: crypto\.randomUUID\(\), startX: startPos\.x, startY: startPos\.y, endX: endPos\.x, endY: endPos\.y, startTime: performance\.now\(\), duration: 500, progress: 0, blob: \{ color, digit \}, targetCol: targetWaitingSlot, targetRow: -1, isBounce: true, finalTargetCol: -1, finalTargetRow: -1 \}\]\);\s*\} else \{\s*setStatus\('lost'\);\s*setLossReason\('Waiting area is full! Nowhere to place the stuck ant\.'\);\s*playSound\(110, 'sawtooth', 0\.3\);\s*\}\s*\}/;

if (regex.test(appContent)) {
    console.log("Found the rogue old logic!");
    const replacement = `if (digit > 0) {
        let targetWaitingSlot = -1;
        for(let i = 0; i < MAX_WAITING_SLOTS; i++) { 
            if(!waitingSlots[i] && !reservedSlotsRef.current.has(i)) { 
                targetWaitingSlot = i; break; 
            } 
        }
        if(targetWaitingSlot !== -1) {
            reservedSlotsRef.current.add(targetWaitingSlot);
            setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, startTime: performance.now(), duration: 120, moveProgress: 1, prevRow: a.row, prevCol: a.col } : a));
        } else { 
            setStatus('lost'); 
            setLossReason('Waiting area is full! Nowhere to place the stuck ant.'); 
            playSound(110, 'sawtooth', 0.3); 
            setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
        }
      }`;
    appContent = appContent.replace(regex, replacement);
    fs.writeFileSync(appPath, appContent);
} else {
    console.log("Could not find the duplicate logic block. Something is really weird.");
}
