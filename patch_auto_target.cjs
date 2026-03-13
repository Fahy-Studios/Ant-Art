const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const newFindNearestTarget = `
  const findNearestTarget = (color: string) => {
      if(!level) return null;
      let targets: {r: number, c: number, dist: number}[] = [];
      for(let r = 0; r < level.rows; r++) {
          for(let c = 0; c < level.cols; c++) {
              if (grid[r][c].state === 'colored' && grid[r][c].color === color) {
                  // Must check if there's a valid path up to this target from the bottom.
                  let accessible = true;
                  for (let checkR = level.rows - 1; checkR > r; checkR--) {
                      if (grid[checkR][c].state !== 'path') {
                          accessible = false;
                          break;
                      }
                  }
                  if (accessible) {
                      targets.push({r, c, dist: level.rows - 1 - r});
                  }
              }
          }
      }
      if (targets.length === 0) return null;
      // Sort by smallest distance from the bottom (largest row index)
      targets.sort((a,b) => a.dist - b.dist);
      return targets[0];
  };
`;

code = code.replace(
  /const findNearestTarget = \(color: string\) => \{[\s\S]*?return targets\[0\];\n  \};/,
  newFindNearestTarget
);

fs.writeFileSync('src/App.tsx', code);
