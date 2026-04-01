const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

const targetStr = `setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, startTime: performance.now(), duration: 120, moveProgress: 1, prevRow: a.row, prevCol: a.col } : a));`;
const replaceStr = `setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isExiting: true, startTime: performance.now(), duration: 50, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));`;

if (appContent.includes(targetStr)) {
    appContent = appContent.replace(targetStr, replaceStr);
    fs.writeFileSync(appPath, appContent);
    console.log("Successfully fixed the exiting transition freeze!");
} else {
    console.log("Could not find the target string. Let me search for it with a regex.");
    const regex = /setActiveBlobs\(prevAbs => prevAbs\.map\(a => a\.id === id \? \{ \.\.\.a, isExiting: true, startTime: performance\.now\(\), duration: 120, moveProgress: 1, prevRow: a\.row, prevCol: a\.col \} : a\)\);/;
    if (regex.test(appContent)) {
        appContent = appContent.replace(regex, replaceStr);
        fs.writeFileSync(appPath, appContent);
        console.log("Successfully fixed using regex!");
    } else {
        console.log("Still could not find it. Here is the current finishBlobMove logic:");
    }
}
