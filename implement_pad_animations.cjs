const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Add state to track pad animation timestamps
appContent = appContent.replace(
  /const \[activeCounter, setActiveCounter\] = useState\(0\);/,
  `const [activeCounter, setActiveCounter] = useState(0);\n  const [padAnims, setPadAnims] = useState({ in: 0, out: 0 });`
);

// 2. Reset padAnims on initLevel
appContent = appContent.replace(
  /setActiveCounter\(0\);\n\s*setLossReason\(''\);/,
  `setActiveCounter(0);\n    setPadAnims({ in: 0, out: 0 });\n    setLossReason('');`
);

// 3. Trigger IN pad animation on jumping into grid
const inTriggerTarget = /if \(\!isBounce\) setActiveCounter\(c => Math\.min\(c \+ 1, MAX_SIMULTANEOUS_ANTS\)\);/;
const inTriggerReplacement = `if (!isBounce) {\n                      setActiveCounter(c => Math.min(c + 1, MAX_SIMULTANEOUS_ANTS));\n                      setPadAnims(prev => ({ ...prev, in: performance.now() }));\n                  }`;
appContent = appContent.replace(inTriggerTarget, inTriggerReplacement);

// 4. Trigger OUT pad animation on stepping on OUT pad
const outTriggerTarget = /setActiveCounter\(c => Math\.max\(0, c - 1\)\);\n\s*currentPassedOut = true;/;
const outTriggerReplacement = `setActiveCounter(c => Math.max(0, c - 1));\n                    setPadAnims(prev => ({ ...prev, out: performance.now() }));\n                    currentPassedOut = true;`;
appContent = appContent.replace(outTriggerTarget, outTriggerReplacement);

// 5. Update the canvas rendering logic to include the pulsing effect based on the timestamps
const renderPadsTarget = /\/\/ IN Pad \(Deployment Zone\)[\s\S]*?ctx\.stroke\(\);/m;

const renderPadsReplacement = `// IN Pad (Deployment Zone)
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
          ctx.stroke();`;

appContent = appContent.replace(renderPadsTarget, renderPadsReplacement);

// 6. We also need to add `padAnims` to the useEffect dependency array for the renderer!
const renderDeps = /\}, \[grid, activeBlobs, level, status, jumpAnims, scale, dyingTiles\]\);/;
appContent = appContent.replace(renderDeps, `}, [grid, activeBlobs, level, status, jumpAnims, scale, dyingTiles, padAnims]);`);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Visual cue animations added to pads.');
