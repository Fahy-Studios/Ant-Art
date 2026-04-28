const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Add Super Ant powerup button logic
const handleGridClickCode = `
  const handleGridClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!superAntPowerupActive || !canvasRef.current || !level) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Reverse the transformations applied in render
    const scaledX = x / scale;
    const scaledY = y / scale;
    
    const translatedX = scaledX - (CELL_SIZE + GRID_GAP) * 1.5;
    const translatedY = scaledY - (CELL_SIZE + GRID_GAP) * 1.5;
    
    // Find grid col/row
    const col = Math.floor(translatedX / (CELL_SIZE + GRID_GAP));
    const row = Math.floor(translatedY / (CELL_SIZE + GRID_GAP));
    
    if (row >= 0 && row < level.rows && col >= 0 && col < level.cols) {
        const clickedTile = grid[row][col];
        if (clickedTile.state === 'colored') {
            const targetColor = clickedTile.color;
            
            // Clean all cubes of the same color
            let newGrid = [...grid];
            const newDyingTiles: DyingTile[] = [];
            for (let r = 0; r < level.rows; r++) {
                let rowMutated = false;
                for (let c = 0; c < level.cols; c++) {
                    if (newGrid[r][c].state === 'colored' && newGrid[r][c].color === targetColor) {
                        if (!rowMutated) {
                            newGrid[r] = [...newGrid[r]];
                            rowMutated = true;
                        }
                        newGrid[r][c] = { ...newGrid[r][c], state: 'path' };
                        newDyingTiles.push({ id: crypto.randomUUID(), r, c, color: targetColor, startTime: performance.now(), duration: 500 });
                    }
                }
            }
            
            if (newDyingTiles.length > 0) {
               setGrid(newGrid);
               setDyingTiles(prev => [...prev, ...newDyingTiles]);
               playSound(523, 'sine', 0.2); // play sound for cleaning
               
               // Remove ants of the same color from queues
               setQueues(prevQueues => {
                  return prevQueues.map(queue => queue.filter(b => b.color !== targetColor));
               });
               
               // Consume powerup
               setSuperAntPowerupActive(false);
            }
        }
    }
  };
`;

code = code.replace("const handleShuffleQueues = () => {", handleGridClickCode + "\n\n  const handleShuffleQueues = () => {");

// 2. Add onClick to canvas
const canvasRegex = /<canvas\s+ref=\{canvasRef\}\s+width=\{([^\}]+)\}\s+height=\{([^\}]+)\}\s+className="touch-none z-10"\s+style=\{\{\s*position:\s*'relative',\s*zIndex:\s*10,\s*overflow:\s*'visible'\s*\}\}\s*\/>/;
code = code.replace(canvasRegex, 
  '<canvas \n' +
  '             ref={canvasRef} \n' +
  '             width={$1} \n' +
  '             height={$2} \n' +
  '             onClick={handleGridClick}\n' +
  '             className={`touch-none z-10 ${superAntPowerupActive ? \'cursor-pointer\' : \'\'}`} \n' +
  '             style={{ position: \'relative\', zIndex: 10, overflow: \'visible\' }} \n' +
  '          />');

// 3. Add Powerup button
const superAntButtonCode = `
        <div className="flex flex-col items-center">
            <button onClick={() => setSuperAntPowerupActive(!superAntPowerupActive)} className={\`w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] bg-slate-100 rounded-2xl shadow-inner flex flex-col items-center justify-center text-slate-600 relative overflow-hidden transition-all \${superAntPowerupActive ? 'bg-purple-100 ring-2 ring-purple-400 text-purple-600' : 'hover:bg-slate-200'}\`}>
              <Star size={24} strokeWidth={2.5} className={\`mb-0.5 \${superAntPowerupActive ? 'text-purple-500' : 'text-slate-500'}\`} />
              <span className="text-[9px] font-bold uppercase tracking-wider">Super</span>
            </button>
          </div>
`;

code = code.replace(/\{\[4\]\.map\(\(i\) => \(\s*<div key=\{i\} className="flex flex-col items-center">\s*<button disabled className="w-\[52px\] h-\[52px\] sm:w-\[60px\] sm:h-\[60px\] bg-slate-100 rounded-2xl shadow-inner flex flex-col items-center justify-center text-slate-400 relative overflow-hidden opacity-80 cursor-not-allowed">\s*<Lock size=\{20\} strokeWidth=\{2\.5\} className="text-slate-400\/80 mb-0\.5" \/>\s*<span className="text-\[9px\] font-bold uppercase tracking-wider text-slate-400">Locked<\/span>\s*<\/button>\s*<\/div>\s*\)\}/, superAntButtonCode);

fs.writeFileSync('src/App.tsx', code);
console.log('Patched');
