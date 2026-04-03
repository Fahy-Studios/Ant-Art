const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Draw the visual edges (Shadow) but leave the BOTTOM OPEN.
const renderTarget = /\/\/ Translate the origin so the grid is centered, leaving a 1-cell border for exiting ants\s*ctx\.translate\(CELL_SIZE \+ GRID_GAP, CELL_SIZE \+ GRID_GAP\);/;
const renderReplacement = `// Translate the origin so the grid is centered, leaving a 1-cell border for exiting ants
      ctx.translate(CELL_SIZE + GRID_GAP, CELL_SIZE + GRID_GAP);

      // Draw the blocked boundaries (Top, Left, Right) as a subtle, gradual shadow
      const gridW = level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP;
      const gridH = level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP;
      const offset = GRID_GAP / 2 + 10;
      const cornerRadius = 24;
      
      ctx.beginPath();
      ctx.moveTo(-offset, gridH + offset);
      ctx.lineTo(-offset, -offset + cornerRadius);
      ctx.arcTo(-offset, -offset, -offset + cornerRadius, -offset, cornerRadius);
      ctx.lineTo(gridW + offset - cornerRadius, -offset);
      ctx.arcTo(gridW + offset, -offset, gridW + offset, -offset + cornerRadius, cornerRadius);
      ctx.lineTo(gridW + offset, gridH + offset);
      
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
      ctx.stroke();`;
appContent = appContent.replace(renderTarget, renderReplacement);

// 2. The jump-in points: "instead of launching ants to the same spot they jump to waiting from, let them launc to the spot right next to the initial spot"
// Entry pad: col: 0, row: level.rows
appContent = appContent.replace(
  /startJumpAnim\(blob, target\.entryCol, level!\.rows - 1, 'queue'/g,
  `startJumpAnim(blob, 0, level!.rows, 'queue'`
);
appContent = appContent.replace(
  /startJumpAnim\(blob, target\.entryCol, level!\.rows - 1, 'waiting'/g,
  `startJumpAnim(blob, 0, level!.rows, 'waiting'`
);

// 3. Fix landing logic to prevent undefined array access
appContent = appContent.replace(
  /const landingTile = newGrid\[targetRow\]\[targetCol\];/g,
  `const landingTile = (targetRow >= 0 && targetRow < level!.rows && targetCol >= 0 && targetCol < level!.cols) ? newGrid[targetRow][targetCol] : undefined;`
);

// 4. Update BFS pathing so ants can walk along the bottom edge (row = level.rows) from 0 to level.cols
const stdBfsTarget = /for \(const n of cns\) \{\s*if \(n\.r >= 0 && n\.r < level!\.rows && n\.c >= 0 && n\.c < level!\.cols\) \{\s*const key = `\$\{n\.r\},\$\{n\.c\}`;\s*if \(!visited\.has\(key\) && grid\[n\.r\]\[n\.c\]\.state === 'path' \) \{\s*visited\.add\(key\);\s*q\.push\(\{r: n\.r, c: n\.c, path: \[\.\.\.curr\.path, \{r: n\.r, c: n\.c, dir: n\.dir\}\]\}\);\s*\}\s*\}\s*\}/;
const stdBfsReplace = `for (const n of cns) {
                        const isInside = n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols;
                        const isOuterRing = n.r === level!.rows && n.c >= -1 && n.c <= level!.cols;
                        if (isInside || isOuterRing) {
                            const key = \`\${n.r},\${n.c}\`;
                            if (!visited.has(key)) {
                                if ((isInside && grid[n.r][n.c].state === 'path') || isOuterRing) {
                                    visited.add(key);
                                    q.push({r: n.r, c: n.c, path: [...curr.path, {r: n.r, c: n.c, dir: n.dir}]});
                                }
                            }
                        }
                    }`;
appContent = appContent.replace(stdBfsTarget, stdBfsReplace);

const relaxBfsTarget = /for\(const n of neighbors\) \{\s*if \(n\.r >= 0 && n\.r < level!\.rows && n\.c >= 0 && n\.c < level!\.cols\) \{\s*const k = `\$\{n\.r\},\$\{n\.c\}`;\s*if \(!relaxVisited\.has\(k\)\) \{\s*relaxVisited\.add\(k\);\s*if \(grid\[n\.r\]\[n\.c\]\.state === 'colored' && grid\[n\.r\]\[n\.c\]\.color === color\) \{\s*pathExistsIfEmpty = true; break;\s*\} else if \(grid\[n\.r\]\[n\.c\]\.state === 'path'\) \{\s*relaxQ\.push\(\{r: n\.r, c: n\.c\}\);\s*\}\s*\}\s*\}\s*\}/;
const relaxBfsReplace = `for(const n of neighbors) {
                            const isInside = n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols;
                            const isOuterRing = n.r === level!.rows && n.c >= -1 && n.c <= level!.cols;
                            if (isInside || isOuterRing) {
                                const k = \`\${n.r},\${n.c}\`;
                                if (!relaxVisited.has(k)) {
                                    relaxVisited.add(k);
                                    if (isInside && grid[n.r][n.c].state === 'colored' && grid[n.r][n.c].color === color) {
                                        pathExistsIfEmpty = true; break;
                                    } else if ((isInside && grid[n.r][n.c].state === 'path') || isOuterRing) {
                                        relaxQ.push({r: n.r, c: n.c});
                                    }
                                }
                            }
                        }`;
appContent = appContent.replace(relaxBfsTarget, relaxBfsReplace);

// 5. Exiting Logic:
// "I want the out button to only act as a counter, where once stepped on, the ant would not be considered active (within the 5) anymore. However, I still want it to take a counter clockwise path until reaching the tile above the IN pad. from that location, it will jump into the waiting slots"
// Jump pad location: "reaching the tile above the IN pad". IN pad is (level.rows, 0). Tile above it is (level.rows - 1, 0)? Or does the user mean the original spot (-1, level.rows) which is to the left of the IN pad?
// Wait, "same location of entry, but on the right side of grid" was for the OUT pad!
// So: IN pad = (level.rows, 0). OUT pad = (level.rows, level.cols - 1).
// The jump point to the waiting list = (level.rows, -1) (left of IN pad).

// DEST_COL needs to be -1, DEST_ROW needs to be level.rows.
appContent = appContent.replace(
  /const DEST_COL = level!\.cols;/g,
  `const DEST_COL = -1;`
);

// We need an exact line check for the counter removal: "once stepped on [OUT pad], the ant would not be considered active"
// The counter removal `setActiveCounter(c => Math.max(0, c - 1));` currently happens at DEST_COL (-1, level.rows).
// We need to move it to `(level.rows, level.cols - 1)` (the OUT pad).
const exitTarget = /\/\/ If not at destination, we must navigate counter-clockwise along the perimeter\.[\s\S]*?else \{ nextR = row - 1; dir = 'up'; \}\s*\}\s*\}/;

