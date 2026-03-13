const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const newQueueClick = `  const handleQueueClick = (queueIdx: number) => {
    if ((status !== 'selecting_blob' && status !== 'selecting_column') || queues[queueIdx].length === 0) return;
    const blob = queues[queueIdx][0];
    
    if (gameMode === 'clear') {
        const target = findNearestTarget(blob.color);
        if (target) {
            handleAutoLaunch(blob, target, 'queue', queueIdx);
        } else {
            let targetWaitingSlot = -1;
            const newWaitingSlots = [...waitingSlots];
            for(let i = 0; i < level!.cols; i++) {
                if (!newWaitingSlots[i]) {
                    targetWaitingSlot = i;
                    break;
                }
            }
            
            if (targetWaitingSlot !== -1) {
                const startPos = getAbsoluteElementCenter('queue', queueIdx);
                const endPos = getAbsoluteCellCenter(level!.rows, targetWaitingSlot);

                setJumpAnim({
                    startX: startPos.x, startY: startPos.y,
                    endX: endPos.x, endY: endPos.y + 40,
                    progress: 0,
                    blob: blob,
                    targetCol: targetWaitingSlot,
                    targetRow: -1,
                    isBounce: true,
                    finalTargetCol: -1,
                    finalTargetRow: -1
                });
                setStatus('jumping');
                
                const newQueues = [...queues];
                newQueues[queueIdx] = newQueues[queueIdx].slice(1);
                setQueues(newQueues);
                
                playSound(330, 'sine', 0.1);
            } else {
                setStatus('lost');
                setLossReason('Waiting area is full! No matching colors available.');
                playSound(110, 'sawtooth', 0.3);
            }
        }
        return;
    }

    setSelectedBlob({ source: 'queue', index: queueIdx, blob });
    setStatus('selecting_column');
    playSound(440, 'sine', 0.05);
  };`;

code = code.replace(
  /const handleQueueClick = \(queueIdx: number\) => \{[\s\S]*?playSound\(440, 'sine', 0\.05\);\n  \};/,
  newQueueClick
);

const newWaitingSlotSelect = `  const handleWaitingSlotSelect = (slotIdx: number) => {
    if ((status !== 'selecting_blob' && status !== 'selecting_column') || !waitingSlots[slotIdx]) return;
    const blob = waitingSlots[slotIdx];

    if (gameMode === 'clear') {
        const target = findNearestTarget(blob.color);
        if (target) {
            handleAutoLaunch(blob, target, 'waiting', slotIdx);
        } else {
            playSound(220, 'sawtooth', 0.1); // Reject click if no valid target
        }
        return;
    }

    setSelectedBlob({ source: 'waiting', index: slotIdx, blob });
    setStatus('selecting_column');
    playSound(440, 'sine', 0.05);
  };`;

code = code.replace(
  /const handleWaitingSlotSelect = \(slotIdx: number\) => \{[\s\S]*?playSound\(440, 'sine', 0\.05\);\n  \};/,
  newWaitingSlotSelect
);

fs.writeFileSync('src/App.tsx', code);
