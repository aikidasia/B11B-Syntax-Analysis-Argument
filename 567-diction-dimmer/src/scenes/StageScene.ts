import Phaser from 'phaser';
import { MOOD_LIGHTING, TONE_LIGHTING } from '../data/cues';
import { MoodOption, ToneOption } from '../types';

interface DustParticle {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

interface StarBurstParticle {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
}

export class StageScene extends Phaser.Scene {
  private backdrop!: Phaser.GameObjects.Image;
  private washOverlay!: Phaser.GameObjects.Rectangle;
  private toneBeam!: Phaser.GameObjects.Image;
  private moodBeam!: Phaser.GameObjects.Image;
  private sweepBeamLeft!: Phaser.GameObjects.Image;
  private sweepBeamRight!: Phaser.GameObjects.Image;
  private propSprite!: Phaser.GameObjects.Image;
  private apronShadow!: Phaser.GameObjects.Rectangle;
  private audienceGroup!: Phaser.GameObjects.Container;
  private audienceSilhouettes: Phaser.GameObjects.Image[] = [];

  private dustParticles: DustParticle[] = [];
  private starParticles: StarBurstParticle[] = [];

  private currentPropKey = 'prop_conservatory';
  private currentTone: ToneOption = 'Playful';
  private currentMood: MoodOption = 'Whimsical';

  private sweepTimer = 0;
  private ovationTimer = 0;
  private elapsed = 0;
  private stageHeightRatio = 1.0;

