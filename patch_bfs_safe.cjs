const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Optimize findNearestTarget BFS
content = content.replace(
    /const q = \[\{ r: startR, c: entryCol \}\];\n\s*const visited = new Set\(\[`\$\{startR\},\$\{entryCol\}`\]\);\n\s*while\s*\(q\.length > 0\)\s*\{\n\s*const \{ r, c \} = q\.shift\(\)!;\n\s*const neighbors = \[\{ nr: r - 1, nc: c \}, \{ nr: r, nc: c \+ 1 \}, \{ nr: r, nc: c - 1 \}, \{ nr: r \+ 1, nc: c \}\];\n\s*for \(const \{ nr, nc \} of neighbors\) \{\n\s*if \(nr >= 0 && nr < level\.rows && nc >= 0 && nc < level\.cols\) \{\n\s*const key = `\$\{nr\},\$\{nc\}`;\n\s*if \(!visited\.has\(key\)\) \{\n\s*visited\.add\(key\);\n\s*if \(grid\[nr\]\[nc\]\.state === 'colored' && grid\[nr\]\[nc\]\.color === color\) \{\n\s*targets\.push\(\{ r: nr, c: nc, dist: level\.rows - 1 - nr, entryCol: entryCol \}\);\n\s*\} else if \(grid\[nr\]\[nc\]\.state === 'path'\) \{\n\s*q\.push\(\{ r: nr, c: nc \}\);\n\s*\}\n\s*\}\n\s*\}\n\s*\}\n\s*\}/,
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
    /const q = \[\{ r: row, c: col, path: \[\] as \{r: number, c: number, dir: string\}\[\] \}\];\n\s*const visited = new Set\(\[`\$\{row\},\$\{col\}`\]\);\n\s*let foundEscapePath = null;\n\s*while \(q\.length > 0\) \{\n\s*const curr = q\.shift\(\)!;/g,
    `const q = [{ r: row, c: col, path: [] as {r: number, c: number, dir: string}[] }];
                    let qIdx = 0;
                    const visited = new Set([\`\${row},\${col}\`]); // kept string to reduce risk, optimizing shift is 90% of gain
                    let foundEscapePath = null;

                    while (qIdx < q.length) {
                        const curr = q[qIdx++];`
);

// 3. Optimize Target-Seeking BFS
content = content.replace(
    /const q = \[\{r: row, c: col, path: \[\] as \{r: number, c: number, dir: string\}\[\]\}\];\n\s*const visited = new Set\(\[`\$\{row\},\$\{col\}`\]\);\n\s*let foundPath = null;\n\s*let bestTarget = \{ r: -1, c: Infinity \};\s*\n\s*while \(q\.length > 0\) \{\n\s*const curr = q\.shift\(\)!;/g,
    `const q = [{r: row, c: col, path: [] as {r: number, c: number, dir: string}[]}];
                let qIdx = 0;
                const visited = new Set([\`\${row},\${col}\`]);
                let foundPath = null;
                
                let bestTarget = { r: -1, c: Infinity }; 

                while (qIdx < q.length) {
                    const curr = q[qIdx++];`
);

// 4. Optimize Relaxed Traffic BFS
content = content.replace(
    /const relaxQ = \[\{r: row, c: col\}\];\n\s*const relaxVisited = new Set\(\[`\$\{row\},\$\{col\}`\]\);\n\s*while\(relaxQ\.length > 0\) \{\n\s*const curr = relaxQ\.shift\(\)!;/g,
    `const relaxQ = [{r: row, c: col}];
                    let relaxQIdx = 0;
                    const relaxVisited = new Set([\`\${row},\${col}\`]);
                    while(relaxQIdx < relaxQ.length) {
                        const curr = relaxQ[relaxQIdx++];`
);

fs.writeFileSync('src/App.tsx', content);
