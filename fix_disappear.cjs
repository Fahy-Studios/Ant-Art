const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// I need to ensure the animation loop properly filters out disappearing ants when they reach progress >= 1.
// In the current runner I wrote:
//   const filtered = next.filter(ant => !(ant.isDisappearing && ant.moveProgress >= 1));
// But wait, the `useEffect` dependency is `[activeBlobs.some(a => a.moveProgress < 1)]`
// Which means if `moveProgress` becomes 1, the loop stops, and `filtered` logic never runs on that frame to remove it.
// To fix this, we should remove the ant when its `moveProgress >= 1` and `isDisappearing` is true.

const oldRunner = `  // Movement animation runner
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

const newRunner = `  // Movement animation runner
  useEffect(() => {
    if (activeBlobs.length === 0) return;
    let frameId: number;
    const step = () => {
        const now = performance.now();
        setActiveBlobs(prev => {
            let changed = false;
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
                changed = true;
                return { ...ant, moveProgress };
            });
            
            // If nothing is animating anymore, stop updating
            if (!changed && !next.some(a => a.isDisappearing && a.moveProgress >= 1)) return prev;

            // Filter out ants that have finished their disappearing animation
            return next.filter(ant => !(ant.isDisappearing && ant.moveProgress >= 1));
        });
        frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [activeBlobs.some(a => a.moveProgress < 1)]);`;

appContent = appContent.replace(oldRunner, newRunner);
fs.writeFileSync(appPath, appContent);

console.log('Fixed disappearance state handling.');
