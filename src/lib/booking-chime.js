import chimeUrl from "@/assets/booking-chime.mp3";

let chime;

/** Unlock audio after the first user gesture (browser autoplay policy). */
export function armChime() {
  chime = new Audio(chimeUrl);
  chime.volume = 0;
  const started = chime.play();
  if (started) {
    started
      .then(() => {
        chime.pause();
        chime.currentTime = 0;
        chime.volume = 1;
      })
      .catch(() => {});
  }
}

export function playChime() {
  if (!chime) chime = new Audio(chimeUrl);
  chime.volume = 1;
  chime.currentTime = 0;
  chime.play().catch(() => {});
}
