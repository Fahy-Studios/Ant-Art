const fs = require('fs');

const filePath = 'src/App.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const queueSearch = `
    const target = findNearestTarget(blob.color);
    if (target) {
        startJumpAnim(blob, -1, level!.rows, 'queue', queueIdx, false, target.c, target.r); 
        setQueues(prev => { const next = [...prev]; next[queueIdx] = next[queueIdx].slice(1); return next; });
        playSound(440, 'square', 0.1);
    } else {
        let targetWaitingSlot = -1;
        for(let i = 0; i < MAX_WAITING_SLOTS; i++) { 
            // Check both actual state and the local reserved ref
            if (!waitingSlots[i] && !reservedSlotsRef.current.has(i)) { 
                targetWaitingSlot = i; 
                break; 
            } 
        }
        if (targetWaitingSlot !== -1) {
            reservedSlotsRef.current.add(targetWaitingSlot); // Mark as claimed!
            startJumpAnim(blob, targetWaitingSlot, -1, 'queue', queueIdx, true, -1, -1);
            setQueues(prev => { const next = [...prev]; next[queueIdx] = next[queueIdx].slice(1); return next; });
            playSound(330, 'sine', 0.1);
        } else {
            setStatus('lost'); setLossReason('Waiting area is full! No matching colors available.'); playSound(110, 'sawtooth', 0.3);
        }
    }
`;

const queueReplace = `
    const target = findNearestTarget(blob.color);
    // Always launch to the IN pad! If there's no target, it will follow the outer edge and exit.
    startJumpAnim(blob, -1, level!.rows, 'queue', queueIdx, false, target ? target.c : -1, target ? target.r : -1); 
    setQueues(prev => { const next = [...prev]; next[queueIdx] = next[queueIdx].slice(1); return next; });
    playSound(440, 'square', 0.1);
`;

content = content.replace(queueSearch, queueReplace);

const waitingSearch = `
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
`;

const waitingReplace = `
    const target = findNearestTarget(blob.color);
    
    // Always launch to the IN pad! 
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
    startJumpAnim(blob, -1, level!.rows, 'waiting', slotIdx, false, target ? target.c : -1, target ? target.r : -1);
    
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
`;

content = content.replace(waitingSearch, waitingReplace);

fs.writeFileSync(filePath, content);
console.log("Replaced launch logic");
