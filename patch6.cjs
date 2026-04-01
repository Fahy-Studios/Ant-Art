const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// The grids with '0' will be 'neutral'. If we want them to be blocks, the ant shouldn't be able to move on them.
// In findNearestTarget, replace: `grid[startR][entryCol].state === 'path' || grid[startR][entryCol].state === 'neutral'`
// with just `grid[startR][entryCol].state === 'path'`

code = code.replace(
  "if (grid[startR][entryCol].state === 'path' || grid[startR][entryCol].state === 'neutral') {",
  "if (grid[startR][entryCol].state === 'path') {"
);

code = code.replace(
  "} else if (grid[nr][nc].state === 'path' || grid[nr][nc].state === 'neutral') {",
  "} else if (grid[nr][nc].state === 'path') {"
);

// In the thinking logic (BFS for path):
code = code.replace(
  "if (!visited.has(key) && (grid[n.r][n.c].state === 'path' || grid[n.r][n.c].state === 'neutral') && !pathVisited.has(key)) {",
  "if (!visited.has(key) && grid[n.r][n.c].state === 'path' && !pathVisited.has(key)) {"
);


fs.writeFileSync('src/App.tsx', code);
