const fs = require('fs');

const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

const oldRenderLogic = `      activeBlobs.forEach(ant => {
        const curX = ant.col * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const curY = ant.row * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const prevX = ant.prevCol * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const prevY = ant.prevRow * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const bx = prevX + (curX - prevX) * ant.moveProgress;
        const by = prevY + (curY - prevY) * ant.moveProgress;
        let rotation = 0;
        if (ant.lastDir === 'right') rotation = Math.PI / 2; else if (ant.lastDir === 'down') rotation = Math.PI; else if (ant.lastDir === 'left') rotation = -Math.PI / 2;
        
        const now = performance.now();
        const p = Math.min(Math.max((now - ant.startTime) / ant.duration, 0), 1);
        let scaleMultiplier = 1;
        if (ant.isEating) {
            // Pounce effect: swells up significantly during the windup, then snaps down
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.4;
        } else {
            // Walk effect: slight bouncy squash/stretch
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.1;
        }
        drawAntOnCanvas(ctx, bx, by, ant.color, ant.digit, rotation, scaleMultiplier);
      });`;

const newRenderLogic = `      activeBlobs.forEach(ant => {
        const now = performance.now();
        const p = Math.min(Math.max((now - ant.startTime) / ant.duration, 0), 1);
        
        // Calculate smooth continuous move progress inside the render loop
        let smoothMoveProgress = p;
        if (ant.isEating) {
            smoothMoveProgress = p * p * p; // Cubic acceleration for eating
        }
        
        const curX = ant.col * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const curY = ant.row * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const prevX = ant.prevCol * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        const prevY = ant.prevRow * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
        
        // Use smoothMoveProgress instead of the React-state bound ant.moveProgress
        const bx = prevX + (curX - prevX) * smoothMoveProgress;
        const by = prevY + (curY - prevY) * smoothMoveProgress;
        
        let rotation = 0;
        if (ant.lastDir === 'right') rotation = Math.PI / 2; else if (ant.lastDir === 'down') rotation = Math.PI; else if (ant.lastDir === 'left') rotation = -Math.PI / 2;
        
        let scaleMultiplier = 1;
        if (ant.isEating) {
            // Pounce effect: swells up significantly during the windup, then snaps down
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.4;
        } else {
            // Walk effect: slight bouncy squash/stretch
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.1;
        }
        drawAntOnCanvas(ctx, bx, by, ant.color, ant.digit, rotation, scaleMultiplier);
      });`;

appContent = appContent.replace(oldRenderLogic, newRenderLogic);
fs.writeFileSync(appPath, appContent);
console.log('Fixed walking animation stutter.');
