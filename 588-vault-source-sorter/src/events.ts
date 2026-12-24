import EventEmitter from 'eventemitter3';
import type {
  ArtifactDef,
  FeedbackPayload,
  GameStateSnapshot,
  SourceType,
} from './types';

export interface GameEvents {
  'state:changed': (snapshot: GameStateSnapshot) => void;
  'artifact:selected': (artifact: ArtifactDef | null) => void;
  'feedback': (payload: FeedbackPayload) => void;
  'ui:start': () => void;
  'ui:restart': () => void;
  'ui:sort': (bin: SourceType) => void;
  'ui:select-bin-item': (bin: SourceType, artifactId: string) => void;
  'ui:pair-submit': () => void;
  'ui:toggle-lens': () => void;
  'ui:toggle-seal': () => void;
  'ui:cycle-select': () => void;
  'ui:toggle-pause': () => void;
  'ui:toggle-mute': () => void;
}

export const gameBus = new EventEmitter<GameEvents>();
