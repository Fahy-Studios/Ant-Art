const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

// 1. Add JumpingAntDom component
const jumpingAntDomCode = `
const JumpingAntDom = ({ anim }: { anim: any }) => {
    const elRef = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
        let frameId: number;
        const step = () => {
            if (!elRef.current) return;
            const now = performance.now();
            const p = Math.min((now - anim.startTime) / anim.duration, 1);
            const progress = p * (2 - p); // ease out quad
            
            const currentX = anim.startX + (anim.endX - anim.startX) * progress - 23;
            const currentY = anim.startY + (anim.endY - anim.startY) * progress - Math.sin(progress * Math.PI) * 100 - 30;
            const currentScale = 1.0 - (progress * 0.25) + (Math.sin(progress * Math.PI) * 0.3);
            
            elRef.current.style.transform = \`translate(\${currentX}px, \${currentY}px) scale(\${currentScale})\`;
            
            if (progress < 1) frameId = requestAnimationFrame(step);
        };
        frameId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frameId);
    }, [anim]);

    return (
        <div ref={elRef} style={{ position: 'absolute', left: 0, top: 0, willChange: 'transform' }}>
            <AntSVG color={anim.blob.color} digit={anim.blob.digit} scale={1} />
        </div>
    );
};

const MAX_SIMULTANEOUS_ANTS = 5;`;

content = content.replace('const MAX_SIMULTANEOUS_ANTS = 5;', jumpingAntDomCode);

// 2. Remove the pure calculating runners
const jumpRunnerRegex = /\/\/ Jump animation pure calculating runner\s*useEffect\(\(\) => \{[\s\S]*?\}, \[jumpAnims\.some\(a => a\.progress < 1\)\]\);/g;
content = content.replace(jumpRunnerRegex, '');

const moveRunnerRegex = /\/\/ Movement animation runner\s*useEffect\(\(\) => \{[\s\S]*?\}, \[activeBlobs\.some\(a => a\.moveProgress < 1\)\]\);/g;
content = content.replace(moveRunnerRegex, '');

// 3. Add the Lightweight Engine Tick
const engineTickCode = `
  // Lightweight Game Engine Tick
  useEffect(() => {
    let frameId: number;
    const step = () => {
        const now = performance.now();
        
        // 1. Check for finished jumps
        setJumpAnims(prev => {
            const hasFinished = prev.some(a => now >= a.startTime + a.duration);
            if (hasFinished) {
                // We don't remove them here, we just force a re-render by replacing the array reference
                // so the downstream useEffect can handle the finished animations.
                // Wait, if we just update the 'progress' of finished ones to 1, downstream picks it up.
                let changed = false;
                const next = prev.map(a => {
                    if (a.progress < 1 && now >= a.startTime + a.duration) {
                        changed = true;
                        return { ...a, progress: 1 };
                    }
                    return a;
                });
                return changed ? next : prev;
            }
            return prev;
        });

        // 2. Check for finished movements & disappearances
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
        });
        
        frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, []);
`;

content = content.replace('// Separation of concerns: Handle finished animations here to prevent duplicate side effects in Strict Mode', engineTickCode + '\n  // Separation of concerns: Handle finished animations here to prevent duplicate side effects in Strict Mode');

// 4. Update the Jumping Ants Render
const jumpRenderRegex = /\{jumpAnims\.map\(anim => \(\s*<div key=\{anim\.id\} className="fixed inset-0 pointer-events-none" style=\{\{ zIndex: 9999 \}\}>\s*<motion\.div style=\{\{.*?\}\}>\s*<AntSVG color=\{anim\.blob\.color\} digit=\{anim\.blob\.digit\} scale=\{1\} \/>\s*<\/motion\.div>\s*<\/div>\s*\)\)\}/g;

const newJumpRender = `{jumpAnims.map(anim => (
        <div key={anim.id} className="fixed inset-0 pointer-events-none" style={{ zIndex: 9999 }}>
            <JumpingAntDom anim={anim} />
        </div>
      ))}`;

content = content.replace(jumpRenderRegex, newJumpRender);

// Wait, the jumping ants are rendered using motion.div, let me make sure the exact regex matches or I'll just use a generic replace
// Actually let's use string replace for the jumping render block
const blockStart = '{jumpAnims.map(anim => (';
const blockEndStr = '<AntSVG color={anim.blob.color} digit={anim.blob.digit} scale={1} />\n            </motion.div>\n        </div>\n      ))}';

const exactRenderOld = `{jumpAnims.map(anim => (
        <div key={anim.id} className="fixed inset-0 pointer-events-none" style={{ zIndex: 9999 }}>
            <motion.div style={{ position: 'absolute', left: 0, top: 0, x: anim.startX + (anim.endX - anim.startX) * anim.progress - 23, y: anim.startY + (anim.endY - anim.startY) * anim.progress - Math.sin(anim.progress * Math.PI) * 100 - 30, scale: 1.0 - (anim.progress * 0.25) + (Math.sin(anim.progress * Math.PI) * 0.3) }}>
                <AntSVG color={anim.blob.color} digit={anim.blob.digit} scale={1} />
            </motion.div>
        </div>
      ))}`;

if (content.includes(exactRenderOld)) {
    content = content.replace(exactRenderOld, newJumpRender);
} else {
    // try softer match
    content = content.replace(/\{jumpAnims\.map\(anim => \(\s*<div key=\{anim\.id\} className="fixed inset-0 pointer-events-none".*?<\/div>\s*\)\)\}/s, newJumpRender);
}

fs.writeFileSync('src/App.tsx', content);
console.log('Performance patch applied.');
