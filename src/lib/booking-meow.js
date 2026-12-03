import meowUrl from "@/assets/booking-meow.wav";

let meow;

/** Unlock audio after the first user gesture (browser autoplay policy). */
export function armMeow() {
  meow = new Audio(meowUrl);
  meow.volume = 0;
  const started = meow.play();
  if (started) {
    started
      .then(() => {
        meow.pause();
        meow.currentTime = 0;
        meow.volume = 1;
      })
      .catch(() => {});
  }
}

export function playMeow() {
  if (!meow) meow = new Audio(meowUrl);
  meow.volume = 1;
  meow.currentTime = 0;
  meow.play().catch(() => {});
}
