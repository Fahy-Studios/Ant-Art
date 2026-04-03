const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

const targetRegex = /\/\/ Draw the blocked boundaries \(Top, Left, Right\) as a soft depth shadow[\s\S]*?\/\/ Draw a second, tighter inner shadow stroke for a gradient effect\s*ctx\.strokeStyle = 'rgba\(148, 163, 184, 0\.25\)';\s*ctx\.lineWidth = 6;\s*ctx\.stroke\(\);/m;

const newRendering = `// Draw the blocked boundaries (Top, Left, Right) as a subtle, gradual shadow
      const gridW = level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP;
      const gridH = level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP;
      const offset = GRID_GAP / 2 + 10; // Push it out slightly further to frame the grid
      const cornerRadius = 24; // Soft rounded corners
      
      ctx.beginPath();
      ctx.moveTo(-offset, gridH + offset);
      ctx.lineTo(-offset, -offset + cornerRadius);
      ctx.arcTo(-offset, -offset, -offset + cornerRadius, -offset, cornerRadius);
      ctx.lineTo(gridW + offset - cornerRadius, -offset);
      ctx.arcTo(gridW + offset, -offset, gridW + offset, -offset + cornerRadius, cornerRadius);
      ctx.lineTo(gridW + offset, gridH + offset);
      
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      
      // Multi-layered stroke to create a silky smooth gradual shadow (depth effect)
      const shadowSteps = 12;
      for (let i = shadowSteps; i >= 1; i--) {
          ctx.lineWidth = i * 2.5;
          const opacity = 0.08 * Math.pow(1 - (i / shadowSteps), 2.5); // Smooth exponential falloff
          ctx.strokeStyle = \`rgba(148, 163, 184, \${opacity})\`;
          ctx.stroke();
      }

      // Add a very faint inner highlight to give it a rim/bevel feel
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.stroke();`;

if (appContent.match(targetRegex)) {
    appContent = appContent.replace(targetRegex, newRendering);
    fs.writeFileSync(appPath, appContent, 'utf-8');
    console.log('Successfully updated the grid edges to a gradual shadow.');
} else {
    console.log('Regex failed to match. Please check the code structure.');
}
