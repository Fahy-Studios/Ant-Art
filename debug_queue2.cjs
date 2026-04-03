const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The issue is still happening. This means the bounding rect logic is failing.
// Let's trace it.
// handleQueueClick(qIdx) is called.
// startJumpAnim is called with 'queue', sourceIdx.
// `getAbsoluteElementCenter('queue', sourceIdx)` uses `queueRefs.current[index]`.
// If `queueRefs.current[index]` is STILL null or `{x:0,y:0}`, something is wrong with how refs are assigned.

// Ah! `bIdx === 0` means we only attach the ref to the FIRST element in the queue array.
// When we click the queue, we remove the first element from the array:
// `setQueues(prev => { const next = [...prev]; next[queueIdx] = next[queueIdx].slice(1); return next; });`
// So the element at `bIdx === 0` changes.
// React renders. The new element at `bIdx === 0` gets the ref.
// BUT `queueRefs` might be completely empty or invalid because of Framer Motion `layout` animations!
// Framer Motion `layout` keeps unmounted components around to animate them out sometimes (if inside AnimatePresence, though we aren't using that here).

// Let's check how we assign refs:
// `<motion.button layout="position" ... ref={el => { if(bIdx === 0 && el) queueRefs.current[qIdx] = el }}`

// Wait! If the element is moving, its `getBoundingClientRect` might return its OLD position or an intermediate position, OR the container itself.
// But the issue is it's coming from `top left (0,0)`. `getBoundingClientRect()` returning 0,0 only happens if the element is `display: none` or not in the DOM.

// Let's add a console.log in `startJumpAnim` to see what `getAbsoluteElementCenter` returns, but we can't easily see browser logs.
// Instead, let's fix the ref assignment by assigning the ref to the **CONTAINER** of the queue, rather than the first ant.
// The container of the queue is always there.
// If we assign the ref to the wrapper `div` of the queue, we can just calculate the center of the top of that `div`.
// The wrapper div is: `<div key={qIdx} className="flex flex-col gap-0 items-center">`
// If we attach `ref={el => queueRefs.current[qIdx] = el}` to THAT div, we know exactly where the queue is.
// Since the ants overlap, the first ant is exactly at the top of that div!
// The center of the first ant would be:
// `x = rect.left + rect.width / 2`
// `y = rect.top + (height of an ant) / 2`
// This completely bypasses the complexity of React unmounting/mounting keys and Framer Motion layout animations breaking refs!

// Let's implement this robust solution.

// 1. Move `queueRefs.current[qIdx] = el` to the parent div.
// 2. Remove the ref from the `motion.button`.
appContent = appContent.replace(
  /<div key=\{qIdx\} className="flex flex-col gap-0 items-center">/,
  `<div key={qIdx} className="flex flex-col gap-0 items-center" ref={el => { if(el) queueRefs.current[qIdx] = el }}>`
);

appContent = appContent.replace(
  /ref=\{el => \{ if\(bIdx === 0 && el\) queueRefs\.current\[qIdx\] = el \}\}/g,
  ``
);

// 3. Update `getAbsoluteElementCenter`
// Now, if `source === 'queue'`, `el` is the wrapper div.
// An ant has a visual height of ~90px (at scale 0.75). The center is ~45px down from the top.
// Or we can just say `rect.top + 45`.
// Let's update `getAbsoluteElementCenter`:
const oldGetAbsolute = `  const getAbsoluteElementCenter = (source: 'queue' | 'waiting', index: number) => {
      let el: HTMLElement | null = null;
      if (source === 'queue') el = queueRefs.current[index];
      else el = waitingRefs.current[index];
      if (!el) return {x: 0, y: 0};
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };`;

const newGetAbsolute = `  const getAbsoluteElementCenter = (source: 'queue' | 'waiting', index: number) => {
      let el: HTMLElement | null = null;
      if (source === 'queue') el = queueRefs.current[index];
      else el = waitingRefs.current[index];
      if (!el) return {x: 0, y: 0};
      const rect = el.getBoundingClientRect();
      if (source === 'queue') {
          // The el is the queue container. The first ant sits right at the top.
          // Visual height of scale(0.75) ant is ~45px. Center is ~22px from top.
          // Let's use 30px just to be safe.
          return { x: rect.left + rect.width / 2, y: rect.top + 30 };
      }
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };`;

appContent = appContent.replace(oldGetAbsolute, newGetAbsolute);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Moved refs to stable queue containers.');
