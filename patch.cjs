const fs = require('fs');
let code = fs.readFileSync('src/generator.ts', 'utf8');

code = code.replace(
  "const queues: Blob[][] = [[], [], []];",
  `for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === '') {
        grid[r][c] = '0';
      }
    }
  }

  const queues: Blob[][] = [[], [], []];`
);

fs.writeFileSync('src/generator.ts', code);
