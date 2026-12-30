// How far a pull goes before letting go finishes it, and how fast a shorter one has to be
const FAR_ENOUGH = 32;
const FLICK = 150;
// Turning back this fast takes it back, however far it went
const TURNED_BACK = -100;

// Both counted in the direction that opens or closes the panel
export function finishesPull(moved: number, speed: number): boolean {
  "worklet";
  if (speed < TURNED_BACK) return false;
  return moved >= FAR_ENOUGH || (moved > 0 && speed >= FLICK);
}
