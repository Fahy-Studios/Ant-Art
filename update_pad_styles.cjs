const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

const oldPadsRegex = /\/\/ IN Pad \(Green\) at col 0[\s\S]*?ctx\.fillText\('OUT', outPx \+ CELL_SIZE\/2, outPy \+ CELL_SIZE\/2 \+ 2\);/;

const newPads = `// IN Pad (Deployment Zone)
          const inPx = -1 * (CELL_SIZE + GRID_GAP);
          const inPy = level.rows * (CELL_SIZE + GRID_GAP);
          const inCx = inPx + CELL_SIZE / 2;
          const inCy = inPy + CELL_SIZE / 2;
          
          ctx.beginPath();
          ctx.arc(inCx, inCy, CELL_SIZE / 2 - 2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(74, 222, 128, 0.15)'; // Faint green fill
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#4ade80';
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
          
          ctx.fillStyle = '#16a34a';
          ctx.font = '800 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('IN', inCx, inCy + 1);

          // OUT Pad (Evacuation Zone)
          const outPx = level.cols * (CELL_SIZE + GRID_GAP);
          const outPy = level.rows * (CELL_SIZE + GRID_GAP);
          const outCx = outPx + CELL_SIZE / 2;
          const outCy = outPy + CELL_SIZE / 2;
          
          ctx.beginPath();
          ctx.arc(outCx, outCy, CELL_SIZE / 2 - 2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(248, 113, 113, 0.15)'; // Faint red fill
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#f87171';
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
          
          ctx.fillStyle = '#dc2626';
          ctx.font = '800 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('OUT', outCx, outCy + 1);`;

appContent = appContent.replace(oldPadsRegex, newPads);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Pads styling updated to circular zones.');
