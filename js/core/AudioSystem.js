/**
 * AudioSystem.js
 * Comprehensive audio engine using Web Audio API for procedural sound effects
 * and ambient atmospheric loops, with optional hooks to load custom audio assets.
 */

export class AudioSystem {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.sfxGain = null;
        this.ambientGain = null;
        this.isMuted = false;
        this.isInitialized = false;
        this.ambientNodes = [];
        
        // Custom asset cache in case assets are loaded from disk/URL
        this.customClips = new Map();
    }

    init() {
        if (this.isInitialized) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();

            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
            this.masterGain.connect(this.ctx.destination);

            this.sfxGain = this.ctx.createGain();
            this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
            this.sfxGain.connect(this.masterGain);

            this.ambientGain = this.ctx.createGain();
            this.ambientGain.gain.setValueAtTime(0.4, this.ctx.currentTime);
            this.ambientGain.connect(this.masterGain);

            this.isInitialized = true;
            this.startChamberAmbience();
        } catch (e) {
            console.warn('Web Audio API not supported or blocked:', e);
        }
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    setMuted(muted) {
        this.isMuted = muted;
        if (this.masterGain) {
            this.masterGain.gain.setValueAtTime(muted ? 0 : 0.7, this.ctx.currentTime);
        }
    }

    toggleMute() {
        this.setMuted(!this.isMuted);
        return this.isMuted;
    }

    /**
     * Start continuous atmospheric ambience: deep stone room resonance + faint wind draft
     */
    startChamberAmbience() {
        if (!this.ctx || this.ambientNodes.length > 0) return;

        // Sub-bass resonant drone (60Hz & 90Hz)
        const osc1 = this.ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(55, this.ctx.currentTime); // A1 note

        const osc2 = this.ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(82.4, this.ctx.currentTime); // E2 fifth

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(140, this.ctx.currentTime);

        const droneGain = this.ctx.createGain();
        droneGain.gain.setValueAtTime(0.12, this.ctx.currentTime);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(droneGain);
        droneGain.connect(this.ambientGain);

        osc1.start();
        osc2.start();

        // Subtle wind/draft noise
        const bufferSize = this.ctx.sampleRate * 3;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            output[i] = (lastOut + (0.02 * white)) / 1.02; // Brown noise approximation
            lastOut = output[i];
            output[i] *= 3.5;
        }

        const noiseNode = this.ctx.createBufferSource();
        noiseNode.buffer = noiseBuffer;
        noiseNode.loop = true;

        const windFilter = this.ctx.createBiquadFilter();
        windFilter.type = 'bandpass';
        windFilter.frequency.setValueAtTime(280, this.ctx.currentTime);
        windFilter.Q.setValueAtTime(1.5, this.ctx.currentTime);

        // LFO to slowly swell the wind volume
        const lfo = this.ctx.createOscillator();
        lfo.frequency.setValueAtTime(0.1, this.ctx.currentTime);
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(0.04, this.ctx.currentTime);

        const windGain = this.ctx.createGain();
        windGain.gain.setValueAtTime(0.06, this.ctx.currentTime);

        lfo.connect(lfoGain);
        lfoGain.connect(windGain.gain);

        noiseNode.connect(windFilter);
        windFilter.connect(windGain);
        windGain.connect(this.ambientGain);

        noiseNode.start();
        lfo.start();

        this.ambientNodes = [osc1, osc2, noiseNode, lfo];
    }

    /**
     * PROCEDURAL SOUND FX GENERATORS
     */

    // Footstep sound on cold flagstone
    playFootstep() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        const pitch = 65 + Math.random() * 25;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(pitch, t);
        osc.frequency.exponentialRampToValueAtTime(30, t + 0.08);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(350, t);

        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(t);
        osc.stop(t + 0.1);
    }

    // Metallic / brass item pickup chime
    playPickup() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const freqs = [880, 1320, 1760]; // Crisp harmonic brass shimmer

        freqs.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, t + idx * 0.03);

            gain.gain.setValueAtTime(0.2, t + idx * 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4 + idx * 0.03);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(t + idx * 0.03);
            osc.stop(t + 0.5);
        });
    }

    // Book slide out from shelf
    playBookSlide() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        const bufferSize = this.ctx.sampleRate * 0.3;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.4;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(450, t);
        filter.Q.setValueAtTime(2.0, t);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.25, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        noise.start(t);
    }

    // Wooden table drawer slide
    playDrawerSlide(isOpen = true) {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const duration = 0.55;

        // Wood friction noise
        const bufferSize = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.3;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isOpen ? 380 : 480, t);
        filter.frequency.linearRampToValueAtTime(isOpen ? 620 : 260, t + duration);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.01, t);
        gain.gain.linearRampToValueAtTime(0.35, t + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

        // Low thud at stop
        const thud = this.ctx.createOscillator();
        const thudGain = this.ctx.createGain();
        thud.frequency.setValueAtTime(70, t + duration * 0.85);
        thudGain.gain.setValueAtTime(0.2, t + duration * 0.85);
        thudGain.gain.exponentialRampToValueAtTime(0.001, t + duration + 0.08);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        thud.connect(thudGain);
        thudGain.connect(this.sfxGain);

        noise.start(t);
        thud.start(t + duration * 0.85);
        thud.stop(t + duration + 0.1);
    }

    // Lock unlocking / key turn
    playLockUnlock() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        // First click (key inserting / rotating)
        const click1 = this.ctx.createOscillator();
        const g1 = this.ctx.createGain();
        click1.type = 'square';
        click1.frequency.setValueAtTime(1200, t);
        click1.frequency.exponentialRampToValueAtTime(400, t + 0.04);
        g1.gain.setValueAtTime(0.3, t);
        g1.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

        // Heavy latch snap
        const click2 = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        click2.type = 'triangle';
        click2.frequency.setValueAtTime(320, t + 0.07);
        click2.frequency.exponentialRampToValueAtTime(110, t + 0.16);
        g2.gain.setValueAtTime(0.5, t + 0.07);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

        click1.connect(g1);
        g1.connect(this.sfxGain);
        click2.connect(g2);
        g2.connect(this.sfxGain);

        click1.start(t);
        click1.stop(t + 0.06);
        click2.start(t + 0.07);
        click2.stop(t + 0.25);
    }

    // Wall stone dial rotation ratchet
    playDialTurn() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(240, t);
        osc.frequency.exponentialRampToValueAtTime(90, t + 0.12);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(600, t);
        filter.Q.setValueAtTime(3.0, t);

        gain.gain.setValueAtTime(0.4, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(t);
        osc.stop(t + 0.15);
    }

    // Secret stone compartment sliding
    playSecretCompartment() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const duration = 1.2;

        const bufferSize = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1);
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(180, t);
        filter.frequency.linearRampToValueAtTime(320, t + 0.6);
        filter.frequency.linearRampToValueAtTime(150, t + duration);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.linearRampToValueAtTime(0.4, t + 0.2);
        gain.gain.linearRampToValueAtTime(0.001, t + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        noise.start(t);

        // Clank at end of travel
        setTimeout(() => {
            this.playLockUnlock();
        }, 1000);
    }

    // Keypad button beep (pitch changes slightly per key)
    playKeypadBeep(digit = 0) {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const baseFreq = 700 + (digit % 10) * 65;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, t);

        gain.gain.setValueAtTime(0.22, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(t);
        osc.stop(t + 0.09);
    }

    // Keypad success (correct code 472)
    playKeypadSuccess() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 arpeggio

        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t + idx * 0.1);

            gain.gain.setValueAtTime(0.28, t + idx * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.1 + 0.35);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(t + idx * 0.1);
            osc.stop(t + idx * 0.1 + 0.4);
        });
    }

    // Keypad incorrect code buzz
    playKeypadError() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        [140, 150].forEach(f => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f, t);

            gain.gain.setValueAtTime(0.25, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(t);
            osc.stop(t + 0.3);
        });
    }

    // General puzzle solved chime
    playPuzzleSolved() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const chords = [440, 554.37, 659.25, 880]; // A major triumphant chord

        chords.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t + idx * 0.05);

            gain.gain.setValueAtTime(0.24, t + idx * 0.05);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(t + idx * 0.05);
            osc.stop(t + 1.3);
        });
    }

    // Exit door creaking open
    playDoorOpen() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const duration = 1.4;

        // Slow frequency modulation creak
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, t);
        osc.frequency.linearRampToValueAtTime(260, t + duration);

        lfo.frequency.setValueAtTime(18, t);
        lfoGain.gain.setValueAtTime(35, t);

        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        gain.gain.setValueAtTime(0.05, t);
        gain.gain.linearRampToValueAtTime(0.25, t + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        lfo.start(t);
        osc.start(t);
        lfo.stop(t + duration);
        osc.stop(t + duration);
    }

    // Escape complete celebratory fanfare
    playEscapeComplete() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const sequence = [
            { f: 523.25, delay: 0.0, dur: 0.3 },  // C5
            { f: 659.25, delay: 0.25, dur: 0.3 }, // E5
            { f: 783.99, delay: 0.5, dur: 0.3 },  // G5
            { f: 1046.5, delay: 0.75, dur: 0.8 }, // C6
            { f: 1318.5, delay: 1.0, dur: 1.2 }   // E6
        ];

        sequence.forEach(item => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(item.f, t + item.delay);

            gain.gain.setValueAtTime(0.25, t + item.delay);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + item.delay + item.dur);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(t + item.delay);
            osc.stop(t + item.delay + item.dur + 0.1);
        });
    }

    // Button click / UI sound
    playClick() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, t);
        osc.frequency.exponentialRampToValueAtTime(200, t + 0.03);

        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(t);
        osc.stop(t + 0.05);
    }
}
