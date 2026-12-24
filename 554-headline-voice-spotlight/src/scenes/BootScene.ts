import Phaser from 'phaser';
import { newsroomAudio } from '../audio';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public preload(): void {
    this.load.image('newsroom_desk', 'assets/backgrounds/newsroom_desk.png');
    this.load.image('spotlight_lamp', 'assets/sprites/spotlight_lamp.png');
    this.load.image('stamp_handle', 'assets/sprites/stamp_handle.png');
    this.load.image('teletype_icon', 'assets/sprites/teletype_icon.png');
    this.load.image('coffee_mug', 'assets/sprites/coffee_mug.png');

    // Start preloading audio in parallel
    void newsroomAudio.preload();
  }

  public create(): void {
    const startDesk = () => {
      if (this.scene.isActive('BootScene')) {
        this.scene.start('DeskScene');
      }
    };

    if (document.fonts && document.fonts.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
      ]).then(startDesk);
    } else {
      startDesk();
    }
  }
}
