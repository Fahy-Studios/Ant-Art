const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /useEffect\(\(\) => \{\n    if \(status !== 'start_screen'\) \{\n        initLevel\(currentLevelNumber\);\n    \}\n  \}, \[currentLevelNumber, initLevel, status\]\);/,
  `useEffect(() => {
    // Only re-initialize when level number or game mode changes.
    // Avoid depending on 'status' to prevent grid resets during gameplay.
    initLevel(currentLevelNumber);
  }, [currentLevelNumber, initLevel]);`
);

fs.writeFileSync('src/App.tsx', code);
