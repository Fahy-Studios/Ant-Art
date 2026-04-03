const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Move jump targets to (-1, level.rows)
appContent = appContent.replace(
  /startJumpAnim\(blob, 0, level!\.rows, 'queue'/g,
  `startJumpAnim(blob, -1, level!.rows, 'queue'`
);
appContent = appContent.replace(
  /startJumpAnim\(blob, 0, level!\.rows, 'waiting'/g,
  `startJumpAnim(blob, -1, level!.rows, 'waiting'`
);

// 2. Move visual pads
appContent = appContent.replace(
  /const inPx = 0 \* \(CELL_SIZE \+ GRID_GAP\);/g,
  `const inPx = -1 * (CELL_SIZE + GRID_GAP);`
);
appContent = appContent.replace(
  /const outPx = \(level\.cols - 1\) \* \(CELL_SIZE \+ GRID_GAP\);/g,
  `const outPx = level.cols * (CELL_SIZE + GRID_GAP);`
);

// 3. Fully replace the isExiting block to match the counter-clockwise perimeter flow
const exitingStart = appContent.indexOf('if (isExiting) {');
const exitingEnd = appContent.indexOf('const nextKey = `${nextR},${nextC}`;', exitingStart);

const newExitingBlock = `if (isExiting) {
                const DEST_ROW = level!.rows - 1;
                const DEST_COL = -1;

                let currentPassedOut = ant.hasPassedOutPad;
                if (row === level!.rows && col === level!.cols && !currentPassedOut) {
                    // Counter decrement check: If it steps on the OUT pad, remove from active count
                    setActiveCounter(c => Math.max(0, c - 1));
                    currentPassedOut = true;
                    updates.set(id, { ...ant, hasPassedOutPad: true });
                }

                if (row === DEST_ROW && col === DEST_COL && currentPassedOut) {
                    // Reached the jump point above IN pad! Now we bounce to the reserved slot.
                    const targetWaitingSlot = ant.targetWaitingSlot !== undefined ? ant.targetWaitingSlot : -1;
                    
                    if (targetWaitingSlot !== -1) {
                        const startPos = getAbsoluteCellCenter(row, col);
                        const endPos = getAbsoluteElementCenter('waiting', targetWaitingSlot);
                        setJumpAnims(prev => [...prev, { id: crypto.randomUUID(), startX: startPos.x, startY: startPos.y, endX: endPos.x, endY: endPos.y, startTime: performance.now(), duration: 500, progress: 0, blob: { color, digit }, targetCol: targetWaitingSlot, targetRow: -1, isBounce: true, finalTargetCol: -1, finalTargetRow: -1 }]);
                    }
                    
                    // Remove ant from grid
                    setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
                    return;
                }

                let nextR = row;
                let nextC = col;
                let dir = 'down';

                if (currentPassedOut) {
                    // We are taking a counter-clockwise path around the outer ring
                    const minR = -1; const maxR = level!.rows;
                    const minC = -1; const maxC = level!.cols;
                    
                    if (col === maxC && row > minR) { nextR = row - 1; dir = 'up'; } // Up the right edge
                    else if (row === minR && col > minC) { nextC = col - 1; dir = 'left'; } // Left across the top
                    else if (col === minC && row < DEST_ROW) { nextR = row + 1; dir = 'down'; } // Down the left edge
                } else {
                    // We are trying to reach the OUT pad at (level.rows, level.cols)
                    if (row === level!.rows) {
                        if (col < level!.cols) { nextC = col + 1; dir = 'right'; }
                    } else {
                        // BFS to bottom edge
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
                    }
                }
                `;

appContent = appContent.substring(0, exitingStart) + newExitingBlock + appContent.substring(exitingEnd);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Pads moved outside grid, counter-clockwise perimeter walk implemented.');
