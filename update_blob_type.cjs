const fs = require('fs');
const path = require('path');

const typesPath = path.join(__dirname, 'src', 'types.ts');
let typesContent = fs.readFileSync(typesPath, 'utf-8');

typesContent = typesContent.replace(
  /export interface Blob \{/,
  `export interface Blob {\n  id?: string;`
);

fs.writeFileSync(typesPath, typesContent, 'utf-8');
console.log('Blob type updated');

const utilsPath = path.join(__dirname, 'src', 'utils.ts');
let utilsContent = fs.readFileSync(utilsPath, 'utf-8');

utilsContent = utilsContent.replace(
  /ants\.push\(\{/,
  `ants.push({ id: crypto.randomUUID(),`
);

fs.writeFileSync(utilsPath, utilsContent, 'utf-8');
console.log('utils generation updated');

// Now update App.tsx to use blob.id for keys and add layout prop
const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Ensure blobs in App.tsx initLevel have IDs if they don't already
appContent = appContent.replace(
  /const l = generateLevel\(actualLevelNum, actualLevelNum\);/,
  `const l = generateLevel(actualLevelNum, actualLevelNum);
    l.queues.forEach(q => q.forEach(b => { if (!b.id) b.id = crypto.randomUUID(); }));`
);

const oldMotionButton = /<motion\.button ref=\{el => \{ if\(bIdx === 0\) queueRefs\.current\[qIdx\] = el \}\} key=\{bIdx\} whileTap=\{bIdx === 0 && !isJumping \? \{ scale: 0\.95 \} : \{\}\} onClick=\{/g;
const newMotionButton = '<motion.button layout="position" transition={{ type: "spring", stiffness: 400, damping: 30 }} ref={el => { if(bIdx === 0) queueRefs.current[qIdx] = el }} key={blob.id || `${qIdx}-${bIdx}`} whileTap={bIdx === 0 && !isJumping ? { scale: 0.95 } : {}} onClick={';

appContent = appContent.replace(oldMotionButton, newMotionButton);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('App.tsx motion buttons updated');

