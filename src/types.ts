export type TileState = 'colored' | 'path';

export interface Tile {
  row: number;
  col: number;
  color: string;
  state: TileState;
  hasStar: boolean;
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
  stars?: { row: number; col: number }[];
  queenCol?: number; // Specify the column the queen is trapped in
}

export type GameStatus = 'start_screen' | 'selecting_blob' | 'selecting_column' | 'moving' | 'animating' | 'won' | 'lost' | 'jumping';
export type GameMode = 'path' | 'clear';