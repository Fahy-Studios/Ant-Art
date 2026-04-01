const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

const regex = /const isWalkable = isOuterRing \|\| \(n\.r >= 0 && n\.r < maxR && n\.c >= 0 && n\.c < maxC && grid\[n\.r\]\[n\.c\]\.state === 'path'\);/;

if (regex.test(appContent)) {
    console.log("BFS logic verified and correctly present!");
} else {
    console.log("Uh oh, the BFS logic is missing.");
}
