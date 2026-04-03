const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Remove persistent pathVisited constraint
code = code.replace(/&& !pathVisited\.has\(key\)/g, '');

// 2. Invert sorting priority for validMoves (Down > Right/Left > Up)
// Currently it is:
// if (a.r !== b.r) return b.r - a.r; 
// return a.c - b.c; 
// Wait, the current is: b.r - a.r means larger r (Down) comes first. So it already prioritizes Down?
// Let's check the code.
// const neighbors = [{ r: row - 1, c: col, dir: 'up' }, { r: row, c: col + 1, dir: 'right' }, { r: row, c: col - 1, dir: 'left' }, { r: row + 1, c: col, dir: 'down' }];
