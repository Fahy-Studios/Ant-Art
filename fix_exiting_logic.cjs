const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

const startMarker = '// If not at destination, we must navigate along the bottom edge.';
const endMarker = 'const nextKey = `${nextR},${nextC}`;';

const startIndex = appContent.indexOf(startMarker);
const endIndex = appContent.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
    const replacement = `// If not at destination, we must navigate counter-clockwise along the perimeter.
                let nextR = row;
                let nextC = col;
                let dir = 'down';

                const minR = -1; const maxR = level!.rows;
                const minC = -1; const maxC = level!.cols;

                const onRing = row === minR || row === maxR || col === minC || col === maxC;

                if (onRing) {
                    // Counter-clockwise path to Bottom-Left (maxR, minC)
                    // Top edge moves Left
                    if (row === minR && col > minC) { nextC = col - 1; dir = 'left'; }
                    // Left edge moves Down
                    else if (col === minC && row < maxR) { nextR = row + 1; dir = 'down'; }
                    // Bottom edge moves Left (towards minC)
                    else if (row === maxR && col > minC) { nextC = col - 1; dir = 'left'; }
                    // Right edge moves Up
                    else if (col === maxC && row > minR) { nextR = row - 1; dir = 'up'; }
                } else {
                    // We are inside the grid!
                    // Run a BFS to find the shortest path to ANY outer edge
                    const q = [{ r: row, c: col, path: [] as {r: number, c: number, dir: string}[] }];
                    const visited = new Set([\`\${row},\${col}\`]);
                    let foundEscapePath = null;

                    while (q.length > 0) {
                        const curr = q.shift()!;
                        
                        // Check if we reached the boundary in the NEXT step
                        const isEscape = curr.r === minR || curr.r === maxR || curr.c === minC || curr.c === maxC;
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
                                const isOuterRing = n.r === minR || n.r === maxR || n.c === minC || n.c === maxC;
                                const isWalkable = isOuterRing || (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols && grid[n.r][n.c].state === 'path');
                                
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
                        // Fallback: Just phase through walls to nearest edge
                        const distTop = row - minR;
                        const distBottom = maxR - row;
                        const distLeft = col - minC;
                        const distRight = maxC - col;
                        const minDist = Math.min(distTop, distBottom, distLeft, distRight);
                        if (minDist === distBottom) { nextR = row + 1; dir = 'down'; }
                        else if (minDist === distLeft) { nextC = col - 1; dir = 'left'; }
                        else if (minDist === distRight) { nextC = col + 1; dir = 'right'; }
                        else { nextR = row - 1; dir = 'up'; }
                    }
                }
                `;
    
    appContent = appContent.substring(0, startIndex) + replacement + appContent.substring(endIndex);
    fs.writeFileSync(appPath, appContent, 'utf-8');
    console.log('Exiting logic successfully updated.');
} else {
    console.log('Could not find markers.');
}

