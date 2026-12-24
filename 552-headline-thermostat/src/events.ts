import EventEmitter from 'eventemitter3';
import type { ConnotationLevel, PublishResult, ScreenMode } from './types';

export interface DeskEvents {
  'screen:change': (screen: ScreenMode) => void;
  'slider:change': (level: ConnotationLevel, index: number) => void;
  'round:start': (roundIndex: number, initialLevel: ConnotationLevel) => void;
  'headline:publish': (result: PublishResult) => void;
  'shift:end': (outcome: 'complete' | 'failed') => void;
  'audio:mute': (muted: boolean) => void;
}

export const deskBus = new EventEmitter<DeskEvents>();
