const fs = require('fs');
const path = 'src/utils.ts';
let content = fs.readFileSync(path, 'utf8');

const newText = `// --- DRAW DIGIT ---
  ctx.rotate(-rotation); // Counter-rotate to keep text upright
  
  ctx.fillStyle = 'white';
  
  // Tailwind's font-black is font-weight 900.
  // Using '900 26px sans-serif' closely mimics standard DOM fonts.
  ctx.font = '900 26px sans-serif'; 
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  if ('letterSpacing' in ctx) {
      (ctx as any).letterSpacing = '-1px';
  }

  // Set up drop shadow matching: drop-shadow-[0_2px_1px_rgba(0,0,0,0.4)]
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.shadowBlur = 1;

  // WebkitTextStroke: '2px black' behaves like an outer stroke. 
  // In Canvas, strokes are centered. To get 2px outside, we use a line width of 4.
  // But wait, if it's 2px centered in SVG, we'll want to match it.
  // Actually, WebKitTextStroke draws the stroke *behind* the fill. 
  // So drawing a centered stroke of width 4 *then* filling on top gives a 2px outer stroke appearance.
  ctx.strokeStyle = 'black';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  
  // 1. Draw the stroke (which also casts the shadow)
  ctx.strokeText(digit.toString(), 0, 4);

  // 2. Draw the fill on top (turn off shadow so it doesn't duplicate)
  ctx.shadowColor = 'transparent';
  ctx.fillText(digit.toString(), 0, 4);

  ctx.restore();
}
`;

const regex = /\/\/\s*---\s*DRAW DIGIT\s*---[\s\S]*?\}\s*$/;
content = content.replace(regex, newText);
fs.writeFileSync(path, content);
console.log('Fixed digit rendering to match SVG exactly.');
