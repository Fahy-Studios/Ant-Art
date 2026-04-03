const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The user wants to speed up the turn animation of the ants.
// Currently, the ants use `smoothMoveProgress` to interpolate both position and rotation.
// This means the rotation takes the entire duration of the move (120ms for walking, 200ms for eating).
// If we want the turn to happen faster (e.g. snapping quicker at the start of the move), 
// we can apply an easing curve specifically to the rotation progress.

// We will use a cubic ease-out curve so it snaps to the new direction quickly and holds it.
const rotationLogicStr = `        const rotation = prevRotation + (targetRotation - prevRotation) * smoothMoveProgress;`;

const newRotationLogicStr = `        // Speed up the turn by applying an ease-out curve (completes most of the turn early)
        const turnProgress = 1 - Math.pow(1 - smoothMoveProgress, 4); // Quartic ease-out for very snappy turns
        const rotation = prevRotation + (targetRotation - prevRotation) * turnProgress;`;

appContent = appContent.replace(rotationLogicStr, newRotationLogicStr);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Ant turn speed increased.');
