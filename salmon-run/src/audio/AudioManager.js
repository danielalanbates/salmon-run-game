// Retro 8-bit/16-bit style audio manager using Web Audio API
// Creates chiptune-style sound effects and music procedurally

class AudioManager {
  constructor() {
    this.ctx = null
    this.masterGain = null
    this.musicGain = null
    this.sfxGain = null
    this.initialized = false
    this.musicPlaying = false
    this.currentNoteIndex = 0
    this.musicInterval = null
    this.muted = false
  }

  init() {
    if (this.initialized) return

    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)()

      // Master gain
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0.3
      this.masterGain.connect(this.ctx.destination)

      // Separate gains for music and SFX
      this.musicGain = this.ctx.createGain()
      this.musicGain.gain.value = 0.4
      this.musicGain.connect(this.masterGain)

      this.sfxGain = this.ctx.createGain()
      this.sfxGain.gain.value = 0.6
      this.sfxGain.connect(this.masterGain)

      this.initialized = true
    } catch (e) {
      console.warn('Web Audio API not supported:', e)
    }
  }

  resume() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume()
      }
      // Also check if context is closed and reinitialize
      if (this.ctx.state === 'closed') {
        this.initialized = false
        this.init()
      }
    }
  }

  setMuted(muted) {
    this.muted = muted
    if (this.masterGain) {
      this.masterGain.gain.value = muted ? 0 : 0.3
    }
  }

  // Create an oscillator with envelope
  createTone(frequency, type, duration, gainNode, attack = 0.01, decay = 0.1, sustain = 0.3, release = 0.1) {
    if (!this.initialized || this.muted) return

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = type
    osc.frequency.value = frequency

    const now = this.ctx.currentTime

    // ADSR envelope
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(1, now + attack)
    gain.gain.linearRampToValueAtTime(sustain, now + attack + decay)
    gain.gain.setValueAtTime(sustain, now + duration - release)
    gain.gain.linearRampToValueAtTime(0, now + duration)

    osc.connect(gain)
    gain.connect(gainNode)

    osc.start(now)
    osc.stop(now + duration)

    return osc
  }

  // Create noise for percussion/splash effects
  createNoise(duration, gainNode, highpass = 1000) {
    if (!this.initialized || this.muted) return

    const bufferSize = this.ctx.sampleRate * duration
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1
    }

    const noise = this.ctx.createBufferSource()
    noise.buffer = buffer

    const filter = this.ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = highpass

    const gain = this.ctx.createGain()
    const now = this.ctx.currentTime
    gain.gain.setValueAtTime(0.3, now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration)

    noise.connect(filter)
    filter.connect(gain)
    gain.connect(gainNode)

    noise.start(now)
    noise.stop(now + duration)
  }

  // === SOUND EFFECTS ===

  // Splash/swim sound
  playSplash() {
    if (!this.initialized) return
    this.createNoise(0.15, this.sfxGain, 2000)
    this.createTone(200, 'sine', 0.1, this.sfxGain, 0.01, 0.05, 0.2, 0.04)
  }

  // Surge/boost sound
  playSurge() {
    if (!this.initialized) return
    const now = this.ctx.currentTime

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(150, now)
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.15)

    gain.gain.setValueAtTime(0.3, now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2)

    osc.connect(gain)
    gain.connect(this.sfxGain)

    osc.start(now)
    osc.stop(now + 0.2)

    // Add a bit of noise for water effect
    this.createNoise(0.1, this.sfxGain, 3000)
  }

  // Collect fish/powerup
  playCollect() {
    if (!this.initialized) return

    // Happy ascending arpeggio
    const notes = [523, 659, 784, 1047] // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.createTone(freq, 'square', 0.1, this.sfxGain, 0.01, 0.02, 0.4, 0.05)
      }, i * 50)
    })
  }

  // Power up collected
  playPowerUp() {
    if (!this.initialized) return

    // Triumphant sound
    const notes = [392, 494, 587, 784] // G4, B4, D5, G5
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.createTone(freq, 'square', 0.15, this.sfxGain, 0.01, 0.03, 0.5, 0.08)
        this.createTone(freq * 1.5, 'triangle', 0.15, this.sfxGain, 0.01, 0.03, 0.3, 0.08)
      }, i * 60)
    })
  }

  // Hit by obstacle (non-lethal)
  playHit() {
    if (!this.initialized) return

    const now = this.ctx.currentTime

    // Descending buzz
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = 'square'
    osc.frequency.setValueAtTime(200, now)
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.2)

    gain.gain.setValueAtTime(0.4, now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25)

    osc.connect(gain)
    gain.connect(this.sfxGain)

    osc.start(now)
    osc.stop(now + 0.25)

    // Impact noise
    this.createNoise(0.1, this.sfxGain, 500)
  }

  // Game over (lethal hit)
  playGameOver() {
    if (!this.initialized) return

    // Sad descending notes
    const notes = [392, 349, 330, 262] // G4, F4, E4, C4
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.createTone(freq, 'square', 0.3, this.sfxGain, 0.01, 0.1, 0.4, 0.15)
        this.createTone(freq / 2, 'triangle', 0.35, this.sfxGain, 0.01, 0.1, 0.3, 0.2)
      }, i * 150)
    })

    // Dramatic noise
    setTimeout(() => {
      this.createNoise(0.4, this.sfxGain, 300)
    }, 100)
  }

  // Eagle screech
  playEagleScreech() {
    if (!this.initialized) return

    const now = this.ctx.currentTime

    // High pitched screech with vibrato
    const osc = this.ctx.createOscillator()
    const vibrato = this.ctx.createOscillator()
    const vibratoGain = this.ctx.createGain()
    const gain = this.ctx.createGain()

    vibrato.frequency.value = 30
    vibratoGain.gain.value = 50

    vibrato.connect(vibratoGain)
    vibratoGain.connect(osc.frequency)

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(800, now)
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1)
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.4)

    gain.gain.setValueAtTime(0.2, now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5)

    osc.connect(gain)
    gain.connect(this.sfxGain)

    vibrato.start(now)
    osc.start(now)
    vibrato.stop(now + 0.5)
    osc.stop(now + 0.5)
  }

  // Bear growl
  playBearGrowl() {
    if (!this.initialized) return

    const now = this.ctx.currentTime

    // Low rumbling growl
    const osc = this.ctx.createOscillator()
    const osc2 = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(80, now)
    osc.frequency.linearRampToValueAtTime(60, now + 0.3)

    osc2.type = 'square'
    osc2.frequency.setValueAtTime(90, now)
    osc2.frequency.linearRampToValueAtTime(50, now + 0.3)

    gain.gain.setValueAtTime(0.25, now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4)

    osc.connect(gain)
    osc2.connect(gain)
    gain.connect(this.sfxGain)

    osc.start(now)
    osc2.start(now)
    osc.stop(now + 0.4)
    osc2.stop(now + 0.4)

    // Add some noise for texture
    this.createNoise(0.3, this.sfxGain, 200)
  }

  // Menu select
  playSelect() {
    if (!this.initialized) return
    this.createTone(880, 'square', 0.08, this.sfxGain, 0.01, 0.02, 0.5, 0.03)
    setTimeout(() => {
      this.createTone(1100, 'square', 0.1, this.sfxGain, 0.01, 0.02, 0.5, 0.05)
    }, 50)
  }

  // Combo increase
  playCombo() {
    if (!this.initialized) return
    const freq = 600 + Math.random() * 200
    this.createTone(freq, 'square', 0.1, this.sfxGain, 0.01, 0.02, 0.6, 0.05)
    this.createTone(freq * 1.25, 'triangle', 0.12, this.sfxGain, 0.02, 0.03, 0.4, 0.05)
  }

  // === BACKGROUND MUSIC ===

  // Playful chiptune melody
  startMusic() {
    if (!this.initialized) return

    // Stop any existing music first
    this.stopMusic()

    // Make sure audio context is running
    this.resume()

    this.musicPlaying = true
    this.currentNoteIndex = 0

    // Main melody notes (pentatonic scale, upbeat feel)
    const melody = [
      { note: 392, dur: 0.15 },  // G4
      { note: 440, dur: 0.15 },  // A4
      { note: 523, dur: 0.15 },  // C5
      { note: 587, dur: 0.15 },  // D5
      { note: 523, dur: 0.15 },  // C5
      { note: 440, dur: 0.15 },  // A4
      { note: 392, dur: 0.3 },   // G4
      { note: 0, dur: 0.15 },    // rest

      { note: 523, dur: 0.15 },  // C5
      { note: 587, dur: 0.15 },  // D5
      { note: 659, dur: 0.15 },  // E5
      { note: 587, dur: 0.15 },  // D5
      { note: 523, dur: 0.15 },  // C5
      { note: 440, dur: 0.15 },  // A4
      { note: 523, dur: 0.3 },   // C5
      { note: 0, dur: 0.15 },    // rest

      { note: 659, dur: 0.15 },  // E5
      { note: 587, dur: 0.15 },  // D5
      { note: 523, dur: 0.15 },  // C5
      { note: 587, dur: 0.15 },  // D5
      { note: 659, dur: 0.3 },   // E5
      { note: 784, dur: 0.3 },   // G5
      { note: 659, dur: 0.15 },  // E5
      { note: 0, dur: 0.15 },    // rest

      { note: 523, dur: 0.15 },  // C5
      { note: 440, dur: 0.15 },  // A4
      { note: 392, dur: 0.15 },  // G4
      { note: 440, dur: 0.15 },  // A4
      { note: 523, dur: 0.3 },   // C5
      { note: 392, dur: 0.3 },   // G4
      { note: 0, dur: 0.3 },     // rest
    ]

    // Bass line
    const bass = [
      196, 196, 220, 220, 262, 262, 220, 220,  // G3, A3, C4, A3
      262, 262, 294, 294, 262, 262, 220, 220,  // C4, D4, C4, A3
      330, 330, 294, 294, 262, 262, 294, 294,  // E4, D4, C4, D4
      262, 262, 220, 220, 196, 196, 196, 196,  // C4, A3, G3, G3
    ]

    let melodyIndex = 0
    let bassIndex = 0
    let beatCount = 0
    const bpm = 140
    const beatDuration = 60 / bpm

    const playBeat = () => {
      if (!this.musicPlaying) return

      // Play melody
      const note = melody[melodyIndex]
      if (note.note > 0) {
        this.createTone(note.note, 'square', note.dur * 0.9, this.musicGain, 0.01, 0.05, 0.3, 0.05)
        // Add harmony on some notes
        if (beatCount % 4 === 0) {
          this.createTone(note.note * 0.75, 'triangle', note.dur * 0.9, this.musicGain, 0.02, 0.05, 0.2, 0.05)
        }
      }

      // Play bass on every other beat
      if (beatCount % 2 === 0) {
        this.createTone(bass[bassIndex], 'triangle', beatDuration * 1.5, this.musicGain, 0.01, 0.1, 0.25, 0.1)
        bassIndex = (bassIndex + 1) % bass.length
      }

      // Simple percussion
      if (beatCount % 4 === 0) {
        // Kick-like sound
        const kick = this.ctx.createOscillator()
        const kickGain = this.ctx.createGain()
        kick.type = 'sine'
        kick.frequency.setValueAtTime(150, this.ctx.currentTime)
        kick.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.1)
        kickGain.gain.setValueAtTime(0.3, this.ctx.currentTime)
        kickGain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15)
        kick.connect(kickGain)
        kickGain.connect(this.musicGain)
        kick.start()
        kick.stop(this.ctx.currentTime + 0.15)
      }
      if (beatCount % 4 === 2) {
        // Hi-hat like sound
        this.createNoise(0.05, this.musicGain, 8000)
      }

      beatCount++
      melodyIndex = (melodyIndex + 1) % melody.length
    }

    // Start the music loop
    playBeat()
    this.musicInterval = setInterval(playBeat, beatDuration * 1000)
  }

  stopMusic() {
    this.musicPlaying = false
    if (this.musicInterval) {
      clearInterval(this.musicInterval)
      this.musicInterval = null
    }
    this.currentNoteIndex = 0
  }

  // Pause music (for game over, etc)
  pauseMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval)
      this.musicInterval = null
    }
  }

  // Resume music
  resumeMusic() {
    if (this.musicPlaying && !this.musicInterval) {
      this.startMusic()
    }
  }
}

// Singleton instance
export const audioManager = new AudioManager()
