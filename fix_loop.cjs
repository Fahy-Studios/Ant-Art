const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Remove the standalone updates.set which gets overwritten
appContent = appContent.replace(
  /updates\.set\(id, \{ \.\.\.ant, hasPassedOutPad: true \}\);/g,
  ``
);

// 2. Inject hasPassedOutPad into the final updates.set statement for exiting ants
const oldUpdate = /updates\.set\(id, \{ \.\.\.ant, row: nextR, col: nextC, prevRow: row, prevCol: col, startTime: newStartTime, duration: 120, moveProgress: 0, lastDir: dir, prevDir: ant\.lastDir, isEating: false \}\);/g;

const newUpdate = `updates.set(id, { ...ant, hasPassedOutPad: currentPassedOut, row: nextR, col: nextC, prevRow: row, prevCol: col, startTime: newStartTime, duration: 120, moveProgress: 0, lastDir: dir, prevDir: ant.lastDir, isEating: false });`;

appContent = appContent.replace(oldUpdate, newUpdate);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed exiting loop bug.');
