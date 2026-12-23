/* Procedural Web Audio API Sound & Ambient Music Engine for Kaleido Solenoid */
(function (global) {
  'use strict';

  /**
   * Procedural Web Audio synthesizer for SFX and ambient space music.
   */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.musicEnabled = true;
      this.musicRunning = false;
      this.musicInterval = null;
      this.musicNodes = [];
      this.stepIndex = 0;
    }

    /** Lazily initializes or resumes the AudioContext on user gesture. */
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    /** Returns true when both SFX and music are disabled. */
    isMuted() {
      return !this.sfxEnabled && !this.musicEnabled;
    }

    setSfx(enabled) {
      this.sfxEnabled = Boolean(enabled);
    }

    setMusic(enabled) {
      this.musicEnabled = Boolean(enabled);
      if (this.musicEnabled) {
        this.startMusic();
      } else {
        this.stopMusic();
      }
    }

    /**
     * Plays a synthesized oscillator tone with optional frequency sweep.
     * @param {number} freq - Starting frequency in Hz.
     * @param {number} duration - Duration in seconds.
     * @param {OscillatorType} [type='sine'] - Oscillator waveform.
     * @param {number} [gainVal=0.14] - Peak gain level.
     * @param {number|null} [freqEnd=null] - Target frequency for exponential ramp.
     * @param {number} [delay=0] - Start delay in seconds.
     */
    _playTone(freq, duration, type = 'sine', gainVal = 0.14, freqEnd = null, delay = 0) {
      if (!this.sfxEnabled) return;
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playPulse() {
      this._playTone(220, 0.22, 'triangle', 0.18, 660);
      this._playTone(440, 0.18, 'sine', 0.10, 880, 0.02);
    }

    playShardMove() {
      this._playTone(360, 0.06, 'sine', 0.06, 420);
    }

    playShardSelect() {
      this._playTone(520, 0.08, 'triangle', 0.09, 680);
    }

    playBounce() {
      this._playTone(740, 0.12, 'sine', 0.12, 980);
    }

    playLockSuccess(comboIndex = 0) {
      const base = 440 * Math.pow(1.12246, Math.min(comboIndex, 8));
      this._playTone(base, 0.18, 'triangle', 0.16);
      this._playTone(base * 1.5, 0.25, 'sine', 0.14, null, 0.07);
    }

    playError() {
      this._playTone(170, 0.24, 'sawtooth', 0.13, 95);
      this._playTone(130, 0.26, 'square', 0.08, 70, 0.05);
    }

    playTideShift(isFlood) {
      if (isFlood) {
        this._playTone(280, 0.35, 'sine', 0.10, 420);
      } else {
        this._playTone(420, 0.35, 'sine', 0.10, 260);
      }
    }

    playLevelComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this._playTone(n, 0.28, 'triangle', 0.15, null, i * 0.09);
      });
    }

    playGameOver() {
      const notes = [349.23, 311.13, 261.63, 196.0];
      notes.forEach((n, i) => {
        this._playTone(n, 0.3, 'sawtooth', 0.10, null, i * 0.12);
      });
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((n, i) => {
        this._playTone(n, 0.45, 'triangle', 0.16, null, i * 0.11);
      });
    }

    /** Starts the procedural ambient cosmic synth pad loop. */
    startMusic() {
      if (!this.musicEnabled || this.musicRunning) return;
      this.init();
      if (!this.ctx) return;

      this.musicRunning = true;
      const scale = [130.81, 155.56, 174.61, 196.00, 233.08, 261.63, 311.13, 392.00];

      const scheduleNote = () => {
        if (!this.musicRunning || !this.musicEnabled || !this.ctx) return;
        if (this.ctx.state === 'suspended') return;

        const now = this.ctx.currentTime;
        const note = scale[(this.stepIndex * 3 + (this.stepIndex % 2)) % scale.length];
        this.stepIndex++;

        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(note, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(650, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.035, now + 0.6);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 2.5);
      };

      scheduleNote();
      this.musicInterval = setInterval(scheduleNote, 1800);
    }

    /** Stops the procedural ambient music loop. */
    stopMusic() {
      this.musicRunning = false;
      if (this.musicInterval) {
        clearInterval(this.musicInterval);
        this.musicInterval = null;
      }
    }
  }

  global.KaleidoAudio = new SoundEngine();
})(window);
