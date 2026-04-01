const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// The collision issue. Let's look at Movement Thinking Logic
const oldThinkingInit = `  // Movement Thinking logic
  useEffect(() => {
    const thinkingAnts = activeBlobs.filter(a => a.moveProgress === 1 && !a.isDisappearing);
    if (thinkingAnts.length === 0) return;

    const timer = setTimeout(() => {
        const claimedTilesThisTick = new Set<string>();

        thinkingAnts.forEach(ant => {`;

const newThinkingInit = `  // Movement Thinking logic
  useEffect(() => {
    const thinkingAnts = activeBlobs.filter(a => a.moveProgress === 1 && !a.isDisappearing);
    if (thinkingAnts.length === 0) return;

    const timer = setTimeout(() => {
        // Build a map of all currently occupied tiles by ALL active ants (not just thinking ants)
        // We use 'target' positions (row, col) because if an ant is moving, its row/col is its destination.
        const occupiedTiles = new Map<string, string>(); // Key: 'row,col', Value: ant.id
        activeBlobs.forEach(a => {
            if (!a.isDisappearing) {
                occupiedTiles.set(\`\${a.row},\${a.col}\`, a.id);
            }
        });

        const claimedTilesThisTick = new Set<string>();
        
        // Sort thinking ants by age (oldest first gets priority)
        // Since id is a UUID, we can sort by startTime of the ant's creation? We don't have creation time.
        // But activeBlobs order is stable (oldest pushed first).
        const sortedThinkingAnts = [...thinkingAnts];

        const updates = new Map<string, any>();
        let gridMutations = new Map<string, any>(); // To batch grid updates

        sortedThinkingAnts.forEach(ant => {`;

appContent = appContent.replace(oldThinkingInit, newThinkingInit);

// Now we need to update the logic inside the thinking loop.
// 1. Valid Moves (Eating)
const oldValidMoves = `            const validMoves = neighbors.filter(n => 
                n.r >= 0 && n.r < level!.rows && 
                n.c >= 0 && n.c < level!.cols && 
                grid[n.r][n.c].color === color && 
                grid[n.r][n.c].state === 'colored' &&
                !claimedTilesThisTick.has(\`\${n.r},\${n.c}\`) 
            );`;

const newValidMoves = `            const validMoves = neighbors.filter(n => 
                n.r >= 0 && n.r < level!.rows && 
                n.c >= 0 && n.c < level!.cols && 
                grid[n.r][n.c].color === color && 
                grid[n.r][n.c].state === 'colored' &&
                !claimedTilesThisTick.has(\`\${n.r},\${n.c}\`) &&
                !occupiedTiles.has(\`\${n.r},\${n.c}\`) // Don't eat a tile another ant is currently standing on (unlikely but possible)
            );`;
appContent = appContent.replace(oldValidMoves, newValidMoves);

// 2. Handling the Eating Move execution
const oldEatingExec = `                const move = validMoves[0];
                claimedTilesThisTick.add(\`\${move.r},\${move.c}\`);
                
                setGrid(prevGrid => {
                    const nextGrid = [...prevGrid];
                    nextGrid[move.r] = [...nextGrid[move.r]];
                    nextGrid[move.r][move.c] = { ...nextGrid[move.r][move.c], state: 'path' };
                    return nextGrid;
                });
                
                setActiveBlobs(prev => prev.map(a => a.id === id ? { ...a, row: move.r, col: move.c, prevRow: row, prevCol: col, startTime: performance.now(), duration: 250, moveProgress: 0, digit: digit - 1, lastDir: move.dir, prevDir: ant.lastDir, pathVisited: new Set([...pathVisited, \`\${move.r},\${move.c}\`]), isEating: true } : a));
                playSound(523 + (digit * 10), 'sine', 0.05);`;

const newEatingExec = `                const move = validMoves[0];
                const key = \`\${move.r},\${move.c}\`;
                claimedTilesThisTick.add(key);
                occupiedTiles.set(key, id); // I now occupy this tile
                occupiedTiles.delete(\`\${row},\${col}\`); // I no longer occupy my old tile
                
                gridMutations.set(key, { r: move.r, c: move.c, state: 'path' });
                
                updates.set(id, { ...ant, row: move.r, col: move.c, prevRow: row, prevCol: col, startTime: performance.now(), duration: 250, moveProgress: 0, digit: digit - 1, lastDir: move.dir, prevDir: ant.lastDir, pathVisited: new Set([...pathVisited, key]), isEating: true });
                playSound(523 + (digit * 10), 'sine', 0.05);`;
