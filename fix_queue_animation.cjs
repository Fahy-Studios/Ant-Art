const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The issue: Ants in the queue "teleport" when the front ant jumps to the board/waiting list.
// This happens because React just re-renders the list and array shifting immediately snaps them to their new index position.
// We are already using `motion.button` for the ants! `framer-motion` has a magical prop called `layout` that automatically handles smooth positional transitions when an element's position in the DOM changes.

// Let's add `layout="position"` to the `motion.button` inside the queue mapping.

const oldMotionButton = /<motion\.button ref=\{el => \{ if\(bIdx === 0\) queueRefs\.current\[qIdx\] = el \}\} key=\{bIdx\} whileTap=\{bIdx === 0 && !isJumping \? \{ scale: 0\.95 \} : \{\}\} onClick=\{/g;
const newMotionButton = '<motion.button layout="position" transition={{ type: "spring", stiffness: 300, damping: 25 }} ref={el => { if(bIdx === 0) queueRefs.current[qIdx] = el }} key={`${qIdx}-${blob.color}-${blob.digit}-${bIdx}`} whileTap={bIdx === 0 && !isJumping ? { scale: 0.95 } : {}} onClick={';

// Note: To use `layout` correctly, `framer-motion` needs stable keys. Currently the key is `bIdx` (the index in the array).
// If we just use the index, React thinks the DOM element stayed the same and its props changed (blob.color).
// For `layout` to work, the element itself needs to "move".
// However, actually `layout` works perfectly with index keys IF the styling depends on index (like `bIdx === 0`).
// Wait, if the 1st ant leaves, the 2nd ant becomes index 0. If the key is just the index, React reuses the DOM element at index 0 and changes its properties. So Framer Motion doesn't see it "move", it just sees its properties change.
// We NEED a stable unique ID for each ant in the queue to track them across array shifts!

// Wait, the `Blob` type doesn't have an ID.
// `export type Blob = { color: string, digit: number }`
// We need to add an `id` to the blobs when they are generated or just use a stable identifier in `queues` state.

// Let's modify the queue rendering to use a stable key if possible.
// Since we can't easily change the `Blob` type without breaking level generation, we can generate a temporary unique ID map for the queues, OR we can just use `crypto.randomUUID()` when generating the level!
// Let's check `src/types.ts`.
