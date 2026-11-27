/** One clock for manual navigation, autoplay and temporary modal/visibility pauses. */
export class Playback {
  constructor(durations, onChange = () => {}) {
    this.durations = durations;
    this.onChange = onChange;
    this.index = 0;
    this.elapsed = 0;
    this.playing = false;
    this.speed = 1;
    this.loop = false;
    this.suspensions = new Set();
  }
  get active() { return this.playing && this.suspensions.size === 0; }
  get progress() { return Math.min(this.elapsed / this.durations[this.index], 1); }
  go(index) {
    if (!Number.isFinite(index)) return false;
    const next = Math.max(0, Math.min(Math.trunc(index), this.durations.length - 1));
    if (next === this.index) return false;
    this.index = next; this.elapsed = 0; this.onChange(this.index); return true;
  }
  next() { return this.go(this.index + 1); }
  previous() { return this.go(this.index - 1); }
  toggle() {
    if (!this.playing && this.progress >= 1) {
      this.go(0); this.elapsed = 0;
    }
    this.playing = !this.playing;
  }
  suspend(reason) { this.suspensions.add(reason); }
  resume(reason) { this.suspensions.delete(reason); }
  tick(seconds) {
    if (!this.active || !Number.isFinite(seconds) || seconds <= 0) return;
    this.elapsed += seconds * this.speed;
    if (this.elapsed < this.durations[this.index]) return;
    if (this.index < this.durations.length - 1) this.next();
    else if (this.loop) { this.go(0); this.elapsed = 0; }
    else { this.elapsed = this.durations[this.index]; this.playing = false; }
  }
}
