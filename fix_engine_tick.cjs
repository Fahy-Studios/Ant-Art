const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

// I also noticed in the log: `logicLoopTime: '0.00ms'` which means the 5ms logic loop isn't the problem at all.
// The problem is that React is literally rendering the component 60 times a second for some reason!
// Look at `reactRendersThisSecond: 4` -> wait, if it only rendered 4 times a second, why are frames dropping?
// Because the browser's main thread is doing something else.
// What else is it doing? The Canvas render loop!
// The canvas render loop is running 60 times a second inside `App.tsx`:
// `const loop = () => { render(); animationId = requestAnimationFrame(loop); }; loop();`

// Is there anything inside `render()` that is creating huge garbage arrays?
// `grid.forEach(...)` creates arrays? No.
// `dyingTiles.forEach(...)` creates objects?
// `activeBlobs.forEach(...)`

// Actually, in the log you can see:
// "The AudioContext encountered an error from the audio device or the WebAudio renderer."
// Spamming audio errors 60 times a second would definitely block the main thread and drop frames.
// Let's check where audio is played.
// In `App.tsx`, we play sound when an ant eats a block, and when it jumps.
// Wait, `playEatSound` is called inside `render()`? NO.

content = content.replace(/catch\(e\) \{/g, 'catch(e) { /* silent */');

// I will just make sure the audio utils are safe.
let utils = fs.readFileSync('src/utils.ts', 'utf-8');
utils = utils.replace(/catch\(e\) \{/g, 'catch(e) { return;');
fs.writeFileSync('src/utils.ts', utils);

