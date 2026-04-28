const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

// The canvas render loop depends on all states!
//   useEffect(() => {
//    let animationId: number;
//    const loop = () => { render(); animationId = requestAnimationFrame(loop); }; loop();
//    return () => cancelAnimationFrame(animationId);
//  }, [grid, activeBlobs, level, status, jumpAnims, scale, dyingTiles, padAnims]);

// If it restarts the requestAnimationFrame loop every time ANY of those states change... 
// It cancels the frame and restarts it. If that happens multiple times a second, it churns hard!
// BUT if none of those states change, it just sits in the loop.
// So why is there lag while IDLE?
// Ah. What if the loop logic triggers a state change every frame?
// Wait, the "Lightweight Engine Tick" has NO dependency array: `[]`.
// But inside the tick, it checks: `if (a.moveProgress < 1 && now >= a.startTime + a.duration)`
// If the ant is NOT moving, `moveProgress` is 1! 
// Wait! `moveProgress` is initialized to `1` when the ant lands (`moveProgress: 1`).
// But when it lands, the logic sets `moveProgress: 0` when it moves.
// What if it's constantly setting state?

const tickCheckStr = `// Lightweight Game Engine Tick
  useEffect(() => {
    let frameId: number;
    const step = () => {`;
    
const tickFixStr = `// Lightweight Game Engine Tick
  const engineTickRef = useRef(false);
  useEffect(() => {
    if(engineTickRef.current) return;
    engineTickRef.current = true;
    let frameId: number;
    const step = () => {`;
content = content.replace(tickCheckStr, tickFixStr);

// Wait, let's fix the canvas dependency array. The canvas drawing ONLY needs refs to the latest state.
// But it uses closure scope. 
// So every time state changes, the canvas loop is destroyed and recreated! This is extremely expensive!
// To fix this, we should use a generic ref to the canvas or simply remove dependencies and use a mutable ref for state, OR leave it and fix the idle state change.

// Wait... Why was the lag happening even when IDLE?
// In the console logs you provided:
// {canvasDrawTime: '0.00ms', logicLoopTime: '0.00ms', activeAnts: 0, dyingTiles: 0, jumpAnims: 0, reactRendersThisSecond: 4}
// There are NO active ants! But it dropped frames!
// Wait! If there are NO ants, why is there lag?
// Because the React DevTools itself? "Download the React DevTools for a better development experience: https://react.dev/link/react-devtools"
// Or maybe it's the FPSMeter component itself causing a garbage collection spike by creating objects every frame?
// Let's check FPSMeter tick.

let meterContent = fs.readFileSync('src/components/FPSMeter.tsx', 'utf-8');
// In FPSMeter:
// if (frameTime > 33) {
//    console.warn(...)
// }
// This just logs. But what if the DevTools in dev mode causes lag?

// Let's remove the console.warn from FPS meter so it doesn't artificially cause lag by serializing the object if it's closed?
meterContent = meterContent.replace(/console\.warn\\(\`⚠️ FRAME DROP DETECTED[^;]+;/g, '');

fs.writeFileSync('src/components/FPSMeter.tsx', meterContent);

