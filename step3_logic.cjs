const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// 1. Update finishBlobMove
const oldFinishMove = `      if (digit > 0) {
        let targetWaitingSlot = -1;
        for(let i = 0; i < MAX_WAITING_SLOTS; i++) { 
            if(!waitingSlots[i] && !reservedSlotsRef.current.has(i)) { 
                targetWaitingSlot = i; break; 
            } 
        }
        if(targetWaitingSlot !== -1) {
            reservedSlotsRef.current.add(targetWaitingSlot);
            const startPos = getAbsoluteCellCenter(row, col);
            const endPos = getAbsoluteElementCenter('waiting', targetWaitingSlot);
            setJumpAnims(prev => [...prev, { id: crypto.randomUUID(), startX: startPos.x, startY: startPos.y, endX: endPos.x, endY: endPos.y, startTime: performance.now(), duration: 500, progress: 0, blob: { color, digit }, targetCol: targetWaitingSlot, targetRow: -1, isBounce: true, finalTargetCol: -1, finalTargetRow: -1 }]);
        } else { 
            setStatus('lost'); 
            setLossReason('Waiting area is full! Nowhere to place the stuck ant.'); 
            playSound(110, 'sawtooth', 0.3); 
        }
        setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
      } else {
        // Start disappearing animation
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 500, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      }`;

const newFinishMove = `      if (digit > 0) {
        // We do NOT reserve a slot here. We just mark the ant as exiting.
        // It will walk to the destination point (row: level.rows, col: -1) and THEN reserve a slot and jump.
        // Wait, if 10 ants start exiting, but there are only 7 slots, they might walk all the way there and THEN fail!
        // To be safe, we DO reserve a slot now so we know the game is lost before waiting for the animation.
        let targetWaitingSlot = -1;
        for(let i = 0; i < MAX_WAITING_SLOTS; i++) { 
            if(!waitingSlots[i] && !reservedSlotsRef.current.has(i)) { 
                targetWaitingSlot = i; break; 
            } 
        }
        if(targetWaitingSlot !== -1) {
            reservedSlotsRef.current.add(targetWaitingSlot); // Claim the spot so others don't take it
            // Transition ant to "exiting" mode
            setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, startTime: performance.now(), moveProgress: 1, prevRow: a.row, prevCol: a.col } : a));
        } else { 
            setStatus('lost'); 
            setLossReason('Waiting area is full! Nowhere to place the stuck ant.'); 
            playSound(110, 'sawtooth', 0.3); 
            setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
        }
      } else {
        // Start disappearing animation
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 500, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      }`;

appContent = appContent.replace(oldFinishMove, newFinishMove);

// 2. Add Exiting Logic to Movement Thinking Loop
// Currently the thinking logic filters OUT `isDisappearing`. We should NOT filter out `isExiting`.
const oldThinkingInit = `  // Movement Thinking logic
  useEffect(() => {
    const thinkingAnts = activeBlobs.filter(a => a.moveProgress === 1 && !a.isDisappearing);
    if (thinkingAnts.length === 0) return;`;

const newThinkingInit = `  // Movement Thinking logic
  useEffect(() => {
    const thinkingAnts = activeBlobs.filter(a => a.moveProgress === 1 && !a.isDisappearing);
    if (thinkingAnts.length === 0) return;`;

// Before running the eating/pathfinding, check if exiting
const oldThinkingLoopStart = `        thinkingAnts.forEach(ant => {
            const { id, row, col, color, digit, pathVisited } = ant;
            if (digit <= 0) { finishBlobMove(ant); return; }
            
            const neighbors = [{ r: row - 1, c: col, dir: 'up' }, { r: row, c: col + 1, dir: 'right' }, { r: row, c: col - 1, dir: 'left' }, { r: row + 1, c: col, dir: 'down' }];`;

const newThinkingLoopStart = `        thinkingAnts.forEach(ant => {
            const { id, row, col, color, digit, pathVisited, isExiting } = ant;
            if (digit <= 0 && !isExiting) { finishBlobMove(ant); return; }
            
            if (isExiting) {
                // The destination point to jump from is bottom-left (row: level.rows, col: -1)
                const DEST_ROW = level!.rows;
                const DEST_COL = -1;

                if (row === DEST_ROW && col === DEST_COL) {
                    // Reached the jump point! Find our reserved slot and jump.
                    let targetWaitingSlot = -1;
                    // Because we already claimed a spot in finishBlobMove, one MUST be available (or we lost already).
                    // We'll just grab the first available visually. We don't need to know the exact one reserved, because all reserved slots are visually identical until occupied.
                    // Wait, actually, the easiest way is just to take the first strictly empty slot.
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
                    // Remove ant from grid
                    setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
                    return;
                }

                // If not at destination, we must navigate counter-clockwise along the perimeter.
                // Determine our next move.
                let nextR = row;
                let nextC = col;
                let dir = 'down';

                // We define the outer ring bounds: r from -1 to level.rows, c from -1 to level.cols
                const minR = -1; const maxR = level!.rows;
                const minC = -1; const maxC = level!.cols;

                // Are we ON the outer ring?
                const onRing = row === minR || row === maxR || col === minC || col === maxC;

                if (onRing) {
                    // Follow counter-clockwise path:
                    // Top edge (-1, c) moves Left
                    if (row === minR && col > minC) { nextC = col - 1; dir = 'left'; }
                    // Left edge (r, -1) moves Down
                    else if (col === minC && row < maxR) { nextR = row + 1; dir = 'down'; }
                    // Bottom edge (maxR, c) moves Right
                    else if (row === maxR && col < maxC) { nextC = col + 1; dir = 'right'; }
                    // Right edge (r, maxC) moves Up
                    else if (col === maxC && row > minR) { nextR = row - 1; dir = 'up'; }
                } else {
                    // We are inside the grid!
                    // Walk straight downwards to exit the grid.
                    // (Or, to be more robust, find the absolute shortest path to any outer ring tile)
                    // For simplicity, just walk towards the nearest edge.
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
                return; // Skip normal eating logic!
            }
            
            const neighbors = [{ r: row - 1, c: col, dir: 'up' }, { r: row, c: col + 1, dir: 'right' }, { r: row, c: col - 1, dir: 'left' }, { r: row + 1, c: col, dir: 'down' }];`;

appContent = appContent.replace(oldThinkingLoopStart, newThinkingLoopStart);

fs.writeFileSync(appPath, appContent);
console.log('Updated exiting logic.');
