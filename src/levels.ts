export const LEVEL_GRIDS = [
  [
    "0 0 0 0 0 R 0 0 0 0",
    "0 0 0 0 R B R 0 0 0",
    "0 0 0 R B G B R 0 0",
    "0 0 R B G Y G B R 0",
    "0 R B G Y R Y G B R",
    "R B G Y R B R Y G B",
    "0 R B G Y R Y G B R",
    "0 0 R B G Y G B R 0",
    "0 0 0 R B G B R 0 0",
    "0 0 0 0 R B R 0 0 0"
  ],
  [
    "0 0 0 R 0 B R G 0 R R G R 0 R",
    "B B B B 0 0 R R B B R 0 0 0 0",
    "0 G G R R 0 B B R G B B B G G",
    "0 0 B G R B B B R R G 0 B 0 G",
    "0 G B R 0 G R R 0 R R B R R 0",
    "0 R B 0 R 0 0 0 0 0 0 G B B R",
    "0 0 B G G G G 0 R R 0 B R 0 0",
    "B R R B G 0 B R B G 0 G B G R",
    "B G G B B R B 0 0 R G R B 0 B",
    "G B G 0 G 0 B B R 0 R 0 G 0 0"
  ],
  [
    "R 0 B 0 0 0 B 0 R R G B R R 0",
    "0 0 0 B B 0 0 R 0 B Y 0 Y 0 0",
    "0 0 P P B Y R R 0 R B P P Y 0",
    "0 B P P 0 0 R B R B R P P 0 0",
    "B R 0 0 Y 0 0 R R Y R 0 G Y 0",
    "R B 0 G 0 Y 0 0 G B 0 0 Y G R",
    "B P 0 Y 0 0 R 0 Y 0 B G 0 P R",
    "Y R P P P P P P P P P P P B R",
    "0 0 0 0 0 0 G 0 0 0 B R R 0 0",
    "0 0 0 R 0 0 0 Y 0 0 0 Y Y 0 0"
  ],
  [
    "R B B G B G R R 0 B G B G B B",
    "0 0 0 B G 0 0 G R 0 G B B B 0",
    "0 R 0 0 R R B R 0 G 0 G 0 B 0",
    "B R R R 0 0 R 0 G R 0 R 0 0 G",
    "G 0 0 0 R 0 B G R G 0 0 G B G",
    "R 0 R G 0 0 R G G B R B G B R",
    "R R R B R B 0 0 B G R B B 0 G",
    "G B G B G G 0 0 G 0 G R G 0 0",
    "B G R 0 B G B 0 0 R 0 0 B G G",
    "R B 0 0 B R 0 G 0 R 0 G R B 0",
    "B B 0 G R R 0 B G 0 R 0 0 B 0",
    "G R B 0 R B 0 G 0 G 0 B R R 0",
    "0 G B 0 0 B 0 B R R R B G R G",
    "R R R G 0 G 0 0 0 0 B G R R G",
    "0 B 0 B R G 0 0 R B G 0 R R 0"
  ],
  [
    "R B G Y R B G Y R B G Y R B G",
    "B G Y R B G Y R B G Y R B G Y",
    "G Y R B G Y R B G Y R B G Y R",
    "Y R B G Y R B G Y R B G Y R B",
    "R B G Y R B G Y R B G Y R B G",
    "B G Y R B G Y R B G Y R B G Y",
    "G Y R B G Y R B G Y R B G Y R",
    "Y R B G Y R B G Y R B G Y R B",
    "R B G Y R B G Y R B G Y R B G",
    "B G Y R B G Y R B G Y R B G Y",
    "G Y R B G Y R B G Y R B G Y R",
    "Y R B G Y R B G Y R B G Y R B",
    "R B G Y R B G Y R B G Y R B G",
    "B G Y R B G Y R B G Y R B G Y",
    "G Y R B G Y R B G Y R B G Y R"
  ],
  [
    "R R R R R R R R R R",
    "B B B B B B B B B B",
    "G G G R G G R G G G",
    "Y Y Y R Y Y R Y Y Y",
    "R R R R R R R R R R",
    "R B B B B B B B B R",
    "R G G G B B G G G R",
    "R Y Y Y B B Y Y Y R",
    "R R R R R R R R R R",
    "B B B B B B B B B B"
  ]
];

export const COLOR_MAP: Record<string, string> = {
  "R": "#ef4444", // Red
  "B": "#3b82f6", // Blue
  "G": "#10b981", // Green
  "Y": "#f59e0b", // Yellow
  "P": "#8b5cf6", // Purple
  "0": ""         // Empty/Path
};
