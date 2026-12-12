type AudioContextCtor = typeof AudioContext

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') {
    return null
  }
  const win = window as unknown as {
    AudioContext?: AudioContextCtor
    webkitAudioContext?: AudioContextCtor
  }
  return win.AudioContext ?? win.webkitAudioContext ?? null
}

let sharedCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  const Ctor = getAudioContextCtor()
  if (!Ctor) {
    return null
  }
  try {
    if (!sharedCtx) {
      sharedCtx = new Ctor()
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume()
    }
    return sharedCtx
  } catch {
    return null
  }
}

function playTone(
  frequencyHz: number,
  durationMs: number,
  startOffsetSec = 0,
  volume = 0.08,
): void {
  const ctx = getAudioContext()
  if (!ctx) {
    return
  }
  try {
    const now = ctx.currentTime + startOffsetSec
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(frequencyHz, now)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + durationMs / 1000 + 0.02)
  } catch {
    // Ignore audio errors on headless/restricted browsers
  }
}

export function playCountdownBeep(enabled = true): void {
  if (!enabled) {
    return
  }
  playTone(880, 65, 0, 0.07)
}

export function playSuccessChime(enabled = true): void {
  if (!enabled) {
    return
  }
  playTone(523.25, 110, 0, 0.07)
  playTone(659.25, 110, 0.09, 0.07)
  playTone(783.99, 180, 0.18, 0.08)
}

export function playStopTone(enabled = true): void {
  if (!enabled) {
    return
  }
  playTone(300, 100, 0, 0.08)
}
