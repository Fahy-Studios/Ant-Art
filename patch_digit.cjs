const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// The blob movement logic handles digit deduction. We need to find the setTimeout block where activeBlob moves.
// It subtracts digit when making a valid move into a colored tile, but also subtracts when moving through a path.

const newMoveLogic = `        if (foundPath && foundPath.length > 0) {
            const nextStep = foundPath[0];
            const newVisited = new Set(pathVisited);
            newVisited.add(\`\${nextStep.r},\${nextStep.c}\`);
            // DO NOT subtract digit when walking on empty path
            setActiveBlob({ row: nextStep.r, col: nextStep.c, color, digit: digit, lastDir: nextStep.dir, pathVisited: newVisited });
            playSound(300, 'sine', 0.05); 
        } else {`;

code = code.replace(
  /if \(foundPath && foundPath\.length > 0\) \{[\s\S]*?playSound\(300, 'sine', 0\.05\);\n        \} else \{/,
  newMoveLogic
);

// We also need to fix the initial target landing digit deduction if it lands on a path instead of a color.
// In the jump animation completion for handleAutoLaunch and handleColumnSelect, it subtracts 1 when landing on finalTarget.
// Wait, the jump completion logic is inside the jumping status effect. Let's look at it.

const newJumpLogic = `                  if (targetRow === finalTargetRow && targetCol === finalTargetCol) {
                      if(newGrid[targetRow][targetCol].hasStar) {
                          newGrid[targetRow][targetCol].hasStar = false;
                          starGained = true;
                          setCollectedStars(prev => prev + 1);
                          playSound(880, 'square', 0.2);
                      }
                      // Deduct only if landing on a colored tile
                      const wasColored = newGrid[targetRow][targetCol].state === 'colored';
                      newGrid[targetRow][targetCol] = { ...newGrid[targetRow][targetCol], state: 'path' };
                      setGrid(newGrid);
                      setActiveBlob({ 
                          row: targetRow, 
                          col: targetCol, 
                          color: blob.color, 
                          digit: wasColored ? blob.digit - 1 : blob.digit, 
                          lastDir: 'up', 
                          pathVisited: new Set([\`\${targetRow},\${targetCol}\`]) 
                      });
                      if(!starGained) playSound(523, 'sine', 0.1);
                  }`;

code = code.replace(
  /if \(targetRow === finalTargetRow && targetCol === finalTargetCol\) \{[\s\S]*?if\(!starGained\) playSound\(523, 'sine', 0\.1\);\n                  \}/,
  newJumpLogic
);

fs.writeFileSync('src/App.tsx', code);
