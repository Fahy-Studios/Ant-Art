const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Remove the "bouncing" scale effect for regular walking
appContent = appContent.replace(
  /\/\/ Walk effect\s*scaleMultiplier = 1 \+ Math\.sin\(p \* Math\.PI\) \* 0\.1;/g,
  `// Walk effect (smooth glide)\n            scaleMultiplier = 1;`
);

// 2. Reduce the logic loop tick delay from 20ms to 5ms
appContent = appContent.replace(
  /\}, 20\); \/\/ Reduced this delay slightly so smooth animations look more continuous/g,
  `}, 5); // Tighter tick delay for ultra-smooth continuous pathing`
);

// 3. Implement "Delta Accumulation"
// Find the start of the logic loop: `sortedThinkingAnts.forEach(ant => {`
const loopStartRegex = /sortedThinkingAnts\.forEach\(ant => \{/g;
appContent = appContent.replace(loopStartRegex, `sortedThinkingAnts.forEach(ant => {
            const now = performance.now();
            // Calculate how many milliseconds past the end of the previous move we are
            const overshot = now - (ant.startTime + ant.duration);
            // Cap the carry-over time to 40ms to prevent huge jumps on lag spikes
            const carryOver = Math.max(0, Math.min(overshot, 40)); 
            const newStartTime = now - carryOver;
`);

// 4. Replace performance.now() with newStartTime for active blobs updates
// To be extremely safe, we only replace it within the updates.set block by targeting specific string patterns
appContent = appContent.replace(
    /startTime: performance\.now\(\), duration: 120/g, 
    'startTime: newStartTime, duration: 120'
);
appContent = appContent.replace(
    /startTime: performance\.now\(\), duration: 250/g, 
    'startTime: newStartTime, duration: 250'
);
appContent = appContent.replace(
    /startTime: performance\.now\(\), duration: 200/g, 
    'startTime: newStartTime, duration: 200'
);
appContent = appContent.replace(
    /startTime: performance\.now\(\), duration: 50/g, 
    'startTime: newStartTime, duration: 50'
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Jitter fixes executed successfully.');
