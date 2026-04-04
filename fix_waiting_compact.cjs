const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

const oldHandle = `  const handleWaitingSlotSelect = (slotIdx: number) => {
    if (activeCounter >= MAX_SIMULTANEOUS_ANTS) return;
    if (!waitingSlots[slotIdx]) return;
    const blob = waitingSlots[slotIdx];
    
    const target = findNearestTarget(blob.color);
    if (target) { 
        startJumpAnim(blob, -1, level!.rows, 'waiting', slotIdx, false, target.c, target.r);
        setWaitingSlots(prev => { const next = [...prev]; next[slotIdx] = undefined as any; return next; });
        reservedSlotsRef.current.delete(slotIdx); // Free up the reservation!
        playSound(440, 'square', 0.1);
    } else { playSound(220, 'sawtooth', 0.1); }
  };`;

const newHandle = `  const handleWaitingSlotSelect = (slotIdx: number) => {
    if (activeCounter >= MAX_SIMULTANEOUS_ANTS) return;
    if (!waitingSlots[slotIdx]) return;
    const blob = waitingSlots[slotIdx];
    
    const target = findNearestTarget(blob.color);
    if (target) { 
        // 1. Re-map reserved slots to shift left
        const newReserved = new Set<number>();
        reservedSlotsRef.current.forEach(slot => {
            if (slot < slotIdx) newReserved.add(slot);
            else if (slot > slotIdx) newReserved.add(slot - 1);
        });
        reservedSlotsRef.current = newReserved;

        // 2. Shift mid-air bouncing ants
        setJumpAnims(prev => prev.map(ja => {
            if (ja.isBounce && ja.targetCol > slotIdx) {
                const newEndPos = getAbsoluteElementCenter('waiting', ja.targetCol - 1);
                return { ...ja, targetCol: ja.targetCol - 1, endX: newEndPos.x, endY: newEndPos.y };
            }
            return ja;
        }));

        // 3. Shift reserved targets for exiting ants
        setActiveBlobs(prev => prev.map(a => {
            if (a.isExiting && a.targetWaitingSlot !== undefined && a.targetWaitingSlot > slotIdx) {
                return { ...a, targetWaitingSlot: a.targetWaitingSlot - 1 };
            }
            return a;
        }));

        // 4. Launch the clicked ant
        startJumpAnim(blob, -1, level!.rows, 'waiting', slotIdx, false, target.c, target.r);
        
        // 5. Shift sitting ants
        let newWaitingSlots = [...waitingSlots];
        newWaitingSlots[slotIdx] = undefined as any;
        
        for (let i = slotIdx + 1; i < MAX_WAITING_SLOTS; i++) {
            if (newWaitingSlots[i]) {
                const shiftingBlob = newWaitingSlots[i];
                startJumpAnim(shiftingBlob, i - 1, -1, 'waiting', i, true, -1, -1);
                newWaitingSlots[i] = undefined as any;
                reservedSlotsRef.current.add(i - 1); // Protect its new landing spot
            }
        }
        setWaitingSlots(newWaitingSlots);
        
        playSound(440, 'square', 0.1);
    } else { 
        playSound(220, 'sawtooth', 0.1); 
    }
  };`;

appContent = appContent.replace(oldHandle, newHandle);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Waiting list auto-compact logic implemented.');
