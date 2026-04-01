const fs = require('fs');
const path = 'src/utils.ts';
let content = fs.readFileSync(path, 'utf8');

const newText = `// --- DRAW DIGIT ---
  ctx.rotate(-rotation); // Counter-rotate to keep text upright
  
  // Tailwind's font-black maps to 900.
  // The HTML uses: <span className="text-white font-black text-[26px] drop-shadow-[0_2px_1px_rgba(0,0,0,0.4)]" style={{ WebkitTextStroke: '2px black', letterSpacing: '-1px' }}>
  
  ctx.font = '900 26px sans-serif'; 
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  if ('letterSpacing' in ctx) {
      (ctx as any).letterSpacing = '-1px';
  }

  // Draw Stroke with Drop Shadow
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.shadowBlur = 1;

  ctx.strokeStyle = 'black';
  ctx.lineJoin = 'round';
  
  // WebKitTextStroke: 2px is drawn OUTSIDE or CENTERED. 
  // In HTML/CSS, WebkitTextStroke acts as an overlay/stroke.
  // We need line width 4 drawn *before* the fill to simulate an outer 2px stroke, leaving the inner fill area larger and cleaner!
  ctx.lineWidth = 4;
  
  ctx.strokeText(digit.toString(), 0, 4);

  // Fill inside (turn off shadow so we don't double shadow)
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'white';
  ctx.fillText(digit.toString(), 0, 4);

  ctx.restore();
}
`;

const regex = /\/\/\s*---\s*DRAW DIGIT\s*---[\s\S]*?\}\s*$/;
content = content.replace(regex, newText);
fs.writeFileSync(path, content);
console.log('Fixed digit rendering to match SVG exactly.');
