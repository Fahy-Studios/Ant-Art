const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf8');

// Add jumpRefs
content = content.replace(
  `  const waitingRefs = useRef<(HTMLButtonElement | null)[]>([]);`,
  `  const waitingRefs = useRef<(HTMLButtonElement | null)[]>([]);\n  const jumpRefs = useRef<Map<string, HTMLDivElement>>(new Map());`
);

// Replace jumpAnims DOM rendering
content = content.replace(
  /\{jumpAnims\.map\(anim => \([\s\S]*?<motion\.div[\s\S]*?<\/motion\.div>\n\s*<\/div>\n\s*\)\)}/,
  `{jumpAnims.map(anim => {\n        const p = anim.progress;\n        const initialX = anim.startX + (anim.endX - anim.startX) * p - 23;\n        const initialY = anim.startY + (anim.endY - anim.startY) * p - Math.sin(p * Math.PI) * 100 - 30;\n        const initialScale = 1.0 - (p * 0.55) + (Math.sin(p * Math.PI) * 0.3);\n        return (\n        <div key={anim.id} className="fixed inset-0 pointer-events-none" style={{ zIndex: 9999 }}>\n            <div ref={el => { if(el) jumpRefs.current.set(anim.id, el) }} style={{ position: 'absolute', left: 0, top: 0, transform: \`translate3d(\${initialX}px, \${initialY}px, 0) scale(\${initialScale})\` }}>\n                <AntSVG color={anim.blob.color} digit={anim.blob.digit} scale={1} />\n            </div>\n        </div>\n      )})}`
);

// Replace jumpAnims runner
content = content.replace(
  /\/\/ Jump animation pure calculating runner[\s\S]*?\}, \[jumpAnims\.some\(a => a\.progress < 1\)]\);/,
  `// Jump animation DOM runner
  useEffect(() => {
    if (jumpAnims.length === 0) return;
    let frameId: number;
    const step = () => {
        const now = performance.now();
        let hasFinished = false;

        jumpAnims.forEach(anim => {
            if (anim.progress >= 1) return;
            const elapsed = now - anim.startTime;
            let rawP = Math.min(elapsed / anim.duration, 1);
            let p = rawP * (2 - rawP); // ease out

            const el = jumpRefs.current.get(anim.id);
            if (el) {
                const x = anim.startX + (anim.endX - anim.startX) * p - 23;
                const y = anim.startY + (anim.endY - anim.startY) * p - Math.sin(p * Math.PI) * 100 - 30;
                const scale = 1.0 - (p * 0.55) + (Math.sin(p * Math.PI) * 0.3);
                el.style.transform = \`translate3d(\${x}px, \${y}px, 0) scale(\${scale})\`;
            }

            if (rawP >= 1) {
                hasFinished = true;
            }
        });

        if (hasFinished) {
            setJumpAnims(prev => prev.map(anim => {
                if (anim.progress >= 1) return anim;
                const elapsed = now - anim.startTime;
                if (elapsed >= anim.duration) {
                    return { ...anim, progress: 1 };
                }
                return anim;
            }));
        } else {
            frameId = requestAnimationFrame(step);
        }
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [jumpAnims]);`
);

// Replace activeBlobs runner
content = content.replace(
  /\/\/ Movement animation runner[\s\S]*?\}, \[activeBlobs\.some\(a => a\.moveProgress < 1\)]\);/,
  `// Movement animation runner
  useEffect(() => {
    if (activeBlobs.length === 0) return;
    let frameId: number;
    const step = () => {
        const now = performance.now();
        let changed = false;
        
        activeBlobs.forEach(ant => {
            if (ant.moveProgress >= 1 && !(ant.isDisappearing && now - ant.startTime >= ant.duration)) return;
            
            const elapsed = now - ant.startTime;
            if (elapsed >= ant.duration) {
                changed = true;
            }
        });

        if (changed) {
            setActiveBlobs(prev => {
                const next = prev.map(ant => {
                    if (ant.moveProgress >= 1 && !ant.isDisappearing) return ant;
                    const elapsed = now - ant.startTime;
                    if (elapsed >= ant.duration) {
                        return { ...ant, moveProgress: 1 };
                    }
                    return ant;
                });
                return next.filter(ant => !(ant.isDisappearing && now - ant.startTime >= ant.duration));
            });
        }
        
        const isAnimating = activeBlobs.some(a => {
            const elapsed = now - a.startTime;
            return (a.moveProgress < 1 && elapsed < a.duration) || (a.isDisappearing && elapsed < a.duration);
        });
        
        if (isAnimating && !changed) {
            frameId = requestAnimationFrame(step);
        }
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [activeBlobs]);`
);

fs.writeFileSync('src/App.tsx', content);
