const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// I will completely redesign the outer perimeter drawing.
// Instead of drawing three walls and leaving the bottom completely open, we will draw a full, complete rounded rectangle around the entire grid.
// BUT we will style the BOTTOM edge differently. The top, left, and right will have a dark/thick wall shadow.
// The bottom edge will look like a "street" or path connecting IN and OUT.
// Actually, the simplest way to achieve a "path that connects the IN to the OUT" on the bottom edge is to draw a thick, solid runway line spanning from the IN pad to the OUT pad beneath the grid.

const oldDrawingRegex = /\/\/ Draw the blocked boundaries \(Top, Left, Right\) as a subtle, gradual shadow[\s\S]*?\/\/ Add a very faint inner highlight to give it a rim\/bevel feel\s*ctx\.lineWidth = 1;\s*ctx\.strokeStyle = 'rgba\(255, 255, 255, 0\.4\)';\s*ctx\.stroke\(\);/m;

const newDrawing = `// Draw the "Street" (Bottom Path) connecting IN to OUT
      const gridW = level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP;
      const gridH = level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP;
      
      const inPx = -1 * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const outPx = level.cols * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const streetY = level.rows * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      
      // Draw the main street line
      ctx.beginPath();
      ctx.moveTo(inPx, streetY);
      ctx.lineTo(outPx, streetY);
      ctx.lineWidth = CELL_SIZE + 4; // Thick enough to act as a runway
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)'; // Very soft light grey runway
      ctx.stroke();

      // Add a dashed line in the middle of the street like a real road
      ctx.beginPath();
      ctx.moveTo(inPx, streetY);
      ctx.lineTo(outPx, streetY);
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw the Top, Left, and Right boundaries as a sharp, clean wall rather than a muddy shadow
      const offset = GRID_GAP / 2 + 10;
      const wallLeft = -offset;
      const wallRight = gridW + offset;
      const wallTop = -offset;
      const wallBottom = gridH + offset;
      const cornerRadius = 20;

      ctx.beginPath();
      ctx.moveTo(wallLeft, wallBottom); // Start at bottom left of grid
      ctx.lineTo(wallLeft, wallTop + cornerRadius);
      ctx.arcTo(wallLeft, wallTop, wallLeft + cornerRadius, wallTop, cornerRadius);
      ctx.lineTo(wallRight - cornerRadius, wallTop);
      ctx.arcTo(wallRight, wallTop, wallRight, wallTop + cornerRadius, cornerRadius);
      ctx.lineTo(wallRight, wallBottom); // End at bottom right of grid
      
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)'; // Clean solid border
      ctx.stroke();
      
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)'; // Inner sharp border
      ctx.stroke();`;

appContent = appContent.replace(oldDrawingRegex, newDrawing);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Perimeter completely redesigned with a street runway.');
