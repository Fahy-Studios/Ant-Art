const fs = require('fs');

// --- 1. Update utils.ts ---
const utilsPath = 'src/utils.ts';
let utilsContent = fs.readFileSync(utilsPath, 'utf8');

const newDrawAnt = `export function drawAntOnCanvas(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, digit: number, rotation: number, scaleMultiplier: number = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  
  const darkColor = adjustColor(color, -30); 
  const outlineColor = "#111827"; 
  const lightColor = adjustColor(color, 50);

  // --- DRAW BODY ---
  ctx.save();
  ctx.scale(0.46 * scaleMultiplier, 0.46 * scaleMultiplier); // Apply dynamic scale multiplier
  ctx.translate(-50, -60); 

  ctx.fillStyle = color;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(50, 82, 35, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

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

  ctx.fillStyle = lightColor;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.ellipse(50, 65, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1.0;

  ctx.fillStyle = color;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(50, 35, 30, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = lightColor;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.ellipse(50, 22, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1.0;

  ctx.restore();

  // --- DRAW DIGIT ---
  ctx.rotate(-rotation); 
  ctx.scale(scaleMultiplier, scaleMultiplier); // Apply dynamic scale multiplier to digit too
  
  ctx.font = '900 26px sans-serif'; 
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) {
      (ctx as any).letterSpacing = '-1px';
  }

  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.shadowBlur = 1;
  ctx.strokeStyle = 'black';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeText(digit.toString(), 0, 4);

  ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'white';
  ctx.fillText(digit.toString(), 0, 4);

  ctx.restore();
}
`;

utilsContent = utilsContent.replace(/export function drawAntOnCanvas[\s\S]*?\}\s*$/, newDrawAnt);
fs.writeFileSync(utilsPath, utilsContent);
console.log('Updated utils.ts');

// --- 2. Update App.tsx ---
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// Update durations
appContent = appContent.replace(/duration: isEating \? 150 : 100/g, 'duration: isEating ? 250 : 120');
appContent = appContent.replace(/duration: 150, moveProgress: 0, digit: digit - 1/g, 'duration: 250, moveProgress: 0, digit: digit - 1');
appContent = appContent.replace(/duration: 100, moveProgress: 0, lastDir: next\.dir/g, 'duration: 120, moveProgress: 0, lastDir: next.dir');

// Update the render call
const oldRenderCall = 'drawAntOnCanvas(ctx, bx, by, ant.color, ant.digit, rotation);';
const newRenderCall = `
        const now = performance.now();
        const p = Math.min(Math.max((now - ant.startTime) / ant.duration, 0), 1);
        let scaleMultiplier = 1;
        if (ant.isEating) {
            // Pounce effect: swells up significantly during the windup, then snaps down
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.4;
        } else {
            // Walk effect: slight bouncy squash/stretch
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.1;
        }
        drawAntOnCanvas(ctx, bx, by, ant.color, ant.digit, rotation, scaleMultiplier);`;

appContent = appContent.replace(oldRenderCall, newRenderCall);

fs.writeFileSync(appPath, appContent);
console.log('Updated App.tsx');

