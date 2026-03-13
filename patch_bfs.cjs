const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const newFindNearestTarget = `  const findNearestTarget = (color: string) => {
      if(!level) return null;
      let targets: {r: number, c: number, dist: number, entryCol: number}[] = [];
      
      for (let entryCol = 0; entryCol < level.cols; entryCol++) {
          const startR = level.rows - 1;
          
          if (grid[startR][entryCol].state === 'colored' && grid[startR][entryCol].color === color) {
              targets.push({ r: startR, c: entryCol, dist: 0, entryCol: entryCol });
              continue;
          }
          
          if (grid[startR][entryCol].state === 'path') {
              const queue = [{ r: startR, c: entryCol }];
              const visited = new Set([\`\${startR},\${entryCol}\`]);
              
              while(queue.length > 0) {
                  const { r, c } = queue.shift();
                  
                  const neighbors = [
                      { nr: r - 1, nc: c },
                      { nr: r, nc: c + 1 },
                      { nr: r, nc: c - 1 },
                      { nr: r + 1, nc: c }
                  ];
                  
                  for (const { nr, nc } of neighbors) {
                      if (nr >= 0 && nr < level.rows && nc >= 0 && nc < level.cols) {
                          const key = \`\${nr},\${nc}\`;
                          if (!visited.has(key)) {
                              visited.add(key);
                              if (grid[nr][nc].state === 'colored' && grid[nr][nc].color === color) {
                                  targets.push({ r: nr, c: nc, dist: level.rows - 1 - nr, entryCol: entryCol });
                              } else if (grid[nr][nc].state === 'path') {
                                  queue.push({ r: nr, c: nc });
                              }
                          }
                      }
                  }
              }
          }
      }
      
      if (targets.length === 0) return null;
      targets.sort((a,b) => a.dist - b.dist);
      return targets[0];
  };

  const handleAutoLaunch = (blob: Blob, target: {r: number, c: number, entryCol: number}, source: 'queue' | 'waiting', sourceIdx: number) => {
      const startPos = getAbsoluteElementCenter(source, sourceIdx);
      const endPos = getAbsoluteCellCenter(level!.rows - 1, target.entryCol);

      setJumpAnim({
          startX: startPos.x, startY: startPos.y,
          endX: endPos.x, endY: endPos.y,
          progress: 0,
          blob: blob,
          targetCol: target.entryCol,
          targetRow: level!.rows - 1,
          isBounce: false,
          finalTargetCol: target.entryCol,
          finalTargetRow: level!.rows - 1
      });
      setStatus('jumping');

      if (source === 'queue') {
          const newQueues = [...queues];
          newQueues[sourceIdx] = newQueues[sourceIdx].slice(1);
          setQueues(newQueues);
      } else {
          const newWaitingSlots = [...waitingSlots];
          newWaitingSlots[sourceIdx] = undefined as any;
          setWaitingSlots(newWaitingSlots);
      }

      playSound(440, 'square', 0.1);
  };`;

code = code.replace(
  /const findNearestTarget = \(color: string\) => \{[\s\S]*?playSound\(440, 'square', 0\.1\);\n  \};/,
  newFindNearestTarget
);

fs.writeFileSync('src/App.tsx', code);
