const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// I can see the problem!
// In `finishBlobMove` we correctly reserve a slot: `reservedSlotsRef.current.add(targetWaitingSlot);`
// However, when the ant reaches the jump point at `row === DEST_ROW && col === DEST_COL`, it does NOT jump into its `targetWaitingSlot`!
// It just loops over `MAX_WAITING_SLOTS` and grabs the first one that visually doesn't have an ant yet (`!waitingSlots[i]`).
// BUT `waitingSlots[i]` doesn't get visually occupied until the jump animation FINISHES.
// So if two ants reach the jump point simultaneously (or while one is jumping), the second ant will scan `waitingSlots`, see that slot `0` is technically still empty (because ant 1 is still in mid-air), and jump to slot `0` as well!

// The fix: I need to assign the specific `targetWaitingSlot` to the ant object itself in `finishBlobMove` and read that exact slot ID when it jumps.

// 1. Give ActiveBlob the targetWaitingSlot property
appContent = appContent.replace(
    /isExiting\?: boolean;/g,
    "isExiting?: boolean;\n  targetWaitingSlot?: number;"
);

// 2. In finishBlobMove, save the slot to the ant
appContent = appContent.replace(
    /isExiting: true, startTime: performance\.now\(\), duration: 120, moveProgress: 1, prevRow: a\.row, prevCol: a\.col \}/g,
    "isExiting: true, targetWaitingSlot: targetWaitingSlot, startTime: performance.now(), duration: 120, moveProgress: 1, prevRow: a.row, prevCol: a.col }"
);

// 3. In the Thinking Loop, pull `targetWaitingSlot` from the ant instead of scanning.
const oldJumpLogic = `                    // Because we already claimed a spot in finishBlobMove, one MUST be available (or we lost already).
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
                    }`;

const newJumpLogic = `                    if (ant.targetWaitingSlot !== undefined && ant.targetWaitingSlot !== -1) {
                        const startPos = getAbsoluteCellCenter(row, col);
                        const endPos = getAbsoluteElementCenter('waiting', ant.targetWaitingSlot);
                        setJumpAnims(prev => [...prev, { id: crypto.randomUUID(), startX: startPos.x, startY: startPos.y, endX: endPos.x, endY: endPos.y, startTime: performance.now(), duration: 500, progress: 0, blob: { color, digit }, targetCol: ant.targetWaitingSlot, targetRow: -1, isBounce: true, finalTargetCol: -1, finalTargetRow: -1 }]);
                    }`;

appContent = appContent.replace(oldJumpLogic, newJumpLogic);

// Wait, I need to make sure I add `targetWaitingSlot` to `const { id, row... } = ant;` in the loop if needed? No, I used `ant.targetWaitingSlot`. This is perfectly fine.

// Let's also check if there's any duplication of finishBlobMove logic left. I see TWO blocks of code assigning `targetWaitingSlot` in my grep earlier!
const duplicateCheck = appContent.match(/let targetWaitingSlot = -1;/g);
console.log("Found " + duplicateCheck.length + " targetWaitingSlot searches.");

fs.writeFileSync(appPath, appContent);
