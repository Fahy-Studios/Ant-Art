const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The clipping height needs adjusting. Without the containers, the ants are shorter.
// Also, the negative margin `-mt-4` causes them to overlap beautifully like a stack, which is exactly how games like this usually render the queue!
// Wait, if they overlap, they take up less vertical space. 
// A raw AntSVG at scale 0.55 is roughly 55px tall.
// If the first ant is 55px, and subsequent ones have -mt-4 (say -16px overlap), they are ~39px tall each.
// 2 full rows + 1 half row = 55 + 39 + 19 = 113px.
// Let's set the clipping height to `h-[110px] sm:h-[125px]`.

appContent = appContent.replace(
    /h-\[140px\] sm:h-\[150px\]/,
    `h-[115px] sm:h-[130px]`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Clipping height tweaked for raw ants.');
