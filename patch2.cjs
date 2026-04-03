const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex1 = /const neighbors = \[\{ r: row - 1, c: col, dir: 'up' \}, \{ r: row, c: col \+ 1, dir: 'right' \}, \{ r: row, c: col - 1, dir: 'left' \}, \{ r: row \+ 1, c: col, dir: 'down' \}\];/g;
const replacement1 = `const neighbors = [{ r: row + 1, c: col, dir: 'down' }, { r: row, c: col + 1, dir: 'right' }, { r: row, c: col - 1, dir: 'left' }, { r: row - 1, c: col, dir: 'up' }];`;

code = code.replace(regex1, replacement1);

// Remove the `pathVisited` filter from the relaxed BFS check as well
code = code.replace(/else if \(grid\[n\.r\]\[n\.c\]\.state === 'path' && !pathVisited\.has\(k\)\)/g, "else if (grid[n.r][n.c].state === 'path')");

code = code.replace(/&& !pathVisited\.has\(key\)/g, '');

fs.writeFileSync('src/App.tsx', code);
