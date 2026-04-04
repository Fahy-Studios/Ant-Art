const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The issue: "the path has a rounded outer edge but a sharp inner edge. both edges should be rounded"
// The reason the inner edge is sharp is because `ctx.arcTo` draws a curve bounded by two lines. 
// When you stroke a thick line (`lineWidth = CELL_SIZE`), the outer edge of the stroke naturally expands around the corner and looks round. 
// But the inner edge gets squished against the sharp mathematical intersection of the two lines, unless the `cornerRadius` is larger than HALF the `lineWidth`.
// Currently `cornerRadius = 24`. `CELL_SIZE` is 50. Half of 50 is 25.
// Since 24 is less than 25, the inner edge creates a sharp intersection!
// We need to increase `cornerRadius` so it is significantly larger than `CELL_SIZE / 2`.
// E.g., `cornerRadius = 35` or `40`.

appContent = appContent.replace(
  /const cornerRadius = 24;/g,
  `const cornerRadius = 40;`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Corner radius increased to soften inner edge.');
