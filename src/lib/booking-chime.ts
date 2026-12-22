import chimeUrl from "@/assets/booking-chime.mp3";

let chime: HTMLAudioElement | undefined;
let ring: HTMLAudioElement | undefined;
let ringing = false;

function ensureChime() {
  if (!chime) chime = new Audio(chimeUrl);
  return chime;
}

function ensureRing() {
  if (!ring) {
    ring = new Audio(chimeUrl);
    ring.loop = true;
  }
  return ring;
}

function unlock(audio: HTMLAudioElement) {
  audio.volume = 0;
  const started = audio.play();
  if (!started) return;
  started
    .then(() => {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 1;
    })
    .catch(() => {});
}

/** Unlock audio after the first user gesture (browser autoplay policy). */
export function armChime() {
  unlock(ensureChime());
  unlock(ensureRing());
}

export function playChime() {
  const audio = ensureChime();
  audio.loop = false;
  audio.volume = 1;
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

/** Repeating ringtone for a new reservation. Chat keeps the short chime. */
export function startRing() {
  const audio = ensureRing();
  audio.loop = true;
  audio.volume = 1;
  if (ringing && !audio.paused) return;
  ringing = true;
  audio.currentTime = 0;
  const started = audio.play();
  if (started)
    started.catch(() => {
      ringing = false;
    });
}

export function stopRing() {
  ringing = false;
  if (!ring) return;
  ring.pause();
  ring.currentTime = 0;
}
