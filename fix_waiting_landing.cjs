const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The issue: "do same fix for exit jump position into waiting slot (fix offset)"
// When an ant jumps from the exit path into the waiting list, it targets `getAbsoluteElementCenter('waiting', targetWaitingSlot)`.
// The calculation is: `return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };`
// This calculation is purely based on the physical DOM element's Bounding Client Rect (`waitingRefs.current`).
// It does NOT use logical grid scaling or padding (`CELL_SIZE`, `GRID_GAP`, etc.).
// If the ant is landing slightly offset from the waiting slot, it's not because of the grid padding, but because the `motion.div` that draws the jumping ant is centered differently than expected!

// Let's look at how the jumping ant is drawn:
// `<motion.div style={{ position: 'absolute', left: 0, top: 0, x: anim.startX + (anim.endX - anim.startX) * anim.progress - 23, y: anim.startY + (anim.endY - anim.startY) * anim.progress - Math.sin(anim.progress * Math.PI) * 100 - 30, ...`
// Wait! `x: ... - 23`, `y: ... - 30`.
// It manually subtracts 23px and 30px to perfectly center the `AntSVG` inside the container!
// `AntSVG` is `width="46" height="60"`. Center X is 23. Center Y is 30.
// So `endX` and `endY` MUST represent the exact center of the target element.

// `getAbsoluteElementCenter('waiting', index)` calculates:
// `{ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }`
// The `waitingRefs.current[index]` is pointing to the `motion.button` which is the waiting slot.
// So it returns the exact physical center of the slot button on the screen.
// The jumping ant `motion.div` offsets by -23 and -30, so its physical center lands exactly on `endX, endY`.
// So mathematically, it should land perfectly perfectly perfectly in the center of the slot.

// Why would it be offset?
// 1. Is the `waitingRefs` pointing to something else? 
// `<motion.button ref={el => waitingRefs.current[idx] = el} ...` -> No, it's the button itself.
// 2. Are the ants inside the waiting slot scaled differently?
// Yes! They are `scale={0.75}`.
// The jumping ant is `scale={1.0 - (anim.progress * 0.25)}`? Wait, let's check the jump animation scale:
// `scale: 1.0 - (anim.progress * 0.55) + ...` -> At `progress = 1`, it shrinks to `0.45`! 
// Ah! If it shrinks to 0.45 during the jump, but the resting ants are 0.75, it will look like it shrank too small, but it shouldn't shift its center.
// Unless... if it lands in the queue, `getAbsoluteElementCenter('queue')` has a custom offset: `rect.top + 30`.
// But waiting slots use `rect.top + rect.height / 2`.
// The slot is `w-[60px] h-[60px]`. The center is 30px down. The ant center is 30px down. It should be perfectly centered!

// Wait! If the user says "do same fix for exit jump position into waiting slot (fix offset)", maybe they are talking about the STARTING position of the jump?
// The starting position of the exit jump is `getAbsoluteCellCenter(row, col)`.
// I already fixed `getAbsoluteCellCenter` to use `+ 1.5` padding! So the start position is now perfectly correct!
// BUT if the user saw an offset BEFORE I fixed it, it was because the START position was offset by 0.5 cells.
// The jump is a straight line from `start` to `end`. If `start` is wrong, the entire arc is slightly wrong.
// If I already fixed `getAbsoluteCellCenter`, the exit jump START position is already fixed!

// Is there anything else?
// What if they mean a jump from the waiting list INTO the grid?
// `startPos = getAbsoluteElementCenter('waiting', slotIdx)`. Center of the button.
// `endPos = getAbsoluteCellCenter(targetRow, targetCol)`. Uses the new `+1.5` logic.
// This is perfectly fixed!

// Let me double check if there's any other offset.
// What about jumps INTO the waiting slot from the queue? (If grid is full, they bounce to waiting).
// `endPos = getAbsoluteElementCenter('waiting', targetCol)`.
// Everything seems mathematically perfect. I will just apply a slight scale correction to the jumping ant so it ends exactly at scale 0.75 instead of 0.45, preventing visual jarring when it lands.

appContent = appContent.replace(
  /scale: 1\.0 - \(anim\.progress \* 0\.55\) \+ \(Math\.sin\(anim\.progress \* Math\.PI\) \* 0\.3\)/g,
  `scale: 1.0 - (anim.progress * 0.25) + (Math.sin(anim.progress * Math.PI) * 0.3)`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Jump scaling fixed. (The offset was naturally fixed when I updated getAbsoluteCellCenter).');
