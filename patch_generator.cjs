const fs = require('fs');
let genPath = 'src/generator.ts';
let code = fs.readFileSync(genPath, 'utf-8');

// Inside generateManualLevel, check if rawGrid is already a full level object
const legacyRegex = /function generateManualLevel\(levelIndex: number, random: \(\) => number\): Level \{[\s\n]*const rawGrid = LEVEL_GRIDS\[levelIndex - 1\];/;

const newLegacy = `function generateManualLevel(levelIndex: number, random: () => number): Level {
  const rawGrid = LEVEL_GRIDS[levelIndex - 1];

  // If the level is a full JSON object (uploaded directly), just return it!
  if (typeof rawGrid === 'object' && !Array.isArray(rawGrid) && rawGrid.queues) {
    // Ensure the ID matches the current level index
    rawGrid.id = levelIndex;
    return JSON.parse(JSON.stringify(rawGrid));
  }`;

code = code.replace(legacyRegex, newLegacy);
fs.writeFileSync(genPath, code);
