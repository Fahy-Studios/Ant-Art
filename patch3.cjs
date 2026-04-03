const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex = /const cns = \[\{ r: curr\.r - 1, c: curr\.c, dir: 'up' \}, \{ r: curr\.r, c: curr\.c \+ 1, dir: 'right' \}, \{ r: curr\.r, c: curr\.c - 1, dir: 'left' \}, \{ r: curr\.r \+ 1, c: curr\.c, dir: 'down' \}\];/g;
const replacement = `const cns = [{ r: curr.r + 1, c: curr.c, dir: 'down' }, { r: curr.r, c: curr.c + 1, dir: 'right' }, { r: curr.r, c: curr.c - 1, dir: 'left' }, { r: curr.r - 1, c: curr.c, dir: 'up' }];`;

code = code.replace(regex, replacement);

fs.writeFileSync('src/App.tsx', code);
