// Retro Arcade Web Audio Synthesizer & Dynamic Speed Chiptune BGM
(function () {
  const NOTE_FREQS = {
    REST: 0,
    E2: 82.41, A2: 110.0, B2: 123.47, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, "G#3": 207.65, G3: 196.0,
    A3: 220.0, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, "G#4": 415.30, G4: 392.0,
    A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, "G#5": 830.61, G5: 783.99,
    A5: 880.0, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51
  };

  // Classic Korobeiniki (Type-A) melody: [note, beats, bassNote]
  const MELODY_SEQUENCE = [
    // Phrase A1
    ["E5", 1.0, "E3"], ["B4", 0.5, "E2"], ["C5", 0.5, "E3"], ["D5", 1.0, "E2"], ["C5", 0.5, "E3"], ["B4", 0.5, "E2"],
    ["A4", 1.0, "A2"], ["A4", 0.5, "A3"], ["C5", 0.5, "A2"], ["E5", 1.0, "A3"], ["D5", 0.5, "A2"], ["C5", 0.5, "A3"],
    ["B4", 1.5, "G#3"], ["C5", 0.5, "E3"], ["D5", 1.0, "G#3"], ["E5", 1.0, "E3"],
    ["C5", 1.0, "A2"], ["A4", 1.0, "A3"], ["A4", 1.0, "A2"], ["REST", 1.0, "E3"],

    // Phrase A2
    ["REST", 0.5, "D3"], ["D5", 1.0, "F3"], ["F5", 0.5, "A3"], ["A5", 1.0, "D3"], ["G5", 0.5, "F3"], ["F5", 0.5, "A3"],
    ["E5", 1.5, "C3"], ["C5", 0.5, "E3"], ["E5", 1.0, "G3"], ["D5", 0.5, "C3"], ["C5", 0.5, "E3"],
    ["B4", 1.0, "B2"], ["B4", 0.5, "E3"], ["C5", 0.5, "G#3"], ["D5", 1.0, "E3"], ["E5", 1.0, "G#3"],
    ["C5", 1.0, "A2"], ["A4", 1.0, "E3"], ["A4", 1.0, "A2"], ["REST", 1.0, "REST"],

    // Phrase B
    ["E5", 2.0, "A2"], ["C5", 2.0, "E3"],
    ["D5", 2.0, "G#3"], ["B4", 2.0, "E3"],
    ["C5", 2.0, "A2"], ["A4", 2.0, "E3"],
    ["G#4", 2.0, "E3"], ["B4", 1.0, "B2"], ["REST", 1.0, "E3"],
    ["E5", 2.0, "A2"], ["C5", 2.0, "E3"],
    ["D5", 2.0, "G#3"], ["B4", 2.0, "E3"],
    ["C5", 1.0, "A2"], ["E5", 1.0, "C3"], ["A5", 2.0, "E3"],
    ["G#5", 3.0, "E3"], ["REST", 1.0, "REST"]
  ];

  class ArcadeAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.bgmPlaying = false;
      this.tempoMultiplier = 1.0; // Scales dynamically with Level & Danger
      this.baseBpm = 144;
      this.noteIndex = 0;
      this.nextNoteTime = 0;
      this.schedulerId = null;
      this.masterGain = null;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.35;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    }

    toggleMute() {
      this.init();
      this.muted = !this.muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.35, this.ctx.currentTime, 0.02);
      }
      return this.muted;
    }

    setSpeedFactor(level, isDanger) {
      // Increases music tempo progressively as level goes up, plus an urgent boost in danger zone
      const levelBoost = Math.min(0.38, (level - 1) * 0.024);
      const dangerBoost = isDanger ? 0.14 : 0;
      this.tempoMultiplier = 1.0 + levelBoost + dangerBoost;
    }

    playTone(freq, duration, type = "square", volume = 0.25, startTimeOffset = 0, slideToFreq = null) {
      if (this.muted) return;
      this.init();
      if (!this.ctx || !this.masterGain) return;

      const start = this.ctx.currentTime + startTimeOffset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideToFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), start + duration);
      }

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(start);
      osc.stop(start + duration + 0.01);
    }

    // --- Arcade Sound Effects ---
    coin() {
      this.playTone(987.77, 0.08, "square", 0.35, 0);
      this.playTone(1318.51, 0.32, "square", 0.35, 0.08);
    }

    startJingle() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        this.playTone(f, 0.11, "square", 0.3, idx * 0.085);
      });
    }

    move() {
      this.playTone(260, 0.035, "square", 0.15);
    }

    softDrop() {
      this.playTone(190, 0.028, "triangle", 0.16);
    }

    rotate() {
      this.playTone(380, 0.065, "square", 0.22, 0, 620);
    }

    hold() {
      this.playTone(440, 0.05, "triangle", 0.24, 0);
      this.playTone(587.33, 0.07, "triangle", 0.24, 0.05);
    }

    lock() {
      this.playTone(155, 0.07, "triangle", 0.32, 0, 75);
    }

    hardDrop() {
      this.playTone(300, 0.09, "sawtooth", 0.32, 0, 68);
      this.playTone(120, 0.11, "triangle", 0.38, 0.02, 48);
    }

    clearLines(lines, combo = 0) {
      const pitchShift = Math.min(1.35, 1 + combo * 0.06);
      if (lines >= 4) {
        // Classic 4-line TETRIS arcade fanfare!
        const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1318.51];
        fanfare.forEach((f, i) => {
          this.playTone(f * pitchShift, i === 5 ? 0.28 : 0.085, "square", 0.34, i * 0.07);
        });
      } else {
        const arp = [440, 554.37, 659.25, 880];
        for (let i = 0; i < lines + 1; i++) {
          this.playTone(arp[i] * pitchShift, 0.09, "square", 0.28, i * 0.055);
        }
      }
    }

    levelUp() {
      const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
      notes.forEach((f, idx) => {
        this.playTone(f, 0.09, "square", 0.3, idx * 0.055);
      });
    }

    gameOver() {
      const notes = [440, 415.3, 392.0, 369.99, 349.23, 329.63, 220.0];
      notes.forEach((f, idx) => {
        this.playTone(f, idx === notes.length - 1 ? 0.45 : 0.13, "sawtooth", 0.28, idx * 0.12);
      });
    }

    // --- Dynamic Speed BGM Scheduler ---
    startBGM() {
      this.init();
      if (!this.ctx) return;
      this.stopBGM();
      this.bgmPlaying = true;
      this.noteIndex = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.08;
      this.schedulerId = setInterval(() => this._scheduleBGM(), 40);
    }

    pauseBGM() {
      this.bgmPlaying = false;
      if (this.schedulerId) {
        clearInterval(this.schedulerId);
        this.schedulerId = null;
      }
    }

    resumeBGM() {
      if (this.bgmPlaying || !this.ctx) return;
      this.bgmPlaying = true;
      this.nextNoteTime = this.ctx.currentTime + 0.05;
      this.schedulerId = setInterval(() => this._scheduleBGM(), 40);
    }

    stopBGM() {
      this.pauseBGM();
      this.noteIndex = 0;
    }

    _scheduleBGM() {
      if (!this.bgmPlaying || !this.ctx) return;
      const lookAhead = 0.14;
      while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
        const [leadNote, beats, bassNote] = MELODY_SEQUENCE[this.noteIndex];
        const effectiveBpm = this.baseBpm * this.tempoMultiplier;
        const secPerBeat = 60 / effectiveBpm;
        const duration = beats * secPerBeat;

        if (!this.muted && this.masterGain) {
          // Lead chiptune channel
          const leadFreq = NOTE_FREQS[leadNote] || 0;
          if (leadFreq > 0) {
            this._scheduleOsc(leadFreq, this.nextNoteTime, duration * 0.84, "square", 0.13);
          }
          // Arcade bass channel
          const bassFreq = NOTE_FREQS[bassNote] || 0;
          if (bassFreq > 0) {
            this._scheduleOsc(bassFreq, this.nextNoteTime, Math.min(duration * 0.72, 0.24), "triangle", 0.16);
          }
        }

        this.nextNoteTime += duration;
        this.noteIndex = (this.noteIndex + 1) % MELODY_SEQUENCE.length;
      }
    }

    _scheduleOsc(freq, startTime, duration, type, vol) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(vol, startTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.max(0.02, duration));

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(startTime);
      osc.stop(startTime + Math.max(0.025, duration) + 0.01);
    }
  }

  window.arcadeAudio = new ArcadeAudio();
})();
