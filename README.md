<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Ant Art

This repository contains the source code for "Ant Art", a puzzle game where you command ants to create art by eating colored tiles.

## Gameplay

-   **Ants (Blobs):** Ants have a color and a "digit" representing the number of tiles they can eat.
-   **Queues:** Ants are delivered via three independent queues.
-   **Launching:** Launch an ant from a queue, and it will automatically find the nearest tile of the same color.
-   **Pathfinding:** Ants eat adjacent tiles of the same color, prioritizing `Up > Right > Left > Down`. If no adjacent matching tiles are found, the ant will search for the nearest cluster of matching tiles using BFS.
-   **Waiting Area:** Ants that have moves left but no more matching tiles to eat will move to a waiting area.
-   **Simultaneous Gameplay:** Up to 5 ants can be active on the board at the same time.

## Technical Stack

-   **Framework:** React 19 + TypeScript
-   **Styling:** Tailwind CSS 4
-   **Animation:** Custom `requestAnimationFrame` loops for Canvas and UI animations.

## Run Locally

This project uses `npm`.

1.  Install dependencies:
    ```bash
    npm install
    ```
2.  Run the development server:
    ```bash
    npm run dev
    ```
