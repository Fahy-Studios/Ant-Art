const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// I completely misunderstood the user's vision for the border!
// They want the border to visually look like a PATH that connects IN to OUT *across* the grid (meaning wrapping around the left, top, and right sides!).
// They specifically do NOT want any border or path on the bottom side.
// This means the "wall" I've been drawing on the Top/Left/Right should actually be styled to look like a literal "road" or "path" that the ants follow.

// Let's replace the drawing logic entirely.

const regexTarget = /\/\/ Draw the "Street" \(Bottom Path\) connecting IN to OUT[\s\S]*?ctx\.strokeStyle = 'rgba\(148, 163, 184, 0\.6\)'; \/\/ Inner sharp border\s*ctx\.stroke\(\);/;

const newDrawing = `// Draw the U-shaped Path connecting IN to OUT (Left, Top, Right sides)
      const offset = GRID_GAP / 2 + 10;
      
      // Calculate center lines for the path (aligning with IN and OUT pads)
      const inCx = -1 * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const outCx = level.cols * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      
      const pathLeft = inCx;
      const pathRight = outCx;
      const pathTop = -1 * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const pathBottomY = level.rows * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      
      const cornerRadius = 24;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1. Draw thick, soft road base
      ctx.beginPath();
      ctx.moveTo(pathLeft, pathBottomY); // Start at IN pad
      ctx.lineTo(pathLeft, pathTop + cornerRadius); // Up the left side
      ctx.arcTo(pathLeft, pathTop, pathLeft + cornerRadius, pathTop, cornerRadius); // Top-left corner
      ctx.lineTo(pathRight - cornerRadius, pathTop); // Across the top
      ctx.arcTo(pathRight, pathTop, pathRight, pathTop + cornerRadius, cornerRadius); // Top-right corner
      ctx.lineTo(pathRight, pathBottomY); // Down to OUT pad
      
      ctx.lineWidth = CELL_SIZE; // Width of an ant path
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)'; // Soft grey runway base
      ctx.stroke();

      // 2. Draw outer edges of the path (like curbs)
      ctx.lineWidth = CELL_SIZE + 4;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)'; // Darker faint edge
      ctx.stroke();
      
      // Restore path to draw inner details
      ctx.beginPath();
      ctx.moveTo(pathLeft, pathBottomY);
      ctx.lineTo(pathLeft, pathTop + cornerRadius);
      ctx.arcTo(pathLeft, pathTop, pathLeft + cornerRadius, pathTop, cornerRadius);
      ctx.lineTo(pathRight - cornerRadius, pathTop);
      ctx.arcTo(pathRight, pathTop, pathRight, pathTop + cornerRadius, cornerRadius);
      ctx.lineTo(pathRight, pathBottomY);

      // 3. Draw dashed center line inside the path
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.setLineDash([8, 8]);
      ctx.stroke();
      ctx.setLineDash([]);`;

appContent = appContent.replace(regexTarget, newDrawing);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Border converted into a U-shaped road/path linking IN and OUT.');
