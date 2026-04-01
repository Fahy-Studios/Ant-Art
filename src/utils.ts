import { Blob } from './types';

export const CELL_SIZE = 50;
export const GRID_GAP = 6;
export const MAX_WAITING_SLOTS = 5;

/**
 * Adjusts the brightness of a hex color.
 * @param color Hex color string (e.g., "#RRGGBB" or "RRGGBB")
 * @param amount Amount to adjust (positive for lighter, negative for darker)
 * @returns Adjusted hex color string
 */
export function adjustColor(color: string, amount: number): string {
  let usePound = false;

  if (color[0] === "#") {
    color = color.slice(1);
    usePound = true;
  }

  // Handle shorthand hex colors like #FFF
  if (color.length === 3) {
    color = color.split('').map(char => char + char).join('');
  }

  const num = parseInt(color, 16);

  let r = (num >> 16) + amount;
  if (r > 255) r = 255;
  else if (r < 0) r = 0;

  let b = ((num >> 8) & 0x00FF) + amount;
  if (b > 255) b = 255;
  else if (b < 0) b = 0;

  let g = (num & 0x0000FF) + amount;
  if (g > 255) g = 255;
  else if (g < 0) g = 0;

  return (usePound ? "#" : "") + (g | (b << 8) | (r << 16)).toString(16).padStart(6, '0');
}

/**
 * Generates the EXACT number of ants needed to clear the board.
 * 
 * Rules:
 * - Each ant can remove "capacity" (ammo) number of blocks.
 * - Total ants per color must match total blocks (total capacity must equal total blocks of that color).
 * 
 * @param grid 2D array of strings representing colors (empty string for empty tiles)
 * @param capacity The amount of blocks each ant can clear
 * @returns Array of Blob objects (ants)
 */
export function generateAntsFromGrid(grid: string[][], capacity: number): Blob[] {
  const colorCounts: { [color: string]: number } = {};

  // Count blocks of each color
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const color = grid[r][c];
      if (color && color !== '' && color !== '0') {
        colorCounts[color] = (colorCounts[color] || 0) + 1;
      }
    }
  }

  const ants: Blob[] = [];

  // Generate ants for each color
  for (const color in colorCounts) {
    let remainingBlocks = colorCounts[color];
    
    while (remainingBlocks > 0) {
      // Each ant takes 'capacity' amount of blocks, or whatever is remaining
      const antCapacity = Math.min(remainingBlocks, capacity);
      ants.push({
        color: color,
        digit: antCapacity
      });
      remainingBlocks -= antCapacity;
    }
  }

  return ants;
}

/**
 * Validates that a level is winnable based on color resources.
 * 
 * Check:
 * 1. For each color: totalBlocks <= totalAntAmmo
 * 
 * @param grid 2D array of strings representing block colors
 * @param ants Array of Blob objects representing ants with their capacities (ammo)
 * @returns boolean True if level is winnable, false otherwise
 */
export function validateResources(grid: string[][], ants: Blob[]): boolean {
  const blockCounts: Record<string, number> = {};
  const ammoCounts: Record<string, number> = {};

  // Count blocks of each color
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const color = grid[r][c];
      if (color && color !== '' && color !== '0') {
        blockCounts[color] = (blockCounts[color] || 0) + 1;
      }
    }
  }

  // Count total ammo for each color from ants
  for (const ant of ants) {
    ammoCounts[ant.color] = (ammoCounts[ant.color] || 0) + ant.digit;
  }

  // Check if each color has enough ammo
  for (const color in blockCounts) {
    const needed = blockCounts[color];
    const available = ammoCounts[color] || 0;
    if (available < needed) {
      return false;
    }
  }

  return true;
}

export function playSound(freq: number, type: OscillatorType, duration: number) {
  const context = new (window.AudioContext || (window as any).webkitAudioContext)();
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(freq, context.currentTime);
  oscillator.connect(gain);
  gain.connect(context.destination);

  gain.gain.setValueAtTime(0.1, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + duration);

  oscillator.start();
  oscillator.stop(context.currentTime + duration);
}

export function drawAntOnCanvas(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, digit: number, rotation: number, scaleMultiplier: number = 1) {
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
