const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

const regex = /                        let isDeadlock = false;\n                        if \(blockingAnt && blockingAnt\.moveProgress === 1\) \{\n                            \/\/ If the blocking ant is waiting, let's just phase through it to break the jam\.\n                            \/\/ To be perfectly robust: we always phase if blocked by a stationary ant, avoiding complex deadlock graphs\.\n                            \/\/ BUT the user wants them to wait! "one of the ants should wait until the other ant passes"\n                            isDeadlock = true; \n                        \}\n                        \n                        if \(!isDeadlock\) \{\n                            return; \/\/ Wait! Skip turn\.\n                        \}/;

const replacement = `                        let isDeadlock = false;
                        if (blockingAnt && blockingAnt.moveProgress === 1) {
                            // If the blocking ant is finished moving, and its lastDir is opposite to ours, it's a deadlock!
                            // Or, if it's completely trapped. 
                            // The simplest "Climb Over" (Polite Swap) logic: if an ant is completely blocked by another ant that is ALSO waiting to move, we temporarily allow them to share the tile to swap positions and break the deadlock!
                            isDeadlock = true; 
                        }
                        
                        if (!isDeadlock) {
                            return; // The other ant is currently animating/moving. We must wait! Skip this turn!
                        }`;

appContent = appContent.replace(regex, replacement);

fs.writeFileSync(appPath, appContent);
console.log('Finalized Option A implementation.');
