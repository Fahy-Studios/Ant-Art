const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

const regex = /thinkingAnts\.forEach\(ant => \{\s*const \{ id, row, col, color, digit, pathVisited \} = ant;\s*if \(digit <= 0\) \{ finishBlobMove\(ant\); return; \}\s*const neighbors = \[/;

if (regex.test(appContent)) {
    const replacement = `thinkingAnts.forEach(ant => {
            const { id, row, col, color, digit, pathVisited, isExiting } = ant;
            if (digit <= 0 && !isExiting) { finishBlobMove(ant); return; }
            
            if (isExiting) {
                // The destination point is bottom-left (row: level.rows, col: -1)
                const DEST_ROW = level!.rows;
                const DEST_COL = -1;

                if (row === DEST_ROW && col === DEST_COL) {
                    let targetWaitingSlot = -1;
                    for(let i = 0; i < MAX_WAITING_SLOTS; i++) { 
                        if(!waitingSlots[i]) { 
                            targetWaitingSlot = i; break; 
                        } 
                    }
                    if (targetWaitingSlot !== -1) {
                        const startPos = getAbsoluteCellCenter(row, col);
                        const endPos = getAbsoluteElementCenter('waiting', targetWaitingSlot);
                        setJumpAnims(prev => [...prev, { id: crypto.randomUUID(), startX: startPos.x, startY: startPos.y, endX: endPos.x, endY: endPos.y, startTime: performance.now(), duration: 500, progress: 0, blob: { color, digit }, targetCol: targetWaitingSlot, targetRow: -1, isBounce: true, finalTargetCol: -1, finalTargetRow: -1 }]);
                    }
                    setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
                    return;
                }

                let nextR = row;
                let nextC = col;
                let dir = 'down';

                const minR = -1; const maxR = level!.rows;
                const minC = -1; const maxC = level!.cols;

                const onRing = row === minR || row === maxR || col === minC || col === maxC;

                if (onRing) {
                    // Counter-clockwise logic:
                    if (row === minR && col > minC) { nextC = col - 1; dir = 'left'; }
                    else if (col === minC && row < maxR) { nextR = row + 1; dir = 'down'; }
                    else if (row === maxR && col < maxC) { nextC = col + 1; dir = 'right'; }
                    else if (col === maxC && row > minR) { nextR = row - 1; dir = 'up'; }
                } else {
                    // Inside grid: Walk towards the nearest edge.
                    const distTop = row - minR;
                    const distBottom = maxR - row;
                    const distLeft = col - minC;
                    const distRight = maxC - col;
                    
                    const minDist = Math.min(distTop, distBottom, distLeft, distRight);
                    if (minDist === distBottom) { nextR = row + 1; dir = 'down'; }
                    else if (minDist === distLeft) { nextC = col - 1; dir = 'left'; }
                    else if (minDist === distRight) { nextC = col + 1; dir = 'right'; }
                    else { nextR = row - 1; dir = 'up'; }
                }

                setActiveBlobs(prev => prev.map(a => a.id === id ? { ...a, row: nextR, col: nextC, prevRow: row, prevCol: col, startTime: performance.now(), duration: 120, moveProgress: 0, lastDir: dir, prevDir: ant.lastDir, isEating: false } : a));
                return;
            }
            
            const neighbors = [`;

    appContent = appContent.replace(regex, replacement);
    fs.writeFileSync(appPath, appContent);
    console.log('Patched thinking loop.');
} else {
    console.log('Could not find thinking loop.');
}
