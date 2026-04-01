const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// I need to ensure the App.tsx setActiveBlobs has `prevDir` added to all instances!
appContent = appContent.replace(
    /lastDir: move\.dir/g,
    "lastDir: move.dir, prevDir: ant.lastDir"
);

appContent = appContent.replace(
    /lastDir: next\.dir/g,
    "lastDir: next.dir, prevDir: ant.lastDir"
);

// We need to verify we replaced it correctly.
fs.writeFileSync(appPath, appContent);
