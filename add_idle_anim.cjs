const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'components', 'AntSVG.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Update AntSVG.tsx to accept an `isIdle` prop and apply a CSS keyframe animation
appContent = appContent.replace(
  /interface AntSVGProps \{/,
  `interface AntSVGProps {\n  isIdle?: boolean;`
);

appContent = appContent.replace(
  /export const AntSVG = \(\{ color, digit, className = "", scale = 1, rotation = 0 \}: AntSVGProps\) => \{/,
  `export const AntSVG = ({ color, digit, className = "", scale = 1, rotation = 0, isIdle = false }: AntSVGProps) => {`
);

const svgStart = `<svg width="46" height="60" viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" style={{filter: 'drop-shadow(0px 3px 2px rgba(0,0,0,0.2))'}}>`;
const newSvgStart = `<svg width="46" height="60" viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" style={{filter: 'drop-shadow(0px 3px 2px rgba(0,0,0,0.2))', animation: isIdle ? \`idle \${2 + Math.random()}s ease-in-out infinite alternate\` : 'none'}}>`;

appContent = appContent.replace(svgStart, newSvgStart);

// We need to add the `@keyframes idle` to index.css
const cssPath = path.join(__dirname, 'src', 'index.css');
let cssContent = fs.readFileSync(cssPath, 'utf-8');
if (!cssContent.includes('@keyframes idle')) {
    cssContent += `
@keyframes idle {
  0% { transform: scale(1) translateY(0); }
  50% { transform: scale(1.03) translateY(-1px); }
  100% { transform: scale(1) translateY(0); }
}
`;
    fs.writeFileSync(cssPath, cssContent, 'utf-8');
}

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Idle animation added to AntSVG component.');

// Now update App.tsx to pass isIdle={true} to the ants in the queues and waiting slots.
const mainAppPath = path.join(__dirname, 'src', 'App.tsx');
let mainAppContent = fs.readFileSync(mainAppPath, 'utf-8');

// In waiting slots
mainAppContent = mainAppContent.replace(
  /<AntSVG color=\{blob\.color\} digit=\{blob\.digit\} scale=\{0\.75\} \/>/g,
  `<AntSVG color={blob.color} digit={blob.digit} scale={0.75} isIdle={true} />`
);

// We also have to fix the jump animation. The jumping ant shouldn't be idle. The jump animation uses `<AntSVG color={anim.blob.color} digit={anim.blob.digit} scale={1} />`. This is already not passing `isIdle`, so it's `false` by default. Perfect!

fs.writeFileSync(mainAppPath, mainAppContent, 'utf-8');
console.log('isIdle prop added to waiting and queue ants.');
