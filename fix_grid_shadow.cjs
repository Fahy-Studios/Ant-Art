const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

const target = /\/\/ Draw the blocked boundaries \(Top, Left, Right\)[\s\S]*?ctx\.stroke\(\);/;

// To make it look like a rounded shadow giving depth:
// 1. Use arcTo instead of lineTo to curve the corners.
// 2. Add drop-shadow to the stroke, or just draw multiple thick semi-transparent strokes.
// 3. The color should be a darker blue/slate with opacity.
// e.g. '#bfdbfe' (blue-200) or a soft rgba.

const replacement = `// Draw the blocked boundaries (Top, Left, Right) as a soft depth shadow
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)'; // Very soft dark slate shadow
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      
      const gridW = level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP;
      const gridH = level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP;
      const offset = GRID_GAP / 2 + 6; // Push it out slightly further
      const cornerRadius = 24; // Soft rounded corners
      
      ctx.beginPath();
      ctx.moveTo(-offset, gridH + offset);
      ctx.lineTo(-offset, -offset + cornerRadius);
      ctx.arcTo(-offset, -offset, -offset + cornerRadius, -offset, cornerRadius);
      ctx.lineTo(gridW + offset - cornerRadius, -offset);
      ctx.arcTo(gridW + offset, -offset, gridW + offset, -offset + cornerRadius, cornerRadius);
      ctx.lineTo(gridW + offset, gridH + offset);
      ctx.stroke();
      
      // Draw a second, tighter inner shadow stroke for a gradient effect
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 6;
      ctx.stroke();`;

appContent = appContent.replace(target, replacement);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Grid boundary changed to rounded shadow.');
