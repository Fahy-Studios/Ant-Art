export type TileState = 'colored' | 'path';

export interface Tile {
  row: number;
  col: number;
  color: string;
  state: TileState;
}

export interface Blob {
  color: string;
  digit: number;
}

export interface Level {
  id: number;
  rows: number;
  cols: number;
  queues: Blob[][];
  gridColors?: string[][];
}

export type GameStatus = 'selecting' | 'moving' | 'animating' | 'won' | 'lost';