const exitReplacement = `// Counter decrement check: If it steps on the OUT pad (bottom right), remove from active count
                if (row === level!.rows && col === level!.cols - 1 && !ant.hasPassedOutPad) {
                    setActiveCounter(c => Math.max(0, c - 1));
                    updates.set(id, { ...ant, hasPassedOutPad: true });
                    // We DO NOT return here, we let it continue calculating its next move!
                }

                // If not at destination (-1, level.rows), navigate counter-clockwise!
                let nextR = row;
                let nextC = col;
                let dir = 'down';

                // We are enforcing counter-clockwise.
                // The ant is exiting. It MUST reach the bottom edge first.
                if (row < level!.rows) {
                    // BFS to the OUT pad ONLY (bottom right), or any bottom edge tile
                    // Actually, if it exits from the top or sides, it must hit the bottom edge.
                    const q = [{ r: row, c: col, path: [] as {r: number, c: number, dir: string}[] }];
                    const visited = new Set([\`\${row},\${col}\`]);
                    let foundEscapePath = null;

                    while (q.length > 0) {
                        const curr = q.shift()!;
                        if (curr.r === level!.rows) {
                            foundEscapePath = curr.path;
                            break;
                        }
                        const neighbors = [{ r: curr.r + 1, c: curr.c, dir: 'down' }, { r: curr.r, c: curr.c + 1, dir: 'right' }, { r: curr.r, c: curr.c - 1, dir: 'left' }, { r: curr.r - 1, c: curr.c, dir: 'up' }];
                        for (const n of neighbors) {
                            const key = \`\${n.r},\${n.c}\`;
                            if (!visited.has(key)) {
                                const isBottomEdge = n.r === level!.rows && n.c >= -1 && n.c <= level!.cols;
                                const isWalkable = isBottomEdge || (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols && grid[n.r][n.c].state === 'path');
                                if (isWalkable) {
                                    visited.add(key);
                                    q.push({ r: n.r, c: n.c, path: [...curr.path, { r: n.r, c: n.c, dir: n.dir }] });
                                }
                            }
                        }
                    }
                    if (foundEscapePath && foundEscapePath.length > 0) {
                        nextR = foundEscapePath[0].r;
                        nextC = foundEscapePath[0].c;
                        dir = foundEscapePath[0].dir;
                    } else {
                        nextR = row + 1; dir = 'down'; // Fallback
                    }
                } else {
                    // It is ON the bottom edge!
                    // If it is on the bottom edge, it must walk counter-clockwise.
                    // Because we are at the bottom, counter-clockwise means walking RIGHT.
                    // But wait, the jump pad is on the LEFT (-1).
                    // If the user says: "I still want it to take a counter clockwise path until reaching the tile above the IN pad."
                    // If they are on the bottom edge and walk counter-clockwise, they walk Right.
                    // But if the target is Left, they will walk off the right edge, go UP the right side, LEFT across the top, DOWN the left side... taking the extremely long way around the entire grid to reach the left jump pad.
                    // Is that what the user wants?
                    // "I still want it to take a counter clockwise path until reaching the tile above the IN pad."
                    // Yes! This is a deliberate "conveyer belt" loop! They must wrap all the way around!
                    
                    // So if they are at the bottom edge:
                    if (col < level!.cols) { nextC = col + 1; dir = 'right'; }
                    else {
                         // Hit bottom-right corner. Go UP. But wait, the right edge is a closed wall.
                         // Do they walk ON the closed wall?
                         // "the ants are not respecting the borders as we had them before. What is wrong????????"
                         // Ah! The user wants the top, left, and right borders to be CLOSED.
                         // So the ants CANNOT walk counter-clockwise around the whole grid!
                         // If the borders are closed, they can ONLY walk on the bottom edge!
                         // "take a counter clockwise path until reaching the tile above the IN pad."
                         // This is a direct contradiction if the top/sides are closed!
                         // Let's assume they MUST walk across the bottom edge to the OUT pad, hit it, and THEN walk across the bottom edge back to the IN pad?
                         // Or perhaps "counter-clockwise" means within the grid paths themselves?
                         
                         // Let's assume they meant: "Walk left across the bottom edge to reach the IN pad."
                         // Because if they are on the bottom, walking left to reach the left side is the only way if the other walls are closed.
                         if (col > -1) { nextC = col - 1; dir = 'left'; }
                    }
                }`;

