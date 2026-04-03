const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

const targetRegex = /\/\/ Draw the blocked boundaries \(Top, Left, Right\) as a subtle, gradual shadow[\s\S]*?ctx\.strokeStyle = 'rgba\(255, 255, 255, 0\.4\)';\s*ctx\.stroke\(\);/m;

const replacement = `// Draw the blocked boundaries (Top, Left, Right) as a subtle, gradual shadow
      // Widened to encompass the IN and OUT buttons
      const offset = GRID_GAP / 2 + 10;
      const leftX = -1 * (CELL_SIZE + GRID_GAP) - offset + 6; 
      const rightX = level.cols * (CELL_SIZE + GRID_GAP) + CELL_SIZE + offset - 6;
      const topY = -offset;
      
      // Bottom goes just past the IN/OUT buttons
      const bottomY = level.rows * (CELL_SIZE + GRID_GAP) + CELL_SIZE + offset - 6;
      const cornerRadius = 30;
      
      ctx.beginPath();
      ctx.moveTo(leftX, bottomY);
      ctx.lineTo(leftX, topY + cornerRadius);
      ctx.arcTo(leftX, topY, leftX + cornerRadius, topY, cornerRadius);
      ctx.lineTo(rightX - cornerRadius, topY);
      ctx.arcTo(rightX, topY, rightX, topY + cornerRadius, cornerRadius);
      ctx.lineTo(rightX, bottomY);
      
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      
      const shadowSteps = 12;
      for (let i = shadowSteps; i >= 1; i--) {
          ctx.lineWidth = i * 2.5;
          const opacity = 0.08 * Math.pow(1 - (i / shadowSteps), 2.5);
          ctx.strokeStyle = \`rgba(148, 163, 184, \${opacity})\`;
          ctx.stroke();
      }

      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.stroke();

      // Draw a subtle "street" line connecting the bottom edges
      ctx.beginPath();
      ctx.moveTo(leftX, bottomY);
      ctx.lineTo(rightX, bottomY);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.stroke();`;

appContent = appContent.replace(targetRegex, replacement);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Border widened to encompass IN and OUT pads.');
