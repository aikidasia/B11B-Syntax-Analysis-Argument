import EventEmitter from 'eventemitter3';
import type { DigSiteConfig, GameStateSnapshot, ToolMode } from './types';

export interface GameEvents {
  'scene:ready': () => void;
  'state:changed': (snapshot: GameStateSnapshot) => void;
  'toast:show': (payload: { message: string; tone?: 'info' | 'success' | 'danger'; durationMs?: number }) => void;
  'tool:pulse': (mode: ToolMode) => void;
  'headline:open': (site: DigSiteConfig) => void;
  'end:show': (payload: { victory: boolean; score: number; constellations: number; headlines: number }) => void;
}

export const gameBus = new EventEmitter<GameEvents>();
