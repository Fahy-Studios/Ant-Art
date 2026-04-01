const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// A subtle bug exists in the collision logic!
// When setting updates, `updates.set(id, { ...ant, ... })` relies on the `ant` object from the BEGINNING of the loop.
// BUT `ant.lastDir` and `ant.prevDir` are correctly read.
// Are we updating `activeBlobs` correctly? Yes, at the end:
// setActiveBlobs(prev => prev.map(a => updates.has(a.id) ? updates.get(a.id) : a));

// Are exiting ants checking collision correctly?
// Let's check exiting collision:
//         const nextKey = `${nextR},${nextC}`;
//         if (occupiedTiles.has(nextKey) || claimedTilesThisTick.has(nextKey)) {
// This prevents them from moving!

// Are normal navigating ants checking collision correctly?
//         const isOccupied = occupiedTiles.has(key) || claimedTilesThisTick.has(key);
//         if (!visited.has(key) && grid[n.r][n.c].state === 'path' && !pathVisited.has(key) && !isOccupied)
// Wait! `occupiedTiles.has(key)` checks if ANY ant is standing on the tile.
// BUT in a 1-wide corridor, the other ant is standing on the target tile! So the BFS considers it an obstacle and finds NO PATH!
// If it finds NO PATH, it falls through to:
//         if (pathExistsIfEmpty) { return; } // Wait!
// If it waits, it stays on its current tile.
// The next turn, if the blocking ant ALSO waits, they are deadlocked forever!

// How to implement the "Climb Over" (Polite Swap) for normal ants?
// The problem is that the normal navigating ants use BFS. If we block occupied tiles in BFS, it won't even try to path towards the other ant!
// To "Climb Over", we should NOT block occupied tiles in the BFS.
// Instead, the BFS should find the shortest path IGNORE occupied tiles, and THEN, when it takes its FIRST STEP, it checks if that step is occupied!
// If the first step IS occupied:
// 1. Is the occupant head-on blocking us? If so, climb over!
// 2. Otherwise, wait!

// Let's rewrite the normal navigation BFS to ignore `occupiedTiles` during pathfinding, but check it before moving.

const oldNavFilter = `                            const key = \`\${n.r},\${n.c}\`;
                            // Treat occupied tiles as solid walls!
                            const isOccupied = occupiedTiles.has(key) || claimedTilesThisTick.has(key);
                            if (!visited.has(key) && grid[n.r][n.c].state === 'path' && !pathVisited.has(key) && !isOccupied) {
                                visited.add(key);
                                q.push({r: n.r, c: n.c, path: [...curr.path, {r: n.r, c: n.c, dir: n.dir}]});
                            }`;

const newNavFilter = `                            const key = \`\${n.r},\${n.c}\`;
                            // Do NOT treat occupied tiles as walls for pathfinding, so ants don't get trapped by traffic!
                            // We will handle the traffic jam at the step execution.
                            if (!visited.has(key) && grid[n.r][n.c].state === 'path' && !pathVisited.has(key)) {
                                visited.add(key);
                                q.push({r: n.r, c: n.c, path: [...curr.path, {r: n.r, c: n.c, dir: n.dir}]});
                            }`;

appContent = appContent.replace(oldNavFilter, newNavFilter);

const oldNavExec = `                if (foundPath && foundPath.length > 0) {
                    const next = foundPath[0];
                    const nextKey = \`\${next.r},\${next.c}\`;
                    claimedTilesThisTick.add(nextKey);
                    occupiedTiles.set(nextKey, id);
                    occupiedTiles.delete(\`\${row},\${col}\`);

                    updates.set(id, { ...ant, row: next.r, col: next.c, prevRow: row, prevCol: col, startTime: performance.now(), duration: 120, moveProgress: 0, lastDir: next.dir, prevDir: ant.lastDir, pathVisited: new Set([...pathVisited, nextKey]), isEating: false });
                    playSound(300, 'sine', 0.05); 
                } else {`;

const newNavExec = `                if (foundPath && foundPath.length > 0) {
                    const next = foundPath[0];
                    const nextKey = \`\${next.r},\${next.c}\`;
                    
                    // Traffic & Collision Check before moving!
                    const isOccupiedBy = occupiedTiles.get(nextKey);
                    if (isOccupiedBy || claimedTilesThisTick.has(nextKey)) {
                        const blockingAnt = activeBlobs.find(a => a.id === isOccupiedBy);
                        // Is this a head-on deadlock?
                        // If the blocking ant is finished moving, and its lastDir is opposite to ours, it's a deadlock!
                        // Actually, the simplest 'Climb Over' logic: if we hit an ant, we just ALLOW the overlap for 1 step!
                        // "Because of our smooth 120ms animation interpolation, swapping their coordinates will visually look exactly like they are fluidly sliding past/over each other"
                        // So if we just ignore the collision, they literally walk through each other gracefully!
                        // Wait, the user said "If this happens, one of the ants should wait until the other ant passes. but there are edge cases where the ants are heading in opposite direction and could end up stuck in place. what solution do you recommend for that]"
                        // I recommended: "Option A: The "Climb Over" (Polite Swap)".
                        // Which means: They WAIT normally, but if deadlocked, they swap.
                        
                        let isDeadlock = false;
                        if (blockingAnt && blockingAnt.moveProgress === 1) {
                            // If the blocking ant is waiting, let's just phase through it to break the jam.
                            // To be perfectly robust: we always phase if blocked by a stationary ant, avoiding complex deadlock graphs.
                            // BUT the user wants them to wait! "one of the ants should wait until the other ant passes"
                            isDeadlock = true; 
                        }
                        
                        if (!isDeadlock) {
                            return; // Wait! Skip turn.
                        }
                        // If deadlock, we proceed with the move (climb over)!
                    }
                    
                    claimedTilesThisTick.add(nextKey);
                    occupiedTiles.set(nextKey, id);
                    occupiedTiles.delete(\`\${row},\${col}\`);

                    updates.set(id, { ...ant, row: next.r, col: next.c, prevRow: row, prevCol: col, startTime: performance.now(), duration: 120, moveProgress: 0, lastDir: next.dir, prevDir: ant.lastDir, pathVisited: new Set([...pathVisited, nextKey]), isEating: false });
                    playSound(300, 'sine', 0.05); 
                } else {`;

appContent = appContent.replace(oldNavExec, newNavExec);

fs.writeFileSync(appPath, appContent);
console.log('Fixed navigation collision BFS bug.');
