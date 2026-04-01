const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

const oldRender = `        let scaleMultiplier = 1;
        if (ant.isEating) {
            // Pounce effect: swells up significantly during the windup, then snaps down
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.4;
        } else {
            // Walk effect: slight bouncy squash/stretch
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.1;
        }
        drawAntOnCanvas(ctx, bx, by, ant.color, ant.digit, rotation, scaleMultiplier);`;

const newRender = `        let scaleMultiplier = 1;
        let finalRotation = rotation;
        
        if (ant.isDisappearing) {
            // Disappearing effect: jump (expand), rotate around itself multiple times, then shrink to 0
            // p goes from 0 to 1 over 1000ms
            
            // Spin: rotate 3 full times (Math.PI * 6)
            finalRotation = rotation + (p * Math.PI * 6);
            
            // Scale: jump up to 1.5x at p=0.3, then shrink down to 0 at p=1
            if (p < 0.3) {
                // Expanding phase (0 to 0.3)
                const expandP = p / 0.3;
                // Ease out sine for pop effect
                scaleMultiplier = 1 + Math.sin(expandP * (Math.PI / 2)) * 0.5; 
            } else {
                // Shrinking phase (0.3 to 1)
                const shrinkP = (p - 0.3) / 0.7;
                // Ease in sine
                scaleMultiplier = 1.5 * (1 - Math.pow(shrinkP, 2));
            }
        } else if (ant.isEating) {
            // Pounce effect
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.4;
        } else {
            // Walk effect
            scaleMultiplier = 1 + Math.sin(p * Math.PI) * 0.1;
        }
        
        // Prevent drawing if scale is too small or negative
        if (scaleMultiplier > 0.01) {
            drawAntOnCanvas(ctx, bx, by, ant.color, ant.digit, finalRotation, scaleMultiplier);
        }`;

appContent = appContent.replace(oldRender, newRender);
fs.writeFileSync(appPath, appContent);
