export class TimingMeter {
  constructor(track, marker, duration = 1800) {
    this.track = track;
    this.marker = marker;
    this.duration = duration;
    this.running = false;
  }
  start(onUpdate) {
    this.running = true;
    this.started = performance.now();
    const frame = now => {
      if (!this.running) return;
      const elapsed = (now - this.started) % this.duration;
      const phase = elapsed / this.duration;
      const position = phase <= .5 ? phase * 2 : (1 - phase) * 2;
      this.marker.style.left = `calc(${position * 100}% - 2px)`;
      onUpdate?.(position);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }
  stop(greenBonus = 0) {
    this.running = false;
    cancelAnimationFrame(this.raf);
    const percent = this.marker.offsetLeft / Math.max(1, this.track.clientWidth);
    return evaluateTiming(percent, greenBonus);
  }
  destroy() { this.running = false; cancelAnimationFrame(this.raf); }
}

export function evaluateTiming(position, greenBonus = 0) {
  const width = .12 + greenBonus;
  const greenStart = .70 - width / 2;
  const greenEnd = .70 + width / 2;
  if (position >= greenStart && position <= greenEnd) return { grade: "GREEN", quality: 1.25, position };
  const distance = position < greenStart ? greenStart - position : position - greenEnd;
  if (distance <= .16) return { grade: position < greenStart ? "Temprano" : "Tardío", quality: .72, position };
  return { grade: "Mal timing", quality: .38, position };
}
