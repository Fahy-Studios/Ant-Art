const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// If an ant is exiting, it currently tries to find the shortest geometric path to the edge.
// However, the visual grid might be blocked by remaining colored tiles!
// If `isExiting` ants blindly walk "left" because `distLeft` is shortest, they will phase visibly THROUGH colored blocks which looks like a bug.
// To fix this, an exiting ant should run a BFS to find the shortest path to ANY boundary tile (r === -1 || r === level.rows || c === -1 || c === level.cols).
// If NO path exists (e.g. completely boxed in), it can phase through as a fallback.
// Wait, actually, the user said "ants are sometimes getting stuck within grid, why is that? I assume they cant go backwards? Let's allow it while existing only"

// AH! The user is talking about ants getting stuck while EXITING because my BFS logic prevents ants from going backwards!
// My BFS logic uses `pathVisited`!
// Let's check `isExiting`... I didn't use BFS for exiting! I just did `nextR = row - 1`.
// Why would an ant get stuck if it does `nextR = row - 1` without checking `pathVisited`?
// Oh! If the ant is walking, it's NOT checking obstacles. It literally forces `row: nextR`.
// Why did the user say "I assume they cant go backwards?"
// OH! The user is talking about NORMAL movement getting stuck!
// Look at line 563: `if (!visited.has(key) && grid[n.r][n.c].state === 'path' && !pathVisited.has(key))`
// `pathVisited` permanently prevents an ant from ever stepping on the same tile twice!
// If an ant clears a block, but then its next target is blocked, it might need to BACKTRACK through its own `pathVisited`!
// Wait! If the ant is forced to backtrack, but `!pathVisited.has(key)` stops it, it will return NO PATH (`foundPath` is null) and call `finishBlobMove(ant)`.
// Then, inside `finishBlobMove`, the ant transitions into `isExiting: true`.
// So the ant *gives up* its mission because it can't backtrack!
// AND when it exits, if it's trapped in a U-shape, my exit logic just says "walk towards nearest edge".
// If nearest edge is UP, it goes UP, but the screenshot shows an ant at row 3, col 3 trapped in a U-shape of colored tiles.
// If it goes UP, it visually phases through a colored block. Wait, the screenshot shows it trapped in an EMPTY U-shape!
// Wait, the user said "Let's allow it while existing only".
// Oh, the user misspelled "exiting"! They meant "allow it to go backwards while exiting only"!
// But my exiting logic *doesn't* check pathVisited at all. It just walks straight to the edge.
// Let's implement a BFS for exiting!
// "Ants should walk to that location by exiting the grid to whatever closest edge they can reach"

// Let's rewrite the exiting logic to use a proper BFS that can find a path to the outer ring, allowing it to walk on any empty tile (ignoring `pathVisited`).

const regex = /\/\/ We are inside the grid![\s\S]*?else \{ nextR = row - 1; dir = 'up'; \}/;

const newExitingPathfinding = `// We are inside the grid!
                    // Run a BFS to find the shortest path to ANY outer ring tile (-1 or maxR/maxC)
                    // We can walk on ANY 'path' tile, ignoring pathVisited!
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
                                // We can step on this neighbor if it's an outer ring tile, OR if it's an empty path
                                const isOuterRing = n.r === minR || n.r === maxR || n.c === minC || n.c === maxC;
                                const isWalkable = isOuterRing || (n.r >= 0 && n.r < maxR && n.c >= 0 && n.c < maxC && grid[n.r][n.c].state === 'path');
                                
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
                        // Fallback: Just phase through walls to the nearest edge if completely trapped
                        const distTop = row - minR;
                        const distBottom = maxR - row;
                        const distLeft = col - minC;
                        const distRight = maxC - col;
                        const minDist = Math.min(distTop, distBottom, distLeft, distRight);
                        if (minDist === distBottom) { nextR = row + 1; dir = 'down'; }
                        else if (minDist === distLeft) { nextC = col - 1; dir = 'left'; }
                        else if (minDist === distRight) { nextC = col + 1; dir = 'right'; }
                        else { nextR = row - 1; dir = 'up'; }
                    }`;

appContent = appContent.replace(regex, newExitingPathfinding);
fs.writeFileSync(appPath, appContent);
console.log('Fixed exiting pathfinding.');
