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

  // Digit
  ctx.translate(50, 60); 
  ctx.rotate(-rotation); // Counter-rotate to keep text upright
  
  ctx.fillStyle = 'white';
  ctx.font = '900 26px sans-serif'; 
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  ctx.strokeStyle = 'black';
  ctx.lineWidth = 4; 
  
  ctx.strokeText(digit.toString(), 0, 4);
  ctx.fillText(digit.toString(), 0, 4);

  ctx.restore();
}
`;

const regex = /export function drawAntOnCanvas[\s\S]*?\}\s*$/;
content = content.replace(regex, newFunc);
fs.writeFileSync(path, content);
console.log('Successfully patched src/utils.ts');
