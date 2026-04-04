const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Replace IN text with a right-pointing arrow
const inArrow = `          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(inCx - 6, inCy);
          ctx.lineTo(inCx + 8, inCy);
          ctx.lineTo(inCx + 2, inCy - 6);
          ctx.moveTo(inCx + 8, inCy);
          ctx.lineTo(inCx + 2, inCy + 6);
          ctx.strokeStyle = '#16a34a';
          ctx.stroke();`;

const inRegex = /ctx\.fillStyle = '#16a34a';\s*ctx\.font = '800 13px sans-serif';\s*ctx\.textAlign = 'center';\s*ctx\.textBaseline = 'middle';\s*ctx\.fillText\('IN', inCx, inCy \+ 1\);/;
appContent = appContent.replace(inRegex, inArrow);


// Replace OUT text with an up-pointing arrow
const outArrow = `          ctx.lineWidth = 4;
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

const outRegex = /ctx\.fillStyle = '#dc2626';\s*ctx\.font = '800 12px sans-serif';\s*ctx\.textAlign = 'center';\s*ctx\.textBaseline = 'middle';\s*ctx\.fillText\('OUT', outCx, outCy \+ 1\);/;
appContent = appContent.replace(outRegex, outArrow);


fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Text changed to arrows.');
