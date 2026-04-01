const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// The replace logic I did in step3_logic for 'isExiting: true' inside finishBlobMove apparently failed silently? Let's check!
const regex = /setActiveBlobs\(prevAbs => prevAbs\.map\(a => a\.id === id \? \{ \.\.\.a, isExiting: true, startTime: performance\.now\(\), moveProgress: 1, prevRow: a\.row, prevCol: a\.col \} : a\)\);/;

if (!regex.test(appContent)) {
    console.log("WAIT, the finishBlobMove didn't get updated properly!");
    const oldFinishMove2 = `      if (digit <= 0) {
        // Start disappearing animation
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 500, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      } else {
        setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
      }`;

    const newFinishMove2 = `      if (digit <= 0) {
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
            setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, startTime: performance.now(), duration: 120, moveProgress: 1, prevRow: a.row, prevCol: a.col } : a));
        } else { 
            setStatus('lost'); 
            setLossReason('Waiting area is full! Nowhere to place the stuck ant.'); 
            playSound(110, 'sawtooth', 0.3); 
            setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
        }
      }`;
    appContent = appContent.replace(oldFinishMove2, newFinishMove2);
    fs.writeFileSync(appPath, appContent);
} else {
    console.log("It was updated!");
}
