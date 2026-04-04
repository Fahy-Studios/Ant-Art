const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// I made a huge mess with the previous regex replacements, there are duplicates everywhere!
// Let's completely wipe the pad drawing code and replace it cleanly.

const badPadsRegex = /\/\/ IN Pad \(Deployment Zone\)[\s\S]*?ctx\.arc\(outCx, outCy, CELL_SIZE \/ 2 - 2, 0, Math\.PI \* 2\);\s*\}/;

const newPadsCode = `// IN Pad (Deployment Zone)
          const inPx = -1 * (CELL_SIZE + GRID_GAP);
          const inPy = level.rows * (CELL_SIZE + GRID_GAP);
          const inCx = inPx + CELL_SIZE / 2;
          const inCy = inPy + CELL_SIZE / 2;
          
          // Animate IN pad
          const now = performance.now();
          const inAnimProgress = Math.min((now - padAnims.in) / 300, 1);
          const inPulse = inAnimProgress < 1 ? Math.sin(inAnimProgress * Math.PI) : 0;
          const inRadius = (CELL_SIZE / 2 - 2) + (inPulse * 4);
          
          if (inPulse > 0) {
             ctx.beginPath();
             ctx.arc(inCx, inCy, inRadius + 4, 0, Math.PI * 2);
             ctx.fillStyle = \`rgba(74, 222, 128, \${0.3 * (1 - inAnimProgress)})\`; // expanding green halo
             ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(inCx, inCy, inRadius, 0, Math.PI * 2);
          ctx.fillStyle = inPulse > 0 ? 'rgba(74, 222, 128, 0.4)' : 'rgba(74, 222, 128, 0.15)'; // Faint green fill, gets brighter
          ctx.fill();
          ctx.lineWidth = 2 + (inPulse * 2);
          ctx.strokeStyle = '#4ade80';
          ctx.stroke(); // Solid line
          
          // IN Arrow
          ctx.lineWidth = 4 + inPulse;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(inCx - 6, inCy);
          ctx.lineTo(inCx + 8, inCy);
          ctx.lineTo(inCx + 2, inCy - 6);
          ctx.moveTo(inCx + 8, inCy);
          ctx.lineTo(inCx + 2, inCy + 6);
          ctx.strokeStyle = '#16a34a';
          ctx.stroke();

          // OUT Pad (Evacuation Zone)
          const outPx = level.cols * (CELL_SIZE + GRID_GAP);
          const outPy = level.rows * (CELL_SIZE + GRID_GAP);
          const outCx = outPx + CELL_SIZE / 2;
          const outCy = outPy + CELL_SIZE / 2;
          
          // Animate OUT pad
          const outAnimProgress = Math.min((now - padAnims.out) / 300, 1);
          const outPulse = outAnimProgress < 1 ? Math.sin(outAnimProgress * Math.PI) : 0;
          const outRadius = (CELL_SIZE / 2 - 2) + (outPulse * 4);

          if (outPulse > 0) {
             ctx.beginPath();
             ctx.arc(outCx, outCy, outRadius + 4, 0, Math.PI * 2);
             ctx.fillStyle = \`rgba(248, 113, 113, \${0.3 * (1 - outAnimProgress)})\`; // expanding red halo
             ctx.fill();
          }
          
          ctx.beginPath();
          ctx.arc(outCx, outCy, outRadius, 0, Math.PI * 2);
          ctx.fillStyle = outPulse > 0 ? 'rgba(248, 113, 113, 0.4)' : 'rgba(248, 113, 113, 0.15)'; // Faint red fill, gets brighter
          ctx.fill();
          ctx.lineWidth = 2 + (outPulse * 2);
          ctx.strokeStyle = '#f87171';
          ctx.stroke(); // Solid line
          
          // OUT Arrow
          ctx.lineWidth = 4 + outPulse;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(outCx, outCy + 6);
          ctx.lineTo(outCx, outCy - 8);
          ctx.lineTo(outCx - 6, outCy - 2);
          ctx.moveTo(outCx, outCy - 8);
          ctx.lineTo(outCx + 6, outCy - 2);
          ctx.strokeStyle = '#dc2626';
          ctx.stroke();
      }`;

appContent = appContent.replace(badPadsRegex, newPadsCode);

// I must also clean up the duplicate OUT arrow that was left dangling:
appContent = appContent.replace(
  /\s*ctx\.lineWidth = 4;\s*ctx\.lineCap = 'round';\s*ctx\.lineJoin = 'round';\s*ctx\.beginPath\(\);\s*ctx\.moveTo\(inCx - 6, inCy\);[\s\S]*?ctx\.fillStyle = 'rgba\(248, 113, 113, 0\.15\)'; \/\/ Faint red fill\s*ctx\.fill\(\);\s*ctx\.lineWidth = 2;\s*ctx\.strokeStyle = '#f87171';\s*ctx\.stroke\(\); \/\/ Solid line\s*/,
  ``
);

// One last safety cleanup check
appContent = appContent.replace(
  /\/\/ IN Pad \(Green\)\s*ctx\.fillStyle = '#4ade80';[\s\S]*?ctx\.fillText\('OUT', exitPx \+ CELL_SIZE\/2, exitPy \+ CELL_SIZE\/2 \+ 2\);/,
  ``
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Cleaned up duplicated rendering code.');
