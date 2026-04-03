const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Currently, ants in the queue are rendered like this:
/*
<motion.button 
  ref={el => { if(bIdx === 0) queueRefs.current[qIdx] = el }} 
  key={bIdx} 
  ...
  className={`w-12 h-14 sm:w-14 sm:h-16 rounded-xl sm:rounded-[1.25rem] flex items-center justify-center transition-all overflow-hidden ${bIdx === 0 ? 'shadow-sm cursor-pointer hover:brightness-105' : 'opacity-60 scale-90 pointer-events-none border-0'} ...`} 
  style={{ backgroundColor: bIdx === 0 ? 'white' : '#f8fafc', borderColor: bIdx === 0 ? '#e2e880' : 'transparent', borderWidth: bIdx === 0 ? '2px' : '0px', borderBottomWidth: bIdx === 0 ? '3px' : '0px' }}
>
  {!isJumping && <AntSVG color={blob.color} digit={blob.digit} scale={0.55} />}
</motion.button>
*/

// We want to completely strip the background, border, shadow, and sizing container from the ants in the queue.
// We just want the raw AntSVG to be visible, scaling slightly down for the background ones.

// The replacement should keep the motion.button for the interaction, but remove the styles that look like a physical tile.
// Wait! Only the FIRST ant is clickable, the rest are disabled. We should keep the interaction on the first one.
// Let's modify the `className` and `style` props of the `motion.button`.

// Locate the block:
const regex = /className=\{`w-12 h-14 sm:w-14 sm:h-16 rounded-xl sm:rounded-\[1\.25rem\] flex items-center justify-center transition-all overflow-hidden \$\{bIdx === 0 \? 'shadow-sm cursor-pointer hover:brightness-105' : 'opacity-60 scale-90 pointer-events-none border-0'\} \$\{bIdx === 0 && activeBlobs\.filter\(a => !a\.isExiting\)\.length \+ jumpAnims\.length >= MAX_SIMULTANEOUS_ANTS \? 'opacity-40 grayscale cursor-not-allowed' : ''\}`\} style=\{\{ backgroundColor: bIdx === 0 \? 'white' : '#f8fafc', borderColor: bIdx === 0 \? '#e2e880' : 'transparent', borderWidth: bIdx === 0 \? '2px' : '0px', borderBottomWidth: bIdx === 0 \? '3px' : '0px' \}\}/;

const newStyles = `className={\`flex items-center justify-center transition-all \${bIdx === 0 ? 'cursor-pointer hover:brightness-110 drop-shadow-md z-10' : 'opacity-50 scale-90 pointer-events-none -mt-4 z-0'} \${bIdx === 0 && activeBlobs.filter(a => !a.isExiting).length + jumpAnims.length >= MAX_SIMULTANEOUS_ANTS ? 'opacity-40 grayscale cursor-not-allowed' : ''}\`} style={{ padding: '4px' }}`;

appContent = appContent.replace(regex, newStyles);

// We should also remove the empty container style used when a queue is completely empty.
// Currently: `{queue.length === 0 && <div className="w-12 h-14 sm:w-14 sm:h-16 rounded-xl sm:rounded-[1.25rem] border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center"></div>}`
// We will replace it with an invisible spacer to keep the layout from collapsing horizontally.
appContent = appContent.replace(
    /\{queue\.length === 0 && <div className="w-12 h-14 sm:w-14 sm:h-16 rounded-xl sm:rounded-\[1\.25rem\] border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center"><\/div>\}/,
    `{queue.length === 0 && <div className="w-12 sm:w-14 h-[40px] flex items-center justify-center"></div>}`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Removed tile containers from queue ants.');
