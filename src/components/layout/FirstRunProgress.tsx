type FirstRunProgressProps = {
  step: number;
  total: number;
};

// The step list shows where you are; this says it to a screen reader
export function FirstRunProgress({ step, total }: FirstRunProgressProps) {
  const shown = Math.min(step, total);
  return (
    <div
      role="progressbar"
      aria-label="setup progress"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={shown}
      aria-valuetext={step > total ? "all set" : `step ${shown} of ${total}`}
      className="sr-only"
    />
  );
}
