export interface ShutterCallbacks {
  onSlideStart?: () => void;
  onLockChange: (locked: boolean) => void;
}

export class PrivacyShutter {
  private stageEl: HTMLElement;
  private assemblyEl: HTMLElement;
  private plateEl: HTMLElement;
  private captionEl: HTMLElement;
  private callbacks: ShutterCallbacks;

  private targetEl: HTMLElement | null = null;
  private locked = false;
  private dragging = false;
  private dragMoved = false;
  private dragStartClientY = 0;
  private dragStartProgress = 0;
  private progress = 0; // 0 = open (parked neatly above target), 1 = locked covering target

  private targetLeft = 12;
  private railTopY = 8;
  private shutterWidth = 140;
  private fullPlateHeight = 44;

  constructor(
    stageEl: HTMLElement,
    assemblyEl: HTMLElement,
    captionEl: HTMLElement,
    callbacks: ShutterCallbacks,
  ) {
    this.stageEl = stageEl;
    this.assemblyEl = assemblyEl;
    this.plateEl = assemblyEl.querySelector('.shutter-plate') as HTMLElement;
    this.captionEl = captionEl;
    this.callbacks = callbacks;

    this.bindEvents();
  }

  private bindEvents(): void {
    this.assemblyEl.addEventListener('pointerdown', (e: PointerEvent) => {
      e.preventDefault();
      this.dragging = true;
      this.dragMoved = false;
      this.dragStartClientY = e.clientY;
      this.dragStartProgress = this.progress;
      this.plateEl.style.transition = 'none';
      try {
        this.assemblyEl.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic events may not support pointer capture
      }
      this.callbacks.onSlideStart?.();
    });

    this.assemblyEl.addEventListener('pointermove', (e: PointerEvent) => {
      if (!this.dragging) return;
      const dy = e.clientY - this.dragStartClientY;
      if (Math.abs(dy) > 4) {
        this.dragMoved = true;
      }
      const travel = Math.max(32, this.fullPlateHeight);
      const next = Math.max(0, Math.min(1, this.dragStartProgress + dy / travel));
      this.setProgressVisual(next);
    });

    const finishDrag = (e: PointerEvent) => {
      if (!this.dragging) return;
      this.dragging = false;
      try {
        if (this.assemblyEl.hasPointerCapture(e.pointerId)) {
          this.assemblyEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      if (!this.dragMoved) {
        this.setLocked(!this.locked, true);
      } else {
        this.setLocked(this.progress >= 0.45, true);
      }
    };

    this.assemblyEl.addEventListener('pointerup', finishDrag);
    this.assemblyEl.addEventListener('pointercancel', finishDrag);

    this.assemblyEl.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        this.setLocked(!this.locked, true);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        this.setLocked(true, true);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        this.setLocked(false, true);
      }
    });
  }

  attachTarget(targetEl: HTMLElement | null): void {
    this.targetEl = targetEl;
    this.locked = false;
    this.progress = 0;
    this.measureAndPlace(false);
  }

  measureAndPlace(animate = false): void {
    if (!this.targetEl) return;
    const stageRect = this.stageEl.getBoundingClientRect();
    const targetRect = this.targetEl.getBoundingClientRect();
    if (stageRect.width === 0 || targetRect.width === 0) return;

    const padX = 4;
    this.shutterWidth = Math.max(88, Math.round(targetRect.width + padX * 2));
    this.fullPlateHeight = Math.max(36, Math.round(targetRect.height + 6));
    this.targetLeft = Math.round(targetRect.left - stageRect.left - padX);
    // Park the brass handle neatly above the target word so zero characters are obscured when open
    this.railTopY = Math.max(4, Math.round(targetRect.top - stageRect.top - 28));

    this.assemblyEl.style.width = `${this.shutterWidth}px`;
    this.assemblyEl.style.left = `${this.targetLeft}px`;
    this.assemblyEl.style.top = `${this.railTopY}px`;
    this.plateEl.style.transition = animate
      ? 'height 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease'
      : 'none';

    this.setProgressVisual(this.locked ? 1 : 0);
  }

  setLocked(locked: boolean, notify = true): void {
    const changed = this.locked !== locked;
    this.locked = locked;
    this.progress = locked ? 1 : 0;
    this.plateEl.style.transition = 'height 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease';
    this.setProgressVisual(this.progress);
    this.assemblyEl.classList.toggle('locked', locked);
    this.assemblyEl.setAttribute('aria-valuenow', locked ? '100' : '0');
    this.captionEl.textContent = locked ? '▲ LOCKED' : '▼ SLIDE SHUTTER';

    if (this.targetEl) {
      this.targetEl.classList.toggle('covered', locked);
    }
    if (notify && changed) {
      this.callbacks.onLockChange(locked);
    }
  }

  isLocked(): boolean {
    return this.locked;
  }

  private setProgressVisual(p: number): void {
    this.progress = p;
    // Slide plate cleanly down over the exact target bounding box; keep handle cleanly below/above
    const plateH = Math.round(this.fullPlateHeight * p);
    this.plateEl.style.height = `${plateH}px`;
    this.plateEl.style.opacity = p > 0.04 ? '1' : '0';
    this.plateEl.style.borderWidth = p > 0.04 ? '2px' : '0px';

    // When locked, offset topY down by 22px so the dark plate sits directly on the target phrase
    // and the brass handle bar sits cleanly right beneath it without covering any neighbor words!
    const offsetY = Math.round(22 * p);
    this.assemblyEl.style.transform = `translate3d(0, ${offsetY}px, 0)`;

    const plateLabel = this.plateEl.querySelector('.shutter-plate-label') as HTMLElement | null;
    if (plateLabel) {
      plateLabel.style.opacity = p > 0.65 ? '0.94' : '0';
    }
    if (this.targetEl) {
      this.targetEl.classList.toggle('covered', p > 0.55);
    }
  }
}