appContent = appContent.replace(oldEatingExec, newEatingExec);

// 3. Handling Exiting Move execution
const oldExitingExec = `                setActiveBlobs(prev => prev.map(a => a.id === id ? { ...a, row: nextR, col: nextC, prevRow: row, prevCol: col, startTime: performance.now(), duration: 120, moveProgress: 0, lastDir: dir, prevDir: ant.lastDir, isEating: false } : a));
                return; // Skip normal eating logic!`;

const newExitingExec = `                const nextKey = \`\${nextR},\${nextC}\`;
                
                // Collision Detection for Exiting
                if (occupiedTiles.has(nextKey) || claimedTilesThisTick.has(nextKey)) {
                    // There is an ant in the way!
                    const blockingAntId = occupiedTiles.get(nextKey);
                    if (blockingAntId) {
                        const blockingAnt = activeBlobs.find(a => a.id === blockingAntId);
                        // Is the blocking ant mutually blocked by US? (Head-on collision)
                        // If it is, we climb over them (swap tiles). But we only need to move ourselves, and let the other ant handle its own pathing next turn, or we force it now.
                        // For simplicity: If the tile is occupied, we just WAIT (skip this turn).
                        // If it's a permanent deadlock, they will sit there.
                        // To prevent permanent deadlock, let's implement the Climb Over!
                        if (blockingAnt && blockingAnt.moveProgress === 1 && blockingAnt.isExiting && blockingAnt.row === nextR && blockingAnt.col === nextC) {
                           // The other ant is also exiting and waiting. Let's just swap!
                           // We will move to nextR/nextC. But wait, if we both move into each other, we pass through.
                           // Actually, if we just IGNORE collision when exiting, they visually clip through each other. This is Options A "Climb Over"!
                           // "Because of our smooth 120ms animation interpolation, swapping their coordinates will visually look exactly like they are fluidly sliding past/over each other"
                           // SO FOR EXITING ANTS ON THE OUTER RING, WE JUST ALLOW CLIP!
                        } else {
                            // If we are inside the grid and hit a working ant, we WAIT.
                            return; // Skip turn
                        }
                    } else {
                        return; // Skip turn
                    }
                }
                
                claimedTilesThisTick.add(nextKey);
                occupiedTiles.set(nextKey, id);
                occupiedTiles.delete(\`\${row},\${col}\`);

                updates.set(id, { ...ant, row: nextR, col: nextC, prevRow: row, prevCol: col, startTime: performance.now(), duration: 120, moveProgress: 0, lastDir: dir, prevDir: ant.lastDir, isEating: false });
                return; // Skip normal eating logic!`;
appContent = appContent.replace(oldExitingExec, newExitingExec);

// 4. Normal Pathfinding logic (Navigating)
const oldEnsFilter = `                    const ens = cns.filter(n => n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols && grid[n.r][n.c].color === color && grid[n.r][n.c].state === 'colored');`;
const newEnsFilter = `                    const ens = cns.filter(n => n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols && grid[n.r][n.c].color === color && grid[n.r][n.c].state === 'colored' && !claimedTilesThisTick.has(\`\${n.r},\${n.c}\`) && !occupiedTiles.has(\`\${n.r},\${n.c}\`));`;
appContent = appContent.replace(oldEnsFilter, newEnsFilter);

const oldNavFilter = `                        if (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols) {
                            const key = \`\${n.r},\${n.c}\`;
                            if (!visited.has(key) && grid[n.r][n.c].state === 'path' && !pathVisited.has(key)) {
                                visited.add(key);
                                q.push({r: n.r, c: n.c, path: [...curr.path, {r: n.r, c: n.c, dir: n.dir}]});
                            }
                        }`;
