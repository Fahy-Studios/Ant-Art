
export interface LevelConfig {
  gridWidth: number;
  gridHeight: number;
  numColors: number;
  difficulty: number;
}

/**
 * Generates a level configuration based on the level number.
 * Each level increases difficulty by increasing number of colors, grid size, and complexity.
 * @param level - The level number (starting from 1).
 * @returns LevelConfig object.
 */
export function getLevelConfig(level: number): LevelConfig {
  // Base configuration
  let gridWidth = 5;
  let gridHeight = 5;
  let numColors = 2;
  let difficulty = 1;

  // Progression logic:
  
  // Grid Width: Slowly increases from 5 to 8
  // 1-10: 5, 11-30: 6, 31-60: 7, 61+: 8
  if (level > 60) {
    gridWidth = 8;
  } else if (level > 30) {
    gridWidth = 7;
  } else if (level > 10) {
    gridWidth = 6;
  }

  // Grid Height: Increases from 5 to 12
  // Every 5 levels, increase height by 1, up to 12.
  gridHeight = Math.min(12, 5 + Math.floor((level - 1) / 5));

  // Number of Colors: Increases from 2 to 5
  // Level 1-5: 2 colors, 6-15: 3 colors, 16-30: 4 colors, 31+: 5 colors
  if (level > 30) {
    numColors = 5;
  } else if (level > 15) {
    numColors = 4;
  } else if (level > 5) {
    numColors = 3;
  }

  // Difficulty: Scales with level, used for internal logic like target fill density or complexity.
  // Can be mapped to values between 1 and 10.
  difficulty = Math.min(10, 1 + (level - 1) / 10);

  return {
    gridWidth,
    gridHeight,
    numColors,
    difficulty
  };
}
