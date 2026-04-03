const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Update jump target for Queue clicks
appContent = appContent.replace(
  /startJumpAnim\(blob, -1, level!\.rows, 'queue', queueIdx, false, target\.c, target\.r\);/,
  `startJumpAnim(blob, 0, level!.rows, 'queue', queueIdx, false, target.c, target.r);`
);

// 2. Update jump target for Waiting Slot clicks
appContent = appContent.replace(
  /startJumpAnim\(blob, -1, level!\.rows, 'waiting', slotIdx, false, target\.c, target\.r\);/,
  `startJumpAnim(blob, 0, level!.rows, 'waiting', slotIdx, false, target.c, target.r);`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Launch spot executed successfully.');
