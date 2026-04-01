const fs = require('fs');
const path = 'src/utils.ts';
let content = fs.readFileSync(path, 'utf8');

const newText = `// --- DRAW DIGIT ---
  ctx.rotate(-rotation); // Counter-rotate to keep text upright
  
  ctx.fillStyle = 'white';
  // font-black in tailwind maps to 900, but let's use Arial Black or sans-serif weight 900 to ensure boldness matches Webkit SVG rendering
  ctx.font = '900 26px "Arial Black", system-ui, sans-serif'; 
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // Safe letter-spacing
  if ('letterSpacing' in ctx) {
      (ctx as any).letterSpacing = '-1px';
  }

  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.shadowBlur = 1;

  ctx.strokeStyle = 'black';
  ctx.lineWidth = 4; // To simulate WebkitTextStroke of 2px, we need lineWidth 4 because canvas stroke is centered (2px outside, 2px inside)
  ctx.lineJoin = 'round';
  
  // Draw stroke first
  ctx.strokeText(digit.toString(), 0, 4);

  // Draw fill on top of stroke without shadow
  ctx.shadowColor = 'transparent';
  ctx.fillText(digit.toString(), 0, 4);

  ctx.restore();
}
`;

const regex = /\/\/\s*---\s*DRAW DIGIT\s*---[\s\S]*?\}\s*$/;
content = content.replace(regex, newText);
fs.writeFileSync(path, content);
console.log('Fixed digit rendering to match SVG exactly.');
