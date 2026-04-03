const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Calculate the real-time active ants count (Exiting ants now count towards the limit!)
appContent = appContent.replace(
  /const containerRef = useRef<HTMLDivElement>\(null\);/,
  `// Every ant that isn't disappearing or bouncing back to waiting list counts towards the 5 limit
  const currentActiveCount = activeBlobs.filter(a => !a.isDisappearing).length + jumpAnims.filter(a => !a.isBounce).length;
  const containerRef = useRef<HTMLDivElement>(null);`
);

// 2. Replace the old limit checks
appContent = appContent.replace(
  /activeBlobs\.filter\(a => !a\.isExiting\)\.length \+ jumpAnims\.length >= MAX_SIMULTANEOUS_ANTS/g,
  `currentActiveCount >= MAX_SIMULTANEOUS_ANTS`
);

// 3. Update Exiting Destination target from (-1) to (level.cols - 1)
appContent = appContent.replace(
  /const DEST_COL = -1;/g,
  `const DEST_COL = level!.cols - 1;`
);

// 4. Update the edge walking logic: if ant is on bottom edge, it needs to walk right towards OUT pad
appContent = appContent.replace(
  /\/\/ Follow bottom edge to the left \(-1\)\s*if \(col > -1\) \{ nextC = col - 1; dir = 'left'; \}/,
  `// Follow bottom edge to the right towards OUT pad (level!.cols - 1)
                    if (col < level!.cols - 1) { nextC = col + 1; dir = 'right'; }
                    else if (col > level!.cols - 1) { nextC = col - 1; dir = 'left'; } // Just in case it somehow lands too far right`
);

// 5. Update standard BFS to allow walking ON the IN and OUT pads. 
// The ants can already walk on `n.r === level!.rows && n.c >= -1 && n.c <= level!.cols`
// Because `n.c <= level!.cols` covers the right side, it will naturally walk over `col: level.cols - 1` just fine.

// 6. Draw the physical IN and OUT pads on the canvas
const renderTarget = /\/\/ Draw dying tiles/;
const renderPads = `// Draw Entry (IN) pad
      if (level) {
          const entryPx = 0 * (CELL_SIZE + GRID_GAP);
          const entryPy = level.rows * (CELL_SIZE + GRID_GAP);
          const radius = 12;
          
          // IN Pad (Green)
          ctx.fillStyle = '#4ade80'; 
          ctx.beginPath(); ctx.roundRect(entryPx, entryPy, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.3)'; 
          ctx.beginPath(); ctx.roundRect(entryPx, entryPy, CELL_SIZE, CELL_SIZE/2, {tl: radius, tr: radius, bl: 0, br: 0}); ctx.fill();
          ctx.fillStyle = '#14532d'; ctx.font = '900 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('IN', entryPx + CELL_SIZE/2, entryPy + CELL_SIZE/2 + 2);

          // OUT Pad (Red)
          const exitPx = (level.cols - 1) * (CELL_SIZE + GRID_GAP);
          const exitPy = level.rows * (CELL_SIZE + GRID_GAP);
          ctx.fillStyle = '#f87171';
          ctx.beginPath(); ctx.roundRect(exitPx, exitPy, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.3)'; 
          ctx.beginPath(); ctx.roundRect(exitPx, exitPy, CELL_SIZE, CELL_SIZE/2, {tl: radius, tr: radius, bl: 0, br: 0}); ctx.fill();
          ctx.fillStyle = '#7f1d1d'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('OUT', exitPx + CELL_SIZE/2, exitPy + CELL_SIZE/2 + 2);
      }

      // Draw dying tiles`;
appContent = appContent.replace(renderTarget, renderPads);

// 7. Inject Live Counter next to Level title in Header
const headerTarget = /<h1 className="text-xl font-black text-slate-800 tracking-tight">Level \{currentLevelNumber\}<\/h1>/;
const headerReplacement = `<div className="flex flex-col items-center">
          <h1 className="text-xl font-black text-slate-800 tracking-tight leading-none">Level {currentLevelNumber}</h1>
          <span className={\`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mt-1 \${currentActiveCount >= MAX_SIMULTANEOUS_ANTS ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}\`}>
             Traffic: {currentActiveCount} / {MAX_SIMULTANEOUS_ANTS}
          </span>
        </div>`;
appContent = appContent.replace(headerTarget, headerReplacement);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Entry/Exit pads, traffic limits, and counter implemented successfully.');
