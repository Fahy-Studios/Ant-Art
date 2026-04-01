# Ant Drop - Game Design & Technical Specification

## 1. Overview
**Ant Drop** is a procedural puzzle game where players launch colored "ants" into a grid to "eat" matching colored tiles. The primary objective is to clear the entire grid using a limited supply of ants drawn from queues.

## 2. Core Mechanics

### 2.1 The Grid
- **Structure:** A 5-column grid with a variable number of rows (typically 6-12 based on difficulty).
- **Tiles:** Each cell starts as a `colored` tile. When an ant eats a tile, it becomes a `path` tile (empty).
- **Goal:** Every single colored tile must be eaten to win the level.

### 2.2 Ants (Blobs)
- **Properties:** 
    - `color`: Matches the tile colors.
    - `digit`: Represents the number of matching tiles the ant can eat (moves).
- **Queues:** Ants are delivered via three independent queues. Only the front ant of each queue is accessible.
- **Waiting Area:** Up to 5 slots where ants can be temporarily stored or returned if they finish a move but still have "digits" remaining.

### 2.3 Movement & Logic
- **Launching:** When a player taps an ant, it automatically finds the "nearest target" (matching colored tile) and launches towards the corresponding column. Target priority is **bottom-to-top**, then **left-to-right**.
- **Pathfinding (Eating):**
    - Ants move from tile to tile, eating matching colors.
    - **Priority:** Up > Right > Left > Down.
- **Pathfinding (Navigation):**
    - If no adjacent matching tiles are found, the ant performs a **BFS (Breadth-First Search)** through existing `path` tiles to find the nearest reachable matching cluster (again prioritizing bottom-leftmost).
- **Stalling:** If an ant has no matching tiles left on the board or no reachable clusters, it jumps to the leftmost available **Waiting Slot** if it still has moves remaining.

## 3. Level Generation: "Global Tally & Depth Mapping"

To guarantee that levels are 100% solvable while maintaining a crafted puzzle feel, the game uses a manual grid + algorithmic ant generation approach based on global tile tallies.

### 3.1 Phase 1: Global Tally
The algorithm takes a manually designed grid (from `src/levels.ts`) and scans the entire board.
1. It counts the **exact total number** of tiles for each color.
2. It records the **maximum depth** (lowest row index on the board) where each color appears.

### 3.2 Phase 2: Exact Ant Generation
For each color, the algorithm divides the total count into valid Ant digits (chunks of 4 to 6). 
*Mathematical Guarantee:* Because the generated digits perfectly sum up to the total count of tiles on the board, it is mathematically impossible for a color to be missed or for the board to have leftover tiles (assuming perfect play).

### 3.3 Phase 3: Depth Sorting
The generated list of ants is sorted by their recorded "maximum depth" in descending order.
*Result:* Ants required to clear the bottom-most layers of the puzzle are automatically placed at the front of the sequence, ensuring the player is unblocked.

### 3.4 Phase 4: Mutate (Difficulty Scaling)
The Perfect Sequence is then mutated based on the level's difficulty:
- **Easy:** Adds a generous buffer (+2) to each ant's digit so players don't need perfect pathfinding. The queue order remains strict.
- **Medium:** Adds a small buffer (+1). Introduces "Local Shuffling" to the queue, forcing players to occasionally use waiting slots to access the right ant.
- **Hard:** Exact digits (0 buffer). Increased shuffling distance in the queue, forcing heavy reliance on waiting slots.

## 4. Simultaneous Gameplay
- **Concurrency:** Up to **5 ants** can be active on the board simultaneously (jumping or moving).
- **Non-Blocking UI:** Players can launch a second, third, etc. ant while the first is still in mid-air or mid-move.
- **State Independence:** Each ant tracks its own `startTime` and `id`, allowing parallel animation and logic processing without interference.

## 5. Visuals & Animations
- **Art Style:** Soft pastel aesthetic with rounded corners and jelly-like tiles.
- **Ant Rendering:** Custom SVG ants drawn on a `<canvas>`.
- **Interpolation:**
    - **Jump Anim:** Quadratic easing for arcs from UI elements to the grid or waiting slots.
    - **Move Anim:** Cubic acceleration (`p^3`) for an "attacking" feel when moving between tiles.

## 6. Technical Stack
- **Framework:** React 19 + TypeScript.
- **Styling:** Tailwind CSS 4.
- **Animation:** Custom `requestAnimationFrame` loops for Canvas and UI jumping.

## 7. Project Structure
- `src/App.tsx`: Main game loop, state management, and Canvas rendering.
- `src/generator.ts`: Procedural queue generation from manual grids.
- `src/levels.ts`: Manual grid layout definitions.
- `src/types.ts`: Shared interfaces for Tiles, Blobs, and Animation states.
- `src/utils.ts`: Helper functions (Canvas drawing, color manipulation, procedural audio).
- `src/components/`: Modular UI components.
