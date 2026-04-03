const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex = /const neighbors = \[\{ r: curr\.r - 1, c: curr\.c \}, \{ r: curr\.r, c: curr\.c \+ 1 \}, \{ r: curr\.r, c: curr\.c - 1 \}, \{ r: curr\.r \+ 1, c: curr\.c \}\];/g;
const replacement = `const neighbors = [{ r: curr.r + 1, c: curr.c }, { r: curr.r, c: curr.c + 1 }, { r: curr.r, c: curr.c - 1 }, { r: curr.r - 1, c: curr.c }];`;

code = code.replace(regex, replacement);

fs.writeFileSync('src/App.tsx', code);
