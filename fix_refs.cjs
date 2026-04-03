const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Ah! I understand the problem.
// The user doesn't literally mean they are *clicking* on the second ant.
// They mean: "After the first ant is clicked and disappears, the SECOND ant (which is now the first ant) is clicked. When I click that new first ant, it jumps from the top left (0,0)."

// WHY?
// Because `queueRefs.current[qIdx]` is storing the DOM reference of the FIRST ant.
// When the first ant is clicked, it gets removed from the array.
// The second ant becomes `bIdx === 0`.
// However, the `ref` callback might not be triggering, or it's triggering before the layout animation finishes, or the old element is unmounted and `queueRefs.current[qIdx]` becomes `null`.
// Let's look at the ref callback:
// `ref={el => { if(bIdx === 0) queueRefs.current[qIdx] = el }}`
// React calls refs with `null` when an element unmounts!
// Since the old first ant UNMOUNTS, React calls its ref with `null`.
// If this happens AFTER the new first ant mounts and sets the ref, it OVERWRITES the good ref with `null`!
// If `queueRefs.current[index]` is null, `getAbsoluteElementCenter` returns `{x: 0, y: 0}`.
// Boom. Top left corner.

// To fix this, we should NOT use the `bIdx === 0` inside the ref callback attached to the mapping.
// Wait, if we attach it to `bIdx === 0`, when the element at index 0 changes (because it's a new `key`), the old one unmounts (calls `el = null`), the new one mounts (calls `el = DOMNode`).
// The order is not guaranteed.

// A better way is to put a wrapper `<div>` around the FIRST position of the queue, or just grab the container's first child.
// Or we can just fix the ref callback so it only sets null if it's the CURRENT element:
// `ref={el => { if(bIdx === 0) { if (el) queueRefs.current[qIdx] = el; } }}`
// If `el` is null (unmounting), we ONLY set it to null if another element hasn't already claimed it, or we just never set it to null (since the queue container always has a first element until it's empty).
// Even better: just set it if `el` exists.

appContent = appContent.replace(
  /ref=\{el => \{ if\(bIdx === 0\) queueRefs\.current\[qIdx\] = el \}\}/g,
  `ref={el => { if(bIdx === 0 && el) queueRefs.current[qIdx] = el }}`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed ref race condition causing top-left jumps.');
