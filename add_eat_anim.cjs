const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Add DyingTile Interface
appContent = appContent.replace(
  /const MAX_SIMULTANEOUS_ANTS = 5;/,
  `const MAX_SIMULTANEOUS_ANTS = 5;\n\ninterface DyingTile {\n  id: string;\n  r: number;\n  c: number;\n  color: string;\n  startTime: number;\n  duration: number;\n}`
);

// 2. Add DyingTiles State
appContent = appContent.replace(
  /const \[jumpAnims, setJumpAnims\] = useState<JumpAnimation\[\]>\(\[\]\);/,
  `const [jumpAnims, setJumpAnims] = useState<JumpAnimation[]>([]);\n  const [dyingTiles, setDyingTiles] = useState<DyingTile[]>([]);`
);

// 3. Reset State on Init
appContent = appContent.replace(
  /setJumpAnims\(\[\]\);\n\s*setLossReason\(''\);/,
  `setJumpAnims([]);\n    setDyingTiles([]);\n    setLossReason('');`
);

// 4. Trigger on Landing Jump
appContent = appContent.replace(
  /isEating = true;\n\s*playSound\(523, 'sine', 0\.1\);/g,
  `isEating = true;\n                          playSound(523, 'sine', 0.1);\n                          const newDt: DyingTile = { id: crypto.randomUUID(), r: targetRow, c: targetCol, color: landingTile.color, startTime: performance.now(), duration: 250 };\n                          setDyingTiles(prev => [...prev.filter(dt => performance.now() - dt.startTime < 1000), newDt]);`
);

// 5. Assign Color to Mutation Payload
appContent = appContent.replace(
  /gridMutations\.set\(key, \{ r: move\.r, c: move\.c, state: 'path' \}\);/g,
  `gridMutations.set(key, { r: move.r, c: move.c, state: 'path', color: grid[move.r][move.c].color });`
);

// 6. Trigger on Movement
appContent = appContent.replace(
  /if \(gridMutations\.size > 0\) \{\n\s*setGrid\(prevGrid => \{/g,
  `if (gridMutations.size > 0) {
            const newDying: DyingTile[] = [];
            gridMutations.forEach(mut => {
                newDying.push({ id: crypto.randomUUID(), r: mut.r, c: mut.c, color: mut.color, startTime: performance.now(), duration: 250 });
            });
            setDyingTiles(prev => [...prev.filter(dt => performance.now() - dt.startTime < 1000), ...newDying]);
            
            setGrid(prevGrid => {`
);

// 7. Render Loop Injection
const renderInjection = `});
      });

      // Draw dying tiles
      dyingTiles.forEach(dt => {
          const now = performance.now();
          const p = Math.min((now - dt.startTime) / dt.duration, 1);
          if (p >= 1) return;
          
          const px = dt.c * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
          const py = dt.r * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
          const radius = 12;
          
          // Animation curves: cubic scale down, quadratic rotation
          const scaleAnim = 1 - Math.pow(p, 3); 
          const rotationAnim = Math.pow(p, 2) * (Math.PI / 2); // 90 degree twist
          
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rotationAnim);
          ctx.scale(scaleAnim, scaleAnim);
          
          ctx.fillStyle = dt.color; 
          ctx.beginPath(); 
          ctx.roundRect(-CELL_SIZE/2, -CELL_SIZE/2, CELL_SIZE, CELL_SIZE, radius); 
          ctx.fill();
          
          ctx.fillStyle = 'rgba(255,255,255,0.2)'; 
          ctx.beginPath(); 
          ctx.roundRect(-CELL_SIZE/2, -CELL_SIZE/2, CELL_SIZE, CELL_SIZE/2, {tl: radius, tr: radius, bl: 0, br: 0}); 
          ctx.fill();
          
          ctx.restore();
      });

      activeBlobs.forEach(ant => {`;

appContent = appContent.replace(
  /\}\);\n\s*\}\);\n\s*activeBlobs\.forEach\(ant => \{/g,
  renderInjection
);

// 8. Add dependency to render effect
appContent = appContent.replace(
  /\}, \[grid, activeBlobs, level, status, jumpAnims, scale\]\);/g,
  `}, [grid, activeBlobs, level, status, jumpAnims, scale, dyingTiles]);`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Eating animation implemented successfully.');
