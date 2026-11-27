/** A quiet, original synthesized atmosphere. No third-party audio recordings. */
export class Atmosphere {
  constructor() { this.enabled = false; this.nodes = []; }
  async toggle() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) throw new Error('Web Audio wird nicht unterstützt.');
      this.context = new AudioContext();
      this.gain = this.context.createGain(); this.gain.gain.value = 0;
      const filter = this.context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 500;
      this.gain.connect(filter); filter.connect(this.context.destination);
      [65.406, 97.999, 130.813, 196].forEach((f, i) => {
        const osc = this.context.createOscillator(), volume = this.context.createGain();
        osc.type = 'sine'; osc.frequency.value = f; osc.detune.value = i % 2 ? 3 : -3;
        volume.gain.value = .06; osc.connect(volume); volume.connect(this.gain); osc.start();
        this.nodes.push(osc);
      });
    }
    await this.context.resume(); this.enabled = !this.enabled;
    this.gain.gain.setTargetAtTime(this.enabled ? .32 : 0, this.context.currentTime, .8);
    return this.enabled;
  }
  setScene(theme) {
    if (!this.context) return;
    const multiplier = theme === 'red' ? .89 : theme === 'gold' ? 1.122 : 1;
    [65.406, 97.999, 130.813, 196].forEach((f, i) => this.nodes[i].frequency.setTargetAtTime(f * multiplier, this.context.currentTime, 1.8));
  }
  muteTemporarily(muted) {
    if (this.context && this.enabled) this.gain.gain.setTargetAtTime(muted ? 0 : .32, this.context.currentTime, .4);
  }
}