const newNavFilter = `                        if (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols) {
                            const key = \`\${n.r},\${n.c}\`;
                            // Treat occupied tiles as solid walls!
                            const isOccupied = occupiedTiles.has(key) || claimedTilesThisTick.has(key);
                            if (!visited.has(key) && grid[n.r][n.c].state === 'path' && !pathVisited.has(key) && !isOccupied) {
                                visited.add(key);
                                q.push({r: n.r, c: n.c, path: [...curr.path, {r: n.r, c: n.c, dir: n.dir}]});
                            }
                        }`;
appContent = appContent.replace(oldNavFilter, newNavFilter);

// 5. Normal Navigating Execution
const oldNavExec = `                if (foundPath && foundPath.length > 0) {
                    const next = foundPath[0];
                    setActiveBlobs(prev => prev.map(a => a.id === id ? { ...a, row: next.r, col: next.c, prevRow: row, prevCol: col, startTime: performance.now(), duration: 120, moveProgress: 0, lastDir: next.dir, prevDir: ant.lastDir, pathVisited: new Set([...pathVisited, \`\${next.r},\${next.c}\`]), isEating: false } : a));
                    playSound(300, 'sine', 0.05); 
                } else { finishBlobMove(ant); }
            }
        });
    }, 20); // Reduced this delay slightly so smooth animations look more continuous`;

const newNavExec = `                if (foundPath && foundPath.length > 0) {
                    const next = foundPath[0];
                    const nextKey = \`\${next.r},\${next.c}\`;
                    claimedTilesThisTick.add(nextKey);
                    occupiedTiles.set(nextKey, id);
                    occupiedTiles.delete(\`\${row},\${col}\`);

                    updates.set(id, { ...ant, row: next.r, col: next.c, prevRow: row, prevCol: col, startTime: performance.now(), duration: 120, moveProgress: 0, lastDir: next.dir, prevDir: ant.lastDir, pathVisited: new Set([...pathVisited, nextKey]), isEating: false });
                    playSound(300, 'sine', 0.05); 
                } else {
                    // Check if we are stuck because of another ant, or truly finished.
                    // If there is ANY valid target color left, but no path, we might just be blocked by traffic.
                    // Run a relaxed BFS ignoring occupiedTiles to see if a path technically exists.
                    let pathExistsIfEmpty = false;
                    const relaxQ = [{r: row, c: col}];
                    const relaxVisited = new Set([\`\${row},\${col}\`]);
                    while(relaxQ.length > 0) {
                        const curr = relaxQ.shift()!;
                        const neighbors = [{ r: curr.r - 1, c: curr.c }, { r: curr.r, c: curr.c + 1 }, { r: curr.r, c: curr.c - 1 }, { r: curr.r + 1, c: curr.c }];
                        for(const n of neighbors) {
                            if (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols) {
                                const k = \`\${n.r},\${n.c}\`;
                                if (!relaxVisited.has(k)) {
                                    relaxVisited.add(k);
                                    if (grid[n.r][n.c].state === 'colored' && grid[n.r][n.c].color === color) {
                                        pathExistsIfEmpty = true; break;
                                    } else if (grid[n.r][n.c].state === 'path' && !pathVisited.has(k)) {
                                        relaxQ.push({r: n.r, c: n.c});
                                    }
                                }
                            }
                        }
                        if (pathExistsIfEmpty) break;
                    }

                    if (pathExistsIfEmpty) {
                        // We are just stuck in traffic! Wait (skip turn).
                        // Optionally: Climb over if head-on deadlock. For now, waiting is safest.
                        return;
                    } else {
                        // Truly nowhere to go.
                        finishBlobMove(ant); 
                    }
                }
            }
        });

        // Apply batched updates!
        if (gridMutations.size > 0) {
            setGrid(prevGrid => {
                const nextGrid = [...prevGrid];
                gridMutations.forEach(mut => {
                    nextGrid[mut.r] = [...nextGrid[mut.r]];
                    nextGrid[mut.r][mut.c] = { ...nextGrid[mut.r][mut.c], state: mut.state };
                });
                return nextGrid;
            });
        }
        
        if (updates.size > 0) {
            setActiveBlobs(prev => prev.map(a => updates.has(a.id) ? updates.get(a.id) : a));
        }

    }, 20); // Reduced this delay slightly so smooth animations look more continuous`;

appContent = appContent.replace(oldNavExec, newNavExec);

fs.writeFileSync(appPath, appContent);
console.log('Fixed collision!');
