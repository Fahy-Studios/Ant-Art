const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const target = `      if (digit <= 0) {
        // Count removed because digit hit 0
        setActiveCounter(c => Math.max(0, c - 1));
        // Start disappearing animation
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 500, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      } else {
        // Delay slot reservation until the ant reaches the jump point at the bottom left
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, targetWaitingSlot: undefined, startTime: performance.now(), duration: 50, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      }`;

const replacement = `      let hasMoreOfMyColor = false;
      for(let r=0; r<grid.length; r++) { 
          for(let c=0; c<grid[r].length; c++) { 
              if (grid[r][c].state === 'colored' && grid[r][c].color === color) { 
                  hasMoreOfMyColor = true; 
                  break; 
              } 
          } 
          if (hasMoreOfMyColor) break;
      }

      if (digit <= 0 || !hasMoreOfMyColor) {
        // Count removed because digit hit 0 or no more cubes of this color
        setActiveCounter(c => Math.max(0, c - 1));
        // Start disappearing animation
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 500, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      } else {
        // Delay slot reservation until the ant reaches the jump point at the bottom left
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, targetWaitingSlot: undefined, startTime: performance.now(), duration: 50, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      }`;

if(code.includes(target)) {
    code = code.replace(target, replacement);
    fs.writeFileSync('src/App.tsx', code);
    console.log('Successfully patched App.tsx');
} else {
    console.log('Target block not found!');
}
