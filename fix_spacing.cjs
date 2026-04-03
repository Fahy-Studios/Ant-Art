const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The layout consists of:
// 1. Header (mb-2 mt-2)
// 2. Canvas Container (flex-1)
// 3. Waiting List (mb-2)
// 4. Queues Container (mt-4)
// 5. Powerups Container (mt-auto mb-2)

// The user feels the spacing between the Grid and Waiting List, and Waiting List and Queues is too big.
// Let's analyze the margins:

// Waiting list container:
// `<div className="w-full max-w-md bg-white/60 backdrop-blur-md p-2 sm:p-3 rounded-[1.25rem] sm:rounded-[1.5rem] shadow-sm border border-white flex justify-center mb-2 z-0 relative overflow-x-auto no-scrollbar shrink-0">`
// Queues container:
// `<div className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-[88px] sm:h-[96px] overflow-hidden items-start px-2 mt-4">`

// The gap between Waiting List and Queues is `mb-2` + `mt-4` = 24px gap.
// Let's change Queues container from `mt-4` to `mt-2`.
appContent = appContent.replace(
  /className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-\[88px\] sm:h-\[96px\] overflow-hidden items-start px-2 mt-4"/,
  `className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-[88px] sm:h-[96px] overflow-hidden items-start px-2 mt-2"`
);

// The gap between Grid and Waiting List:
// The Grid container has no margins itself, but it takes `flex-1`.
// This means the Grid container expands to push the Waiting list down towards the bottom.
// Wait! If the Grid container is `flex-1`, it distributes ANY leftover empty space around the grid canvas.
// If there is too much space, the Grid will sit in the center of its large container, leaving a large empty gap below it before the Waiting List.
// To fix this, we need to change how the layout distributes space.

// If we want the Waiting List and Queues to sit closer to the Grid, we shouldn't use `flex-1` purely on the Grid container if it results in empty space.
// Wait, the grid CAN scale. If it scales to fill the space, it should be flush.
// But we capped the scale: `const minScale = Math.min(scaleX, scaleY, 1) * 0.95;`
// This 0.95 adds a 5% buffer. And if scale reaches 1 (max size on a large phone/tablet), it stops growing, leaving huge empty space.

// Let's group the Grid, Waiting List, and Queues closer together.
// Actually, it's better to add a flexible spacer between the Queues and the Powerups, and remove `flex-1` from the grid container, OR group them into a central `flex-1 justify-center` block.
// Currently the whole app is `flex flex-col items-center`.
// Let's remove `flex-1` from the Grid container so it just takes exactly the space it needs, and add a flexible spacer `flex-1` between Queues and Powerups.

// 1. Grid Container:
appContent = appContent.replace(
  /<div className="flex-1 flex flex-col items-center w-full max-w-md justify-center min-h-0 relative" ref=\{containerRef\}>/,
  `<div className="flex flex-col items-center w-full max-w-md justify-center relative shrink-0" ref={containerRef}>`
);

// 2. Since Grid container is no longer `flex-1`, `containerRef.current.clientHeight` in `updateScale` will be 0 before the canvas renders, which breaks scaling!
// Ah. We need the Grid container to be `flex-1` so we can measure available space.
// BUT instead of centering the canvas inside it (which creates gaps top and bottom), we can align the canvas to the bottom of the container? No, that just moves the gap to the top.

// Wait. If we use `justify-between` or just let `mt-auto` on Powerups handle the bottom gap, what is forcing the gap above the waiting list?
// `justify-center` on the Grid container centers the canvas vertically within its flex-1 space.
// If we change it to `justify-end`, the canvas will sit at the bottom of its container, flush against the waiting list!
appContent = appContent.replace(
  /<div className="flex-1 flex flex-col items-center w-full max-w-md justify-center min-h-0 relative" ref=\{containerRef\}>/,
  `<div className="flex-1 flex flex-col items-center w-full max-w-md justify-end min-h-0 relative" ref={containerRef}>`
);
appContent = appContent.replace(
  /<div className="relative flex flex-col items-center justify-center z-0 w-full h-full">/,
  `<div className="relative flex flex-col items-center justify-end z-0 w-full h-full">`
);

// Also remove the `mb-2` from the relative container inside the Grid. Wait, there is none.
// Let's check the Waiting List container's `mb-2`:
// `<div className="w-full max-w-md bg-white/60... mb-2 ...">`
// Let's remove `mb-2` from the Waiting List to bring it flush with the Queues container.
appContent = appContent.replace(
  /<div className="w-full max-w-md bg-white\/60 backdrop-blur-md p-2 sm:p-3 rounded-\[1\.25rem\] sm:rounded-\[1\.5rem\] shadow-sm border border-white flex justify-center mb-2 z-0 relative overflow-x-auto no-scrollbar shrink-0">/,
  `<div className="w-full max-w-md bg-white/60 backdrop-blur-md p-2 sm:p-3 rounded-[1.25rem] sm:rounded-[1.5rem] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0 mt-4">`
);
// Replaced `mb-2` with `mt-4` to give a bit of space from the Grid, but it's now flush with Queues below it.

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Adjusted flex alignment and margins to close gaps.');
