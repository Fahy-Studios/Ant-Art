const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Find the waiting list block and change the ant scale to 0.75.
const waitingListRegex = /\{blob && !isJumping \? <AntSVG color=\{blob\.color\} digit=\{blob\.digit\} scale=\{0\.55\} \/> : <div className="w-full h-full rounded-xl m-1 flex items-center justify-center bg-transparent"><\/div>\}/;

appContent = appContent.replace(
    waitingListRegex,
    `{blob && !isJumping ? <AntSVG color={blob.color} digit={blob.digit} scale={0.75} /> : <div className="w-full h-full rounded-xl m-1 flex items-center justify-center bg-transparent"></div>}`
);

// 2. We also need to slightly increase the size of the waiting slots to fit the larger ants.
// Currently they are `w-10 h-10 sm:w-[50px] sm:h-[50px]`.
// An ant at scale 0.75 has a visual width of ~35px and height of ~45px.
// A 40px (w-10) box will clip the height of the ant!
// We'll update the slots to `w-[52px] h-[54px] sm:w-[60px] sm:h-[60px]` to perfectly contain the new larger ants.

appContent = appContent.replace(
    /className=\{`w-10 h-10 sm:w-\[50px\] sm:h-\[50px\] rounded-\[12px\] sm:rounded-\[16px\] bg-slate-100 shadow-inner flex items-center justify-center overflow-hidden transition-all \$\{blob \? 'cursor-pointer hover:brightness-105 ring-2 ring-blue-300' : 'cursor-default'\}`\}/g,
    `className={\`w-[52px] h-[54px] sm:w-[60px] sm:h-[60px] rounded-[12px] sm:rounded-[16px] bg-slate-100 shadow-inner flex items-center justify-center overflow-hidden transition-all \${blob ? 'cursor-pointer hover:brightness-105 ring-2 ring-blue-300' : 'cursor-default'}\`}`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Waiting list ant size and container size adjusted.');
