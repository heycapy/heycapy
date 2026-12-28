// WCAG AA for normal text
export const MIN_CONTRAST = 4.5;
// Enough to see where a surface ends on the one under it
export const MIN_SURFACE_CONTRAST = 1.12;
const STEP = 0.02;

const channels = (hex: string): number[] =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

function luminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = channels(hex).map((value) => {
    const part = value / 255;
    return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrast(a: string, b: string): number {
  const [first, second] = [luminance(a), luminance(b)];
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

// `amount` of a colour, from 0 to 1, over another
export function mix(color: string, base: string, amount: number): string {
  const under = channels(base);
  const mixed = channels(color).map((value, index) =>
    Math.round(value * amount + (under[index] ?? 0) * (1 - amount))
      .toString(16)
      .padStart(2, "0")
  );
  return `#${mixed.join("")}`;
}

// The colour itself where it stands out from every surface, or with as little of `toward` as it takes
export function readable(
  color: string,
  toward: string,
  surfaces: string[],
  least = MIN_CONTRAST
): string {
  for (let amount = 0; amount < 1; amount += STEP) {
    const candidate = mix(toward, color, amount);
    if (surfaces.every((surface) => contrast(candidate, surface) >= least)) return candidate;
  }
  return toward;
}
