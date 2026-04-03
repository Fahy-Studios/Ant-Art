const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'components', 'AntSVG.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The `animation` inline style needs a random duration so they don't all breathe at the exact same time.
// But `Math.random()` during render will cause React hydration mismatch or jittering on re-render.
// Let's use a stable pseudo-random value based on the digit or color, or just rely on CSS nth-child if we were rendering a list.
// Or we can use `React.useMemo` to generate a stable random duration per mount.

const svgRenderRegex = /<svg width="46" height="60" viewBox="0 0 100 120" xmlns="http:\/\/www\.w3\.org\/2000\/svg" style=\{\{filter: 'drop-shadow\(0px 3px 2px rgba\(0,0,0,0\.2\)\)', animation: isIdle \? `idle \$\{2 \+ Math\.random\(\)\}s ease-in-out infinite alternate` : 'none'\}\}>/;

// Replace the inline animation with a stable memoized duration.
const importRegex = /import React from 'react';/;
appContent = appContent.replace(importRegex, "import React, { useMemo } from 'react';");

const componentStart = /export const AntSVG = \(\{ color, digit, className = "", scale = 1, rotation = 0, isIdle = false \}: AntSVGProps\) => \{/;
const memoInjection = `export const AntSVG = ({ color, digit, className = "", scale = 1, rotation = 0, isIdle = false }: AntSVGProps) => {
    const idleDuration = useMemo(() => 1.5 + Math.random() * 1.5, []);`;

appContent = appContent.replace(componentStart, memoInjection);

const newSvgRender = `<svg width="46" height="60" viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" style={{filter: 'drop-shadow(0px 3px 2px rgba(0,0,0,0.2))', animation: isIdle ? \`idle \${idleDuration}s ease-in-out infinite alternate\` : 'none'}}>`;

appContent = appContent.replace(svgRenderRegex, newSvgRender);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Idle animation stabilized with useMemo.');
