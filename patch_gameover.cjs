const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const newGameoverCheck = `      let possibleValidPath = false;
      const checkBlobs: Blob[] = [];
      queues.forEach(q => { if(q.length > 0) checkBlobs.push(q[0]); });
      waitingSlots.forEach(w => { if(w !== undefined) checkBlobs.push(w); });
      
      let openWaitingSlots = 0;
      if (gameMode === 'clear') {
          for(let i = 0; i < level.cols; i++) {
              if (!waitingSlots[i]) openWaitingSlots++;
          }
      }
      
      if (gameMode === 'clear') {
          for(const blob of checkBlobs) {
              if (findNearestTarget(blob.color)) { possibleValidPath = true; break; }
          }
          // If we have open waiting slots and items in the queue, we can still move items to waiting
          if (!possibleValidPath && openWaitingSlots > 0 && queues.some(q => q.length > 0)) {
              possibleValidPath = true; 
          }
      } else {
          for(const blob of checkBlobs) {
              for(let c=0; c < level.cols; c++) {
                  if (getAccessibleTarget(c, blob.color)) { possibleValidPath = true; break; }
              }
              if(possibleValidPath) break;
          }
      }`;

code = code.replace(
  /let possibleValidPath = false;\n      const checkBlobs: Blob\[\] = \[\];[\s\S]*?if\(possibleValidPath\) break;\n          \}\n      \}/,
  newGameoverCheck
);

fs.writeFileSync('src/App.tsx', code);
