const fs = require('fs');
const path = 'src/utils.ts';
let content = fs.readFileSync(path, 'utf8');

const newFunc = `export function drawAntOnCanvas(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, digit: number, rotation: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  
  const darkColor = adjustColor(color, -30); 
  const outlineColor = "#111827"; 
  const lightColor = adjustColor(color, 50);

  // --- DRAW BODY ---
  ctx.save();
  ctx.scale(0.46, 0.46); // Scale to fit into grid cells (CELL_SIZE=50)
  ctx.translate(-50, -60); // Move origin to top-left of the 100x120 SVG viewBox equivalent

  // Lower Body
  ctx.fillStyle = color;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(50, 82, 35, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stripes
  ctx.strokeStyle = darkColor;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(20, 80);
  ctx.quadraticCurveTo(50, 95, 80, 80);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(25, 96);
  ctx.quadraticCurveTo(50, 108, 75, 96);
  ctx.stroke();

  // Highlight on lower body
  ctx.fillStyle = lightColor;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.ellipse(50, 65, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1.0;

  // Upper Body (Head)
  ctx.fillStyle = color;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(50, 35, 30, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Highlight on upper body
  ctx.fillStyle = lightColor;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.ellipse(50, 22, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1.0;

  ctx.restore(); // Restore scale so the digit is drawn crisp and unscaled

  // --- DRAW DIGIT ---
  ctx.rotate(-rotation); // Counter-rotate to keep text upright
  
  ctx.fillStyle = 'white';
  // Use UI sans-serif matching Tailwind's font-sans
  ctx.font = '900 26px ui-sans-serif, system-ui, sans-serif'; 
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // Safe letter-spacing (only works in modern browsers, but adds the tight tracking)
  if ('letterSpacing' in ctx) {
      (ctx as any).letterSpacing = '-1px';
  }

  // Draw Stroke with Drop Shadow
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.shadowBlur = 1;

  ctx.strokeStyle = 'black';
  ctx.lineWidth = 4; // Represents the 2px outer stroke (since center-stroked)
  ctx.lineJoin = 'round';
  
  ctx.strokeText(digit.toString(), 0, 4);

  // Draw Fill (disable shadow so it doesn't double-shadow inside the stroke)
  ctx.shadowColor = 'transparent';
  ctx.fillText(digit.toString(), 0, 4);

  ctx.restore();
}
`;

const regex = /export function drawAntOnCanvas[\s\S]*?\}\s*$/;
content = content.replace(regex, newFunc);
fs.writeFileSync(path, content);
console.log('Successfully patched digit size in src/utils.ts');
