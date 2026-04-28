export type TileState = 'colored' | 'path' | 'empty' | 'neutral';

export interface Tile {
  row: number;
  col: number;
  color: string;
  state: TileState;
}

export interface Blob {
  id?: string;
  color: string;
  digit: number;
  isHidden?: boolean;
}

export interface Level {
  id: number;
  rows: number;
  cols: number;
  queues: Blob[][];
  gridColors?: string[][];
}

export type GameStatus = 'start_screen' | 'level_select' | 'selecting_blob' | 'moving' | 'won' | 'lost' | 'jumping' | 'content_creator' | 'shop' | 'extra';

export interface ActiveBlob {
  id: string;
  row: number;
  col: number;
  prevRow: number;
  prevCol: number;
  startTime: number;
  duration: number;
  moveProgress: number; // 0 to 1
  color: string;
  digit: number;
  lastDir: string | null;
  prevDir: string | null;
  pathVisited: Set<string>;
  isEating?: boolean;
  isDisappearing?: boolean;
  isExiting?: boolean;
  hasPassedOutPad?: boolean;
  targetWaitingSlot?: number;
}

export interface JumpAnimation {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  startTime: number;
  duration: number;
  progress: number;
  blob: Blob;
  targetCol: number;
  targetRow: number;
  isBounce: boolean;
  finalTargetCol: number;
  finalTargetRow: number;
}
