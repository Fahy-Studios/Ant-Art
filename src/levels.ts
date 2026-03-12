import { Level } from './types';

const C = {
  R: '#ef4444', // Red
  B: '#3b82f6', // Blue
  G: '#10b981', // Green
  Y: '#f59e0b', // Yellow
  P: '#8b5cf6', // Purple
};

export const LEVELS: Level[] = [
  { 
    id: 1, 
    rows: 8, 
    cols: 6,
    queues: [
      [
        { color: C.R, digit: 8 },
        { color: C.B, digit: 5 },
        { color: C.R, digit: 2 },
      ],
      [
        { color: C.G, digit: 5 },
        { color: C.Y, digit: 2 },
      ],
      [
        { color: C.B, digit: 3 },
        { color: C.P, digit: 3 },
      ]
    ],
    gridColors: [
      [C.R, C.B, C.G, C.Y, C.P, C.R],
      [C.R, C.B, C.G, C.Y, C.P, C.R],
      [C.R, C.B, C.G, C.Y, C.P, C.R],
      [C.R, C.B, C.G, C.Y, C.P, C.R],
      [C.R, C.B, C.G, C.Y, C.P, C.R],
      [C.R, C.B, C.G, C.Y, C.P, C.R],
      [C.R, C.B, C.G, C.Y, C.P, C.R],
      [C.R, C.B, C.G, C.Y, C.P, C.R],
    ]
  },
  { 
    id: 2, 
    rows: 8, 
    cols: 6,
    queues: [
      [
        { color: C.G, digit: 10 },
        { color: C.P, digit: 10 },
      ],
      [
        { color: C.R, digit: 5 },
      ]
    ],
    gridColors: [
      [C.G, C.G, C.P, C.P, C.R, C.R],
      [C.B, C.G, C.P, C.B, C.R, C.R],
      [C.B, C.G, C.P, C.B, C.R, C.R],
      [C.B, C.G, C.P, C.B, C.R, C.R],
      [C.B, C.G, C.P, C.B, C.R, C.R],
      [C.B, C.G, C.P, C.B, C.R, C.R],
      [C.B, C.G, C.P, C.B, C.R, C.R],
      [C.G, C.G, C.P, C.P, C.R, C.R],
    ]
  },
];