  private onResizeBound!: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'StageScene' });
  }

  public init(): void {
    this.currentPropKey = 'prop_conservatory';
    this.currentTone = 'Playful';
    this.currentMood = 'Whimsical';
    this.sweepTimer = 0;
    this.ovationTimer = 0;
    this.elapsed = 0;
    this.stageHeightRatio = 1.0;
  }

  public preload(): void {
    this.load.image('stage_backdrop', 'assets/backgrounds/stage_backdrop.png');
    this.load.image('prop_conservatory', 'assets/sprites/prop_conservatory.png');
    this.load.image('prop_manor', 'assets/sprites/prop_manor.png');
    this.load.image('prop_decree_desk', 'assets/sprites/prop_decree_desk.png');
    this.load.image('prop_harbor_pier', 'assets/sprites/prop_harbor_pier.png');
    this.load.image('prop_lighthouse', 'assets/sprites/prop_lighthouse.png');
    this.load.image('prop_gala_pedestal', 'assets/sprites/prop_gala_pedestal.png');
  }

  public create(): void {
    this.elapsed = 0;
    this.sweepTimer = 0;
    this.ovationTimer = 0;
    this.dustParticles = [];
    this.starParticles = [];
    this.audienceSilhouettes = [];

    this.ensureProceduralTextures();

    // Backdrop stage
    this.backdrop = this.add.image(0, 0, 'stage_backdrop').setOrigin(0.5, 0.5).setDepth(0);

    // Dynamic cyclorama mood wash
    this.washOverlay = this.add
      .rectangle(0, 0, 100, 100, MOOD_LIGHTING[this.currentMood].washColor, 0.34)
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setDepth(2);

    // Active stage prop
    this.propSprite = this.add
      .image(0, 0, this.currentPropKey)
      .setOrigin(0.5, 1)
      .setDepth(4);

    // Twin volumetric spotlight cones (Tone on left, Mood on right)
    this.toneBeam = this.add
      .image(0, 0, 'tex_spot_beam')
      .setOrigin(0.5, 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.32)
      .setDepth(6);

    this.moodBeam = this.add
      .image(0, 0, 'tex_spot_beam')
      .setOrigin(0.5, 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.32)
      .setDepth(6);

    // Dramatic sweep spotlights (triggered on Cue Stage / Ovation)
    this.sweepBeamLeft = this.add
      .image(0, 0, 'tex_spot_beam')
      .setOrigin(0.5, 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setTint(0xffe49e)
      .setDepth(8);

    this.sweepBeamRight = this.add
      .image(0, 0, 'tex_spot_beam')
      .setOrigin(0.5, 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setTint(0xffe49e)
      .setDepth(8);

    // Atmospheric dust/mist particles
    for (let i = 0; i < 28; i++) {
      const sp = this.add
        .image(0, 0, 'tex_soft_mote')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(7);
      this.dustParticles.push({
        sprite: sp,
        vx: Phaser.Math.FloatBetween(-14, 14),
        vy: Phaser.Math.FloatBetween(-18, -5),
        baseAlpha: Phaser.Math.FloatBetween(0.18, 0.5),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // Subtle booth sill shadow separating stage from console deck
    this.apronShadow = this.add
      .rectangle(0, 0, 100, 100, 0x0a0608, 0.92)
      .setOrigin(0, 0)
      .setDepth(10);

    // Standing ovation audience silhouettes (rise up along stage apron during ovation)
    this.audienceGroup = this.add.container(0, 0).setDepth(9);
    const count = 13;
    for (let i = 0; i < count; i++) {
      const sil = this.add
        .image(0, 0, 'tex_audience_sil')
        .setOrigin(0.5, 1)
        .setAlpha(0);
      this.audienceGroup.add(sil);
      this.audienceSilhouettes.push(sil);
    }

    this.applyLighting(this.currentTone, this.currentMood);
    this.layout(this.scale.width, this.scale.height);

    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResizeBound);
    });

    this.events.emit('stage-ready');
  }

  private ensureProceduralTextures(): void {
    if (!this.textures.exists('tex_spot_beam')) {
      const tex = this.textures.createCanvas('tex_spot_beam', 256, 512);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createLinearGradient(128, 0, 128, 512);
        grad.addColorStop(0, 'rgba(255,255,255,0.85)');
        grad.addColorStop(0.55, 'rgba(255,255,255,0.28)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(114, 0);
        ctx.lineTo(142, 0);
        ctx.lineTo(250, 512);
        ctx.lineTo(6, 512);
        ctx.closePath();
        ctx.fill();
        tex.refresh();
      }
    }

    if (!this.textures.exists('tex_soft_mote')) {
      const tex = this.textures.createCanvas('tex_soft_mote', 32, 32);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
        grad.addColorStop(0, 'rgba(255,255,255,0.95)');
        grad.addColorStop(0.45, 'rgba(255,255,255,0.4)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 32, 32);
        tex.refresh();
      }
    }

    if (!this.textures.exists('tex_star_glow')) {
      const tex = this.textures.createCanvas('tex_star_glow', 64, 64);
      if (tex) {
        const ctx = tex.getContext();
        const cx = 32;
        const cy = 32;
        const radGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 30);
        radGrad.addColorStop(0, 'rgba(255,245,190,0.95)');
        radGrad.addColorStop(0.5, 'rgba(255,204,92,0.4)');
        radGrad.addColorStop(1, 'rgba(255,180,60,0)');
        ctx.fillStyle = radGrad;
        ctx.fillRect(0, 0, 64, 64);

        ctx.fillStyle = '#fff5c8';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const outerAngle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
          const innerAngle = outerAngle + Math.PI / 5;
          const ox = cx + Math.cos(outerAngle) * 20;
          const oy = cy + Math.sin(outerAngle) * 20;
          const ix = cx + Math.cos(innerAngle) * 8.5;
          const iy = cy + Math.sin(innerAngle) * 8.5;
          if (i === 0) ctx.moveTo(ox, oy);
          else ctx.lineTo(ox, oy);
          ctx.lineTo(ix, iy);
        }
        ctx.closePath();
        ctx.fill();
        tex.refresh();
      }
    }

    if (!this.textures.exists('tex_audience_sil')) {
      const tex = this.textures.createCanvas('tex_audience_sil', 64, 80);
      if (tex) {
        const ctx = tex.getContext();
        ctx.fillStyle = '#120a0d';
        // Head
        ctx.beginPath();
        ctx.arc(32, 22, 13, 0, Math.PI * 2);
        ctx.fill();
        // Shoulders & raised clapping arms silhouette
        ctx.beginPath();
        ctx.moveTo(8, 80);
        ctx.quadraticCurveTo(10, 42, 32, 40);
        ctx.quadraticCurveTo(54, 42, 56, 80);
        ctx.closePath();
        ctx.fill();
        // Raised applauding hands
        ctx.beginPath();
        ctx.ellipse(16, 26, 5, 11, -0.35, 0, Math.PI * 2);
        ctx.ellipse(48, 26, 5, 11, 0.35, 0, Math.PI * 2);
        ctx.fill();
        tex.refresh();
      }
    }
  }

  public setStageHeightRatio(ratio: number): void {
    this.stageHeightRatio = ratio;
    if (this.backdrop) {
      this.layout(this.scale.width, this.scale.height);
    }
  }

  private layout(w: number, h: number): void {
    if (!this.backdrop) return;
    const stageH = Math.max(180, h * this.stageHeightRatio);

    // Cover-fit stage backdrop into upper stage window
    const bgScale = Math.max(w / this.backdrop.width, stageH / this.backdrop.height);
    this.backdrop.setScale(bgScale).setPosition(w * 0.5, stageH * 0.52);

    this.washOverlay.setPosition(w * 0.5, stageH * 0.5).setSize(w, stageH);

    // Stage floor line sits near 86% of the stage window height
    const floorY = stageH * 0.89;
    const propTargetH = Math.min(stageH * 0.62, 270);
    const propScale = propTargetH / this.propSprite.height;
    this.propSprite.setScale(propScale).setPosition(w * 0.5, floorY);

    // Volumetric spotlight beams anchored from top stage trusses
    const beamH = stageH * 1.15;
    const beamScaleY = beamH / 512;
    const beamScaleX = Math.max(0.7, (w * 0.24) / 256);

    this.toneBeam.setPosition(w * 0.28, -10).setScale(beamScaleX, beamScaleY).setRotation(-0.24);
    this.moodBeam.setPosition(w * 0.72, -10).setScale(beamScaleX, beamScaleY).setRotation(0.24);

    this.sweepBeamLeft.setPosition(w * 0.22, -12).setScale(beamScaleX * 1.1, beamScaleY * 1.1);
    this.sweepBeamRight.setPosition(w * 0.78, -12).setScale(beamScaleX * 1.1, beamScaleY * 1.1);

    // Booth sill shadow covers lower half cleanly behind the HTML console deck
    this.apronShadow.setPosition(0, stageH).setSize(w, Math.max(0, h - stageH));

    // Reposition dust particles within stage bounds
    for (const p of this.dustParticles) {
      if (p.sprite.x === 0 && p.sprite.y === 0) {
        p.sprite.setPosition(
          Phaser.Math.FloatBetween(w * 0.12, w * 0.88),
          Phaser.Math.FloatBetween(stageH * 0.1, stageH * 0.88)
        );
      }
      p.sprite.setScale(Phaser.Math.FloatBetween(0.35, 0.95));
    }

    // Position audience silhouettes evenly along the stage apron
    const count = this.audienceSilhouettes.length;
    const silScale = Phaser.Math.Clamp(stageH / 380, 0.55, 1.05);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = w * (0.12 + t * 0.76);
      this.audienceSilhouettes[i]
        .setPosition(x, stageH + 14)
        .setScale(silScale * Phaser.Math.FloatBetween(0.92, 1.08));
    }
  }

  public setCueProp(propKey: string): void {
    this.currentPropKey = propKey;
    if (!this.propSprite || !this.textures.exists(propKey)) return;

    this.propSprite.setTexture(propKey);
    const stageH = Math.max(180, this.scale.height * this.stageHeightRatio);
    const propTargetH = Math.min(stageH * 0.62, 270);
    const targetScale = propTargetH / this.propSprite.height;

    this.tweens.killTweensOf(this.propSprite);
    this.propSprite.setScale(targetScale * 0.88).setAlpha(0.2);
    this.tweens.add({
      targets: this.propSprite,
      scaleX: targetScale,
      scaleY: targetScale,
      alpha: 1,
      duration: 360,
      ease: 'Back.easeOut',
    });
  }

  public applyLighting(tone: ToneOption, mood: MoodOption): void {
    this.currentTone = tone;
    this.currentMood = mood;
    if (!this.washOverlay) return;

    const toneCfg = TONE_LIGHTING[tone];
    const moodCfg = MOOD_LIGHTING[mood];

    this.washOverlay.setFillStyle(moodCfg.washColor, 0.24 + moodCfg.intensity * 0.26);
    this.toneBeam.setTint(toneCfg.beamColor).setAlpha(0.22 + toneCfg.warmth * 0.2);
    this.moodBeam.setTint(moodCfg.beamColor).setAlpha(0.22 + moodCfg.intensity * 0.22);

    // Tint atmospheric dust motes to match the reader's mood
    for (const p of this.dustParticles) {
      p.sprite.setTint(moodCfg.beamColor);
    }
  }

  public triggerCueSpotlight(isMatch: boolean): void {
    this.sweepTimer = isMatch ? 3.2 : 1.1;
    if (isMatch) {
      this.ovationTimer = 3.4;
      this.spawnApplauseStars(26);
    }
  }

  private spawnApplauseStars(count: number): void {
    const w = this.scale.width;
    const stageH = Math.max(180, this.scale.height * this.stageHeightRatio);
    for (let i = 0; i < count; i++) {
      const sx = Phaser.Math.FloatBetween(w * 0.16, w * 0.84);
      const sy = Phaser.Math.FloatBetween(stageH * 0.72, stageH * 0.96);
      const sp = this.add
        .image(sx, sy, 'tex_star_glow')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(Phaser.Math.FloatBetween(0.35, 0.85))
        .setDepth(9);

      this.starParticles.push({
        sprite: sp,
        vx: Phaser.Math.FloatBetween(-55, 55),
        vy: Phaser.Math.FloatBetween(-175, -85),
        rotSpeed: Phaser.Math.FloatBetween(-2.6, 2.6),
        life: 0,
        maxLife: Phaser.Math.FloatBetween(1.3, 2.4),
      });
    }
  }

  public stepSimulation(dtSeconds: number): void {
    const dt = Math.min(dtSeconds, 0.1);
    this.elapsed += dt;

    const w = this.scale.width;
    const stageH = Math.max(180, this.scale.height * this.stageHeightRatio);

    // Gentle living breathing of Tone & Mood beams
    if (this.toneBeam && this.moodBeam) {
      this.toneBeam.setRotation(-0.24 + Math.sin(this.elapsed * 0.85) * 0.045);
      this.moodBeam.setRotation(0.24 + Math.cos(this.elapsed * 0.72) * 0.045);
    }

    // Drift atmospheric particles
    const moodStyle = MOOD_LIGHTING[this.currentMood].particleStyle;
    for (const p of this.dustParticles) {
      const speedMul = moodStyle === 'rain' ? 2.4 : moodStyle === 'sparks' ? 1.8 : 1.0;
      const dirY = moodStyle === 'rain' ? Math.abs(p.vy) * 1.9 : p.vy;
      p.sprite.x += (p.vx + Math.sin(this.elapsed * 1.2 + p.phase) * 8) * dt * speedMul;
      p.sprite.y += dirY * dt * speedMul;

      if (p.sprite.y < stageH * 0.04) {
        p.sprite.y = stageH * 0.9;
        p.sprite.x = Phaser.Math.FloatBetween(w * 0.12, w * 0.88);
      } else if (p.sprite.y > stageH * 0.92) {
        p.sprite.y = stageH * 0.08;
        p.sprite.x = Phaser.Math.FloatBetween(w * 0.12, w * 0.88);
      }
      if (p.sprite.x < w * 0.08) p.sprite.x = w * 0.9;
      if (p.sprite.x > w * 0.92) p.sprite.x = w * 0.1;

      p.sprite.setAlpha(p.baseAlpha * (0.65 + 0.35 * Math.sin(this.elapsed * 2.1 + p.phase)));
    }

    // Spotlight sweep animation
    if (this.sweepTimer > 0) {
      this.sweepTimer = Math.max(0, this.sweepTimer - dt);
      const fade = Math.min(1, this.sweepTimer / 0.6);
      this.sweepBeamLeft
        .setAlpha(0.48 * fade)
        .setRotation(-0.42 + Math.sin(this.elapsed * 3.4) * 0.36);
      this.sweepBeamRight
        .setAlpha(0.48 * fade)
        .setRotation(0.42 - Math.sin(this.elapsed * 3.4 + 0.6) * 0.36);
    } else if (this.sweepBeamLeft) {
      this.sweepBeamLeft.setAlpha(0);
      this.sweepBeamRight.setAlpha(0);
    }

    // Standing ovation silhouettes rising & cheering
    if (this.ovationTimer > 0) {
      this.ovationTimer = Math.max(0, this.ovationTimer - dt);
      const rise = Math.min(1, this.ovationTimer / 0.55);
      for (let i = 0; i < this.audienceSilhouettes.length; i++) {
        const sil = this.audienceSilhouettes[i];
        const bounce = Math.abs(Math.sin(this.elapsed * 7.5 + i * 0.7)) * 7;
        sil.y = stageH + 14 - rise * 16 - bounce;
        sil.setAlpha(0.86 * rise);
      }
    } else {
      for (const sil of this.audienceSilhouettes) {
        sil.setAlpha(0);
      }
    }

    // Update glowing applause stars
    for (let i = this.starParticles.length - 1; i >= 0; i--) {
      const st = this.starParticles[i];
      st.life += dt;
      if (st.life >= st.maxLife) {
        st.sprite.destroy();
        this.starParticles.splice(i, 1);
        continue;
      }
      st.sprite.x += st.vx * dt;
      st.sprite.y += st.vy * dt;
      st.vy += 48 * dt;
      st.sprite.rotation += st.rotSpeed * dt;
      const pct = st.life / st.maxLife;
      st.sprite.setAlpha(1 - pct);
    }
  }

  public update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }
}
