const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

const regex = /      if \(digit > 0\) \{\n        let targetWaitingSlot = -1;\n        for\(let i = 0; i < MAX_WAITING_SLOTS; i\+\+\) \{ \n            if\(!waitingSlots\[i\] && !reservedSlotsRef\.current\.has\(i\)\) \{ \n                targetWaitingSlot = i; break; \n            \} \n        \}\n        if\(targetWaitingSlot !== -1\) \{\n            reservedSlotsRef\.current\.add\(targetWaitingSlot\);\n            const startPos = getAbsoluteCellCenter\(row, col\);\n            const endPos = getAbsoluteElementCenter\('waiting', targetWaitingSlot\);\n            setJumpAnims\(prev => \[\.\.\.prev, \{ id: crypto\.randomUUID\(\), startX: startPos\.x, startY: startPos\.y, endX: endPos\.x, endY: endPos\.y, startTime: performance\.now\(\), duration: 500, progress: 0, blob: \{ color, digit \}, targetCol: targetWaitingSlot, targetRow: -1, isBounce: true, finalTargetCol: -1, finalTargetRow: -1 \}\]\);\n        \} else \{ \n            setStatus\('lost'\); \n            setLossReason\('Waiting area is full! Nowhere to place the stuck ant\.'\); \n            playSound\(110, 'sawtooth', 0\.3\); \n        \}\n      \}\n      \n/;

appContent = appContent.replace(regex, "");
fs.writeFileSync(appPath, appContent);
console.log("Deleted old jump code");
