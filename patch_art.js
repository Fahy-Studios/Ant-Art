const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Color Palette Adjustment
code = code.replace(
    "const l = generateLevel(lvlNum, Date.now() + lvlNum, gameMode === 'clear');",
    `const l = generateLevel(lvlNum, Date.now() + lvlNum, gameMode === 'clear');
    
    // Override colors for pastel style
    const pastelColors = ['#14b8a6', '#f43f5e', '#f59e0b', '#3b82f6', '#d946ef', '#a855f7'];
    
    // Remap grid colors
    if (l.gridColors) {
        for(let r=0; r<l.rows; r++) {
            for(let c=0; c<l.cols; c++) {
               const oldColor = l.gridColors[r][c];
               let idx = 0;
               if (oldColor.includes('ef4444')) idx = 1; // pink/red
               else if (oldColor.includes('3b82f6')) idx = 3; // blue
               else if (oldColor.includes('10b981')) idx = 0; // teal/green
               else if (oldColor.includes('f59e0b')) idx = 2; // yellow/amber
               else if (oldColor.includes('8b5cf6')) idx = 5; // purple
               l.gridColors[r][c] = pastelColors[idx % pastelColors.length];
            }
        }
    }
    
    // Remap queue colors
    l.queues.forEach(q => {
        q.forEach(blob => {
           let idx = 0;
           const oldColor = blob.color;
           if (oldColor.includes('ef4444')) idx = 1;
           else if (oldColor.includes('3b82f6')) idx = 3;
           else if (oldColor.includes('10b981')) idx = 0;
           else if (oldColor.includes('f59e0b')) idx = 2;
           else if (oldColor.includes('8b5cf6')) idx = 5;
           blob.color = pastelColors[idx % pastelColors.length];
        });
    });`
);

// 2. Adjust Canvas Drawing for rounded pastel style
code = code.replace(
    "ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, 8); ctx.fill();",
    "ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, 12); ctx.fill();"
);

// Remove the dark stroke and add a slight light stroke for a cleaner look
code = code.replace(
    "ctx.strokeStyle = 'rgba(0,0,0,0.1)'; ctx.stroke();",
    "ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 2; ctx.stroke();\n          ctx.fillStyle = 'rgba(255,255,255,0.15)';\n          ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE/2, {tl: 12, tr: 12, bl: 0, br: 0}); ctx.fill();"
);

// Make the background of empty path tiles match the soft blue theme
code = code.replace(
    "if (tile.state === 'colored') { ctx.fillStyle = tile.color; } else { ctx.fillStyle = '#cbd5e1'; }",
    "if (tile.state === 'colored') { ctx.fillStyle = tile.color; } else { ctx.fillStyle = '#bfdbfe'; }" // Soft blue for empty paths
);

// 3. UI/Container Backgrounds
code = code.replace(
    "className=\"min-h-screen bg-[#4a5568] text-slate-100 font-sans flex flex-col items-center p-4 select-none overflow-hidden\"",
    "className=\"min-h-screen bg-[#e0f2fe] text-slate-800 font-sans flex flex-col items-center p-4 select-none overflow-hidden\""
);

// Remove the dark boxes behind the game elements, make it float
code = code.replace(
    "className=\"relative bg-[#2d3748] p-4 rounded-t-[2rem] rounded-b-lg border-4 border-b-0 border-slate-600 shadow-2xl w-full flex flex-col items-center justify-center z-0\"",
    "className=\"relative w-full flex flex-col items-center justify-center z-0 pt-8\""
);

code = code.replace(
    "className=\"w-full bg-[#2d3748] p-4 rounded-b-[2rem] border-4 border-t-0 border-slate-600 shadow-2xl flex justify-center mb-6 z-0 relative\"",
    "className=\"w-full flex justify-center mb-8 z-0 relative\""
);

// Waiting slots styling
code = code.replace(
    /className={`w-\[50px\] h-\[50px\] rounded-xl bg-\[#1a202c\] border-b-4 border-slate-700 shadow-inner flex items-center justify-center overflow-hidden transition-all \${/g,
    "className={`w-[50px] h-[50px] rounded-[16px] bg-white border-b-4 border-slate-200 shadow-sm flex items-center justify-center overflow-hidden transition-all ${"
);

// Queue buttons styling
code = code.replace(
    /backgroundColor: '#1a202c', \n                          borderColor: 'rgba\(0,0,0,0\.3\)'/g,
    "backgroundColor: 'white', \n                          borderColor: '#e2e8f0', borderWidth: '2px'"
);

// Adjust grid gap to match reference spacing
code = code.replace(
    "const GRID_GAP = 4;",
    "const GRID_GAP = 6;"
);
code = code.replace(
    "const CELL_SIZE = 50;",
    "const CELL_SIZE = 54;"
);

// Fix text colors in header
code = code.replace(
    "className=\"text-2xl font-bold tracking-tighter text-white uppercase drop-shadow-md flex items-center gap-2\"",
    "className=\"text-2xl font-black tracking-tight text-slate-800 flex items-center gap-2\""
);

// Remove the weird background from the level indicator
code = code.replace(
    "className=\"bg-blue-500 rounded-full px-4 py-1 inline-block mt-1 shadow-inner border border-blue-400\"",
    "className=\"bg-white rounded-full px-4 py-1 inline-block mt-1 shadow-sm border border-slate-100\""
);
code = code.replace(
    "className=\"text-xs text-white uppercase font-bold tracking-widest\"",
    "className=\"text-xs text-slate-500 font-bold\""
);

fs.writeFileSync('src/App.tsx', code);
