const fs = require('fs');

const typesPath = 'src/types.ts';
let typesContent = fs.readFileSync(typesPath, 'utf8');

if (!typesContent.includes('isDisappearing?: boolean;')) {
    typesContent = typesContent.replace('isEating?: boolean;', 'isEating?: boolean;\n  isDisappearing?: boolean;');
    fs.writeFileSync(typesPath, typesContent);
}

const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// 1. Update Movement animation runner to handle removal of disappeared ants
const oldRunner = `  // Movement animation runner
  useEffect(() => {
    if (activeBlobs.length === 0) return;
    let frameId: number;
    const step = () => {
        const now = performance.now();
        setActiveBlobs(prev => prev.map(ant => {
            if (ant.moveProgress >= 1) return ant;
            const elapsed = now - ant.startTime;
            const p = Math.min(elapsed / ant.duration, 1);
            let moveProgress = p;
            if (ant.isEating) {
                // Accelerate effect for eating
                moveProgress = p * p * p;
            } else {
                // Smooth linear for non-eating
                moveProgress = p;
            }
            return { ...ant, moveProgress };
        }));
        frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [activeBlobs.some(a => a.moveProgress < 1)]);`;

const newRunner = `  // Movement animation runner
  useEffect(() => {
    if (activeBlobs.length === 0) return;
    let frameId: number;
    const step = () => {
        const now = performance.now();
        setActiveBlobs(prev => {
            const next = prev.map(ant => {
                if (ant.moveProgress >= 1) return ant;
                const elapsed = now - ant.startTime;
                const p = Math.min(elapsed / ant.duration, 1);
                let moveProgress = p;
                if (ant.isEating && !ant.isDisappearing) {
                    moveProgress = p * p * p;
                } else {
                    moveProgress = p;
                }
                return { ...ant, moveProgress };
            });
            // Filter out ants that have finished their disappearing animation
            const filtered = next.filter(ant => !(ant.isDisappearing && ant.moveProgress >= 1));
            // Only update state if something changed to avoid unnecessary re-renders
            if (JSON.stringify(prev) !== JSON.stringify(filtered)) return filtered;
            return prev;
        });
        frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [activeBlobs.some(a => a.moveProgress < 1)]);`;

appContent = appContent.replace(oldRunner, newRunner);

// 2. Update finishBlobMove
const oldFinishMove = `      if (digit > 0) {
        let targetWaitingSlot = -1;
        for(let i = 0; i < MAX_WAITING_SLOTS; i++) { 
            // Also check reservation here when returning from grid!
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
      }
      setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));`;

const newFinishMove = `      if (digit > 0) {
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
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 1000, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      }`;

appContent = appContent.replace(oldFinishMove, newFinishMove);

// 3. Prevent disappearing ants from "thinking"
appContent = appContent.replace(
    `const thinkingAnts = activeBlobs.filter(a => a.moveProgress === 1);`,
    `const thinkingAnts = activeBlobs.filter(a => a.moveProgress === 1 && !a.isDisappearing);`
);

// 4. Update the render loop in App.tsx to include the rotation/scale effect for disappearing
const oldCanvasRender = `        let scaleMultiplier = 1;
        if (ant.isEating) {
            // Pounce effect: swells up significantly during the windup, then snaps down
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.4;
        } else {
            // Walk effect: slight bouncy squash/stretch
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.1;
        }
        drawAntOnCanvas(ctx, bx, by, ant.color, ant.digit, rotation, scaleMultiplier);`;

const newCanvasRender = `        let scaleMultiplier = 1;
        let finalRotation = rotation;
        
        if (ant.isDisappearing) {
            // Disappearing effect: jump (expand), rotate around itself multiple times, then shrink to 0
            // p goes from 0 to 1 over 1000ms
            
            // Spin: rotate 3 full times (Math.PI * 6)
            finalRotation = rotation + (p * Math.PI * 6);
            
            // Scale: jump up to 1.5x at p=0.3, then shrink down to 0 at p=1
            if (p < 0.3) {
                // Expanding phase (0 to 0.3)
                const expandP = p / 0.3;
                // Ease out sine for pop effect
                scaleMultiplier = 1 + Math.sin(expandP * (Math.PI / 2)) * 0.5; 
            } else {
                // Shrinking phase (0.3 to 1)
                const shrinkP = (p - 0.3) / 0.7;
                // Ease in sine
                scaleMultiplier = 1.5 * (1 - Math.pow(shrinkP, 2));
            }
        } else if (ant.isEating) {
            // Pounce effect
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.4;
        } else {
            // Walk effect
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.1;
        }
        
        // Prevent drawing if scale is too small or negative
        if (scaleMultiplier > 0.01) {
            drawAntOnCanvas(ctx, bx, by, ant.color, ant.digit, finalRotation, scaleMultiplier);
        }`;

appContent = appContent.replace(oldCanvasRender, newCanvasRender);

fs.writeFileSync(appPath, appContent);
console.log('Added disappearing animation.');
