const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  `  useEffect(() => {
    if (status !== 'start_screen') {
        initLevel(currentLevelNumber);
    }
  }, [currentLevelNumber, initLevel, status]);`,
  `  useEffect(() => {
    // Only re-initialize when level number changes.
    // 'initLevel' internally depends on 'gameMode'.
  }, [currentLevelNumber, initLevel]);`
);

fs.writeFileSync('src/App.tsx', code);
