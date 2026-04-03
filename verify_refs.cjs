const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

if (!appContent.includes("ref={el => { if(el) queueRefs.current[qIdx] = el }}")) {
    console.error("Failed to attach ref to wrapper div.");
} else {
    console.log("Ref attached to wrapper successfully.");
}

if (appContent.includes("ref={el => { if(bIdx === 0 && el)")) {
     console.error("Old ref still present on button.");
} else {
    console.log("Old ref removed from button successfully.");
}
