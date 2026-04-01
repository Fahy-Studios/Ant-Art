const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// Target 1: Normal Navigation Deadlock
const target1 = `if (!isDeadlock) {
                            return; // The other ant is currently animating/moving. We must wait! Skip this turn!
                        }`;
const rep1 = `if (!isDeadlock) {
                            updates.set(id, { ...ant, startTime: performance.now(), duration: 50, moveProgress: 0 });
                            return; // The other ant is currently animating/moving. We must wait! Skip this turn!
                        }`;

// Target 2: Path exists but blocked (traffic fallback)
const target2 = `if (pathExistsIfEmpty) {
                        // We are just stuck in traffic! Wait (skip turn).
                        // Optionally: Climb over if head-on deadlock. For now, waiting is safest.
                        return;
                    }`;
const rep2 = `if (pathExistsIfEmpty) {
                        // We are just stuck in traffic! Wait (skip turn).
                        updates.set(id, { ...ant, startTime: performance.now(), duration: 50, moveProgress: 0 });
                        return;
                    }`;

// Target 3 & 4: Exiting Collision Wait
const target3 = `} else {
                            // If we are inside the grid and hit a working ant, we WAIT.
                            return; // Skip turn
                        }
                    } else {
                        return; // Skip turn
                    }`;
const rep3 = `} else {
                            // If we are inside the grid and hit a working ant, we WAIT.
                            updates.set(id, { ...ant, startTime: performance.now(), duration: 50, moveProgress: 0 });
                            return; // Skip turn
                        }
                    } else {
                        updates.set(id, { ...ant, startTime: performance.now(), duration: 50, moveProgress: 0 });
                        return; // Skip turn
                    }`;

let changesMade = 0;

if (appContent.includes(target1)) {
    appContent = appContent.replace(target1, rep1);
    changesMade++;
} else {
    console.log("Could not find Target 1");
}

if (appContent.includes(target2)) {
    appContent = appContent.replace(target2, rep2);
    changesMade++;
} else {
    console.log("Could not find Target 2");
}

if (appContent.includes(target3)) {
    appContent = appContent.replace(target3, rep3);
    changesMade++;
} else {
    console.log("Could not find Target 3 & 4");
}

if (changesMade > 0) {
    fs.writeFileSync(appPath, appContent);
    console.log(`Successfully applied ${changesMade} fix(es) for the freezing wait states.`);
} else {
    console.log("No changes were made. Please check the target strings.");
}

