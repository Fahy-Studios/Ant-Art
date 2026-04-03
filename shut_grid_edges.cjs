const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Update Visuals (Canvas) to draw boundary
const renderTarget = `// Translate the origin so the grid is centered, leaving a 1-cell border for exiting ants
      ctx.translate(CELL_SIZE + GRID_GAP, CELL_SIZE + GRID_GAP);

      grid.forEach((rowTiles, r) => {`;

const renderReplacement = `// Translate the origin so the grid is centered, leaving a 1-cell border for exiting ants
      ctx.translate(CELL_SIZE + GRID_GAP, CELL_SIZE + GRID_GAP);

      // Draw the blocked boundaries (Top, Left, Right)
      ctx.strokeStyle = '#cbd5e1'; // slate-300
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const gridW = level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP;
      const gridH = level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP;
      const offset = GRID_GAP / 2 + 2;
      ctx.moveTo(-offset, gridH + offset);
      ctx.lineTo(-offset, -offset);
      ctx.lineTo(gridW + offset, -offset);
      ctx.lineTo(gridW + offset, gridH + offset);
      ctx.stroke();

      grid.forEach((rowTiles, r) => {`;

appContent = appContent.replace(renderTarget, renderReplacement);

// 2. Update isExiting Logic
const exitTarget = /\/\/ If not at destination, we must navigate counter-clockwise along the perimeter\.[\s\S]*?else \{ nextR = row - 1; dir = 'up'; \}\s*\}/;

const exitReplacement = `// If not at destination, we must navigate along the bottom edge.
                let nextR = row;
                let nextC = col;
                let dir = 'down';

                const onBottomEdge = row === level!.rows;

                if (onBottomEdge) {
                    // Follow bottom edge to the left (-1)
                    if (col > -1) { nextC = col - 1; dir = 'left'; }
                } else {
                    // We are inside the grid!
                    // Run a BFS to find the shortest path to the bottom edge ONLY
                    const q = [{ r: row, c: col, path: [] as {r: number, c: number, dir: string}[] }];
                    const visited = new Set([\`\${row},\${col}\`]);
                    let foundEscapePath = null;

                    while (q.length > 0) {
                        const curr = q.shift()!;
                        
                        // Check if we reached the boundary in the NEXT step
                        const isEscape = curr.r === level!.rows;
                        if (isEscape) {
                            foundEscapePath = curr.path;
                            break;
                        }

                        const neighbors = [
                            { r: curr.r - 1, c: curr.c, dir: 'up' }, 
                            { r: curr.r, c: curr.c + 1, dir: 'right' }, 
                            { r: curr.r, c: curr.c - 1, dir: 'left' }, 
                            { r: curr.r + 1, c: curr.c, dir: 'down' }
                        ];

                        for (const n of neighbors) {
                            const key = \`\${n.r},\${n.c}\`;
                            if (!visited.has(key)) {
                                const isBottomEdge = n.r === level!.rows;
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
                        // Fallback: Just phase through walls downwards if completely trapped
                        nextR = row + 1; dir = 'down';
                    }
                }`;

appContent = appContent.replace(exitTarget, exitReplacement);

// 3. Update Standard BFS Entry Logic
const standardBFSTarget = /const isOuterRing = \(n\.r === -1 \|\| n\.r === level!\.rows \|\| n\.c === -1 \|\| n\.c === level!\.cols\) && \(n\.r >= -1 && n\.r <= level!\.rows && n\.c >= -1 && n\.c <= level!\.cols\);/;
appContent = appContent.replace(standardBFSTarget, `const isOuterRing = n.r === level!.rows && n.c >= -1 && n.c <= level!.cols; // Only bottom edge is valid`);

// 4. Update Relaxed BFS Entry Logic (there is only one left because we replaced one above)
const relaxedBFSTarget = /const isOuterRing = \(n\.r === -1 \|\| n\.r === level!\.rows \|\| n\.c === -1 \|\| n\.c === level!\.cols\) && \(n\.r >= -1 && n\.r <= level!\.rows && n\.c >= -1 && n\.c <= level!\.cols\);/;
appContent = appContent.replace(relaxedBFSTarget, `const isOuterRing = n.r === level!.rows && n.c >= -1 && n.c <= level!.cols; // Only bottom edge is valid`);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Restricted entry/exit to bottom edge and added visual outline.');
