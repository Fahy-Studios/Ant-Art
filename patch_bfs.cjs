const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Optimize findNearestTarget BFS
content = content.replace(
    /const q = \[\{ r: startR, c: entryCol \}\];\n\s*const visited = new Set\(\[`\$\{startR\},\$\{entryCol\}`\]\);\n\s*while\(q\.length > 0\) \{[\s\S]*?q\.push\(\{ r: nr, c: nc \}\);\n\s*\}\n\s*\}\n\s*\}\n\s*\}/,
    `const q = [{ r: startR, c: entryCol }];
            let qIdx = 0;
            const visited = new Set([startR * 1000 + entryCol]);
            
            while(qIdx < q.length) {
                const { r, c } = q[qIdx++];
                const neighbors = [{ nr: r - 1, nc: c }, { nr: r, nc: c + 1 }, { nr: r, nc: c - 1 }, { nr: r + 1, nc: c }];
                
                for (const { nr, nc } of neighbors) {
                    if (nr >= 0 && nr < level.rows && nc >= 0 && nc < level.cols) {
                        const key = nr * 1000 + nc;
                        if (!visited.has(key)) {
                            visited.add(key);
                            if (grid[nr][nc].state === 'colored' && grid[nr][nc].color === color) {
                                targets.push({ r: nr, c: nc, dist: level.rows - 1 - nr, entryCol: entryCol });
                            } else if (grid[nr][nc].state === 'path') {
                                q.push({ r: nr, c: nc });
                            }
                        }
                    }
                }
            }`
);

// 2. Optimize isExiting fallback BFS
content = content.replace(
    /const q = \[\{ r: row, c: col, path: \[\] as \{r: number, c: number, dir: string\}\[\] \}\];\n\s*const visited = new Set\(\[`\$\{row\},\$\{col\}`\]\);\n\s*let foundEscapePath = null;\n\s*while \(q\.length > 0\) \{[\s\S]*?if \(foundEscapePath && foundEscapePath\.length > 0\)/,
    `const q = [{ r: row, c: col, path: [] as {r: number, c: number, dir: string}[] }];
                    let qIdx = 0;
                    const visited = new Set([row * 1000 + col]);
                    let foundEscapePath = null;

                    while (qIdx < q.length) {
                        const curr = q[qIdx++];
                        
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
                            const key = n.r * 1000 + n.c;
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

                    if (foundEscapePath && foundEscapePath.length > 0)`
);

// 3. Optimize Target-Seeking BFS
content = content.replace(
    /const q = \[\{r: row, c: col, path: \[\] as \{r: number, c: number, dir: string\}\[\]\}\];\n\s*const visited = new Set\(\[`\$\{row\},\$\{col\}`\]\);\n\s*let foundPath = null;\n\s*let bestTarget = \{ r: -1, c: Infinity \}; \n\s*while \(q\.length > 0\) \{[\s\S]*?if \(foundPath && foundPath\.length > 0\)/,
    `const q = [{r: row, c: col, path: [] as {r: number, c: number, dir: string}[]}];
                let qIdx = 0;
                const visited = new Set([row * 1000 + col]);
                let foundPath = null;
                
                let bestTarget = { r: -1, c: Infinity }; 

                while (qIdx < q.length) {
                    const curr = q[qIdx++];
                    const cns = [{ r: curr.r - 1, c: curr.c, dir: 'up' }, { r: curr.r, c: curr.c + 1, dir: 'right' }, { r: curr.r, c: curr.c - 1, dir: 'left' }, { r: curr.r + 1, c: curr.c, dir: 'down' }];
                    
                    const ens = cns.filter(n => n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols && grid[n.r][n.c].color === color && grid[n.r][n.c].state === 'colored' && !claimedTilesThisTick.has(\`\${n.r},\${n.c}\`) && !occupiedTiles.has(\`\${n.r},\${n.c}\`));
                    
                    if (ens.length > 0 && curr.path.length > 0) {
                        ens.sort((a, b) => {
                            if (a.r !== b.r) return b.r - a.r;
                            return a.c - b.c;
                        });
                        
                        const candidate = ens[0];
                        if (candidate.r > bestTarget.r || (candidate.r === bestTarget.r && candidate.c < bestTarget.c)) {
                            bestTarget = candidate;
                            foundPath = curr.path;
                        }
                    }

                    for (const n of cns) {
                        if (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols) {
                            const keyString = \`\${n.r},\${n.c}\`;
                            const keyNum = n.r * 1000 + n.c;
                            // Do NOT treat occupied tiles as walls for pathfinding, so ants don't get trapped by traffic!
                            // We will handle the traffic jam at the step execution.
                            if (!visited.has(keyNum) && grid[n.r][n.c].state === 'path' && !pathVisited.has(keyString)) {
                                visited.add(keyNum);
                                q.push({r: n.r, c: n.c, path: [...curr.path, {r: n.r, c: n.c, dir: n.dir}]});
                            }
                        }
                    }
                }
                if (foundPath && foundPath.length > 0)`
);

// 4. Optimize Relaxed Traffic BFS
content = content.replace(
    /const relaxQ = \[\{r: row, c: col\}\];\n\s*const relaxVisited = new Set\(\[`\$\{row\},\$\{col\}`\]\);\n\s*while\(relaxQ\.length > 0\) \{[\s\S]*?if \(pathExistsIfEmpty\)/,
    `const relaxQ = [{r: row, c: col}];
                    let relaxQIdx = 0;
                    const relaxVisited = new Set([row * 1000 + col]);
                    while(relaxQIdx < relaxQ.length) {
                        const curr = relaxQ[relaxQIdx++];
                        const neighbors = [{ r: curr.r - 1, c: curr.c }, { r: curr.r, c: curr.c + 1 }, { r: curr.r, c: curr.c - 1 }, { r: curr.r + 1, c: curr.c }];
                        for(const n of neighbors) {
                            if (n.r >= 0 && n.r < level!.rows && n.c >= 0 && n.c < level!.cols) {
                                const kNum = n.r * 1000 + n.c;
                                const kString = \`\${n.r},\${n.c}\`;
                                if (!relaxVisited.has(kNum)) {
                                    relaxVisited.add(kNum);
                                    if (grid[n.r][n.c].state === 'colored' && grid[n.r][n.c].color === color) {
                                        pathExistsIfEmpty = true; break;
                                    } else if (grid[n.r][n.c].state === 'path' && !pathVisited.has(kString)) {
                                        relaxQ.push({r: n.r, c: n.c});
                                    }
                                }
                            }
                        }
                        if (pathExistsIfEmpty) break;
                    }

                    if (pathExistsIfEmpty)`
);


fs.writeFileSync('src/App.tsx', content);
