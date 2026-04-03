const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Update jump target for Queue clicks
appContent = appContent.replace(
  /startJumpAnim\(blob, target\.entryCol, level!\.rows - 1, 'queue', queueIdx, false, target\.c, target\.r\);/,
  `startJumpAnim(blob, -1, level!.rows, 'queue', queueIdx, false, target.c, target.r);`
);

// 2. Update jump target for Waiting Slot clicks
appContent = appContent.replace(
  /startJumpAnim\(blob, target\.entryCol, level!\.rows - 1, 'waiting', slotIdx, false, target\.c, target\.r\);/,
  `startJumpAnim(blob, -1, level!.rows, 'waiting', slotIdx, false, target.c, target.r);`
);

// 3. Update Finished Jump handler
const oldFinishedJump = /const landingTile = newGrid\[targetRow\]\[targetCol\];\s*let newDigit = blob\.digit;\s*let isEating = false;\s*if \(landingTile\.state === 'colored' && landingTile\.color === blob\.color\) \{\s*newGrid\[targetRow\] = \[\.\.\.newGrid\[targetRow\]\]; \/\/ Create copy of row\s*newGrid\[targetRow\]\[targetCol\] = \{ \.\.\.landingTile, state: 'path' \};\s*gridMutated = true;\s*newDigit -= 1;\s*isEating = true;\s*playSound\(523, 'sine', 0\.1\);\s*\}/;

const newFinishedJump = `let newDigit = blob.digit;
                  let isEating = false;
                  
                  if (targetRow >= 0 && targetRow < level!.rows && targetCol >= 0 && targetCol < level!.cols) {
                      const landingTile = newGrid[targetRow][targetCol];
                      if (landingTile.state === 'colored' && landingTile.color === blob.color) {
                          newGrid[targetRow] = [...newGrid[targetRow]]; // Create copy of row
                          newGrid[targetRow][targetCol] = { ...landingTile, state: 'path' };
                          gridMutated = true;
                          newDigit -= 1;
                          isEating = true;
                          playSound(523, 'sine', 0.1);
                      }
                  }`;

appContent = appContent.replace(oldFinishedJump, newFinishedJump);

// 4. Update standard BFS to allow walking on the outer ring
const oldStandardBFS = `for (const n of cns) {
                        if (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols) {
                            const key = \`\${n.r},\${n.c}\`;
                            // Do NOT treat occupied tiles as walls for pathfinding, so ants don't get trapped by traffic!
                            // We will handle the traffic jam at the step execution.
                            if (!visited.has(key) && grid[n.r][n.c].state === 'path' ) {
                                visited.add(key);
                                q.push({r: n.r, c: n.c, path: [...curr.path, {r: n.r, c: n.c, dir: n.dir}]});
                            }
                        }
                    }`;

const newStandardBFS = `for (const n of cns) {
                        const isInside = n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols;
                        const isOuterRing = (n.r === -1 || n.r === level!.rows || n.c === -1 || n.c === level!.cols) && (n.r >= -1 && n.r <= level!.rows && n.c >= -1 && n.c <= level!.cols);
                        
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

appContent = appContent.replace(oldStandardBFS, newStandardBFS);

// 5. Update Relaxed BFS to allow walking on the outer ring
const oldRelaxedBFS = `for(const n of neighbors) {
                            if (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols) {
                                const k = \`\${n.r},\${n.c}\`;
                                if (!relaxVisited.has(k)) {
                                    relaxVisited.add(k);
                                    if (grid[n.r][n.c].state === 'colored' && grid[n.r][n.c].color === color) {
                                        pathExistsIfEmpty = true; break;
                                    } else if (grid[n.r][n.c].state === 'path') {
                                        relaxQ.push({r: n.r, c: n.c});
                                    }
                                }
                            }
                        }`;

const newRelaxedBFS = `for(const n of neighbors) {
                            const isInside = n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols;
                            const isOuterRing = (n.r === -1 || n.r === level!.rows || n.c === -1 || n.c === level!.cols) && (n.r >= -1 && n.r <= level!.rows && n.c >= -1 && n.c <= level!.cols);
                            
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

appContent = appContent.replace(oldRelaxedBFS, newRelaxedBFS);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Launch path and grid entry logic executed successfully.');
