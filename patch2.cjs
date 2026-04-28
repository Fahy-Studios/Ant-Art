const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

// There is another loop we need to fix. 
// The actual main bug is that dyingTiles has an animation loop!
// "Draw dying tiles" happens inside canvas render, but we might have a useEffect modifying them.

const dyingTileCode = `setDyingTiles(prev => [...prev.filter(dt => performance.now() - dt.startTime < 1000), newDt]);`;
// It looks like dyingTiles just sit there, and the canvas render loop naturally fades them out.
// Wait, the main issue is the new Lightweight Engine Tick!

const tickCodeToReplace = `// 2. Check for finished movements & disappearances
        setActiveBlobs(prev => {
            let changed = false;
            const next = prev.map(a => {
                if (a.moveProgress < 1 && now >= a.startTime + a.duration) {
                    changed = true;
                    return { ...a, moveProgress: 1 };
                }
                return a;
            });
            
            // Filter out finished disappearances
            const filtered = next.filter(a => !(a.isDisappearing && now >= a.startTime + a.duration));
            if (filtered.length !== next.length) changed = true;
            
            return changed ? filtered : prev;
        });`;

const newTickCode = `// 2. Check for finished movements & disappearances
        setActiveBlobs(prev => {
            let changed = false;
            const next = prev.map(a => {
                if (a.moveProgress < 1 && now >= a.startTime + a.duration) {
                    changed = true;
                    return { ...a, moveProgress: 1 };
                }
                return a;
            });
            
            // Filter out finished disappearances
            const filtered = next.filter(a => !(a.isDisappearing && now >= a.startTime + a.duration));
            if (filtered.length !== next.length) changed = true;
            
            return changed ? filtered : prev;
        });`;
        
// wait, the problem is in JumpAnims. If a jumpAnim finishes, it sets progress to 1, causing a render. Then the finished array effect kicks in.

content = content.replace("progress: p * (2 - p)", "progress: p * (2 - p)");

fs.writeFileSync('src/App.tsx', content);
