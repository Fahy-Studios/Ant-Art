const fs = require('fs');
const typesPath = 'src/types.ts';
let typesContent = fs.readFileSync(typesPath, 'utf8');

// Update ActiveBlob to include prevDir
typesContent = typesContent.replace('lastDir: string | null;', 'lastDir: string | null;\n  prevDir: string | null;');
fs.writeFileSync(typesPath, typesContent);

const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// Update the initial setActiveBlobs for landing
appContent = appContent.replace(
    /lastDir: 'up',/g, 
    "lastDir: 'up',\n                      prevDir: 'up',"
);

// Update setActiveBlobs inside movement logic (eating & pathfinding)
appContent = appContent.replace(
    /lastDir: move\.dir,/g,
    "lastDir: move.dir, prevDir: ant.lastDir,"
);
appContent = appContent.replace(
    /lastDir: next\.dir,/g,
    "lastDir: next.dir, prevDir: ant.lastDir,"
);

// Add the smooth rotation logic inside the render function
const oldRenderRotation = `        let rotation = 0;
        if (ant.lastDir === 'right') rotation = Math.PI / 2; else if (ant.lastDir === 'down') rotation = Math.PI; else if (ant.lastDir === 'left') rotation = -Math.PI / 2;`;

const newRenderRotation = `        // Smoothly interpolate rotation
        let targetRotation = 0;
        if (ant.lastDir === 'right') targetRotation = Math.PI / 2;
        else if (ant.lastDir === 'down') targetRotation = Math.PI;
        else if (ant.lastDir === 'left') targetRotation = -Math.PI / 2;
        
        let prevRotation = targetRotation;
        if (ant.prevDir) {
            if (ant.prevDir === 'right') prevRotation = Math.PI / 2;
            else if (ant.prevDir === 'down') prevRotation = Math.PI;
            else if (ant.prevDir === 'left') prevRotation = -Math.PI / 2;
            else if (ant.prevDir === 'up') prevRotation = 0;
        }

        // Handle shortest path rotation (e.g. going from left to up shouldn't spin all the way around)
        let diff = targetRotation - prevRotation;
        if (diff > Math.PI) prevRotation += Math.PI * 2;
        if (diff < -Math.PI) prevRotation -= Math.PI * 2;

        const rotation = prevRotation + (targetRotation - prevRotation) * smoothMoveProgress;`;

appContent = appContent.replace(oldRenderRotation, newRenderRotation);
fs.writeFileSync(appPath, appContent);

console.log('Added smooth rotation.');