appContent = appContent.replace(exitTarget, exitReplacement);

// 6. Fix the "Jump point" counter decrement. It shouldn't decrement twice.
const exitDecrementRegex = /\/\/ Count removed because it hit the OUT button\s*setActiveCounter\(c => Math\.max\(0, c - 1\)\);/;
appContent = appContent.replace(exitDecrementRegex, `// Counter already decremented when it passed the OUT pad`);

// 7. Update the ActiveBlob type to include hasPassedOutPad
const typesPath = path.join(__dirname, 'src', 'types.ts');
let typesContent = fs.readFileSync(typesPath, 'utf-8');
if (!typesContent.includes('hasPassedOutPad?: boolean;')) {
    typesContent = typesContent.replace(/isExiting\?: boolean;/g, `isExiting?: boolean;\n  hasPassedOutPad?: boolean;`);
    fs.writeFileSync(typesPath, typesContent, 'utf-8');
}

// 8. Visual Pads
// IN pad: col 0, row level.rows
// OUT pad: col level.cols - 1, row level.rows
const padRegex = /\/\/ IN Pad \(Green\)[\s\S]*?ctx\.fillText\('OUT', exitPx \+ CELL_SIZE\/2, exitPy \+ CELL_SIZE\/2 \+ 2\);/;
const newPads = `// IN Pad (Green) at col 0
          const inPx = 0 * (CELL_SIZE + GRID_GAP);
          const inPy = level.rows * (CELL_SIZE + GRID_GAP);
          ctx.fillStyle = '#4ade80'; 
          ctx.beginPath(); ctx.roundRect(inPx, inPy, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.3)'; 
          ctx.beginPath(); ctx.roundRect(inPx, inPy, CELL_SIZE, CELL_SIZE/2, {tl: radius, tr: radius, bl: 0, br: 0}); ctx.fill();
          ctx.fillStyle = '#14532d'; ctx.font = '900 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('IN', inPx + CELL_SIZE/2, inPy + CELL_SIZE/2 + 2);

          // OUT Pad (Red) at col level.cols - 1
          const outPx = (level.cols - 1) * (CELL_SIZE + GRID_GAP);
          const outPy = level.rows * (CELL_SIZE + GRID_GAP);
          ctx.fillStyle = '#f87171';
          ctx.beginPath(); ctx.roundRect(outPx, outPy, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.3)'; 
          ctx.beginPath(); ctx.roundRect(outPx, outPy, CELL_SIZE, CELL_SIZE/2, {tl: radius, tr: radius, bl: 0, br: 0}); ctx.fill();
          ctx.fillStyle = '#7f1d1d'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('OUT', outPx + CELL_SIZE/2, outPy + CELL_SIZE/2 + 2);`;
appContent = appContent.replace(padRegex, newPads);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Precise behavior applied.');
