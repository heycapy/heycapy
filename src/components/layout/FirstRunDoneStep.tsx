import { HINT, LABEL } from "./settings-constants";

export function FirstRunDoneStep() {
  return (
    <div className="flex flex-col gap-3" role="status">
      <h2 className={LABEL}>you&apos;re all set</h2>
      <p className="text-foreground font-ui text-xs leading-relaxed">
        capy will tap you on the shoulder when something is due. you&apos;ve got this, one small
        thing at a time.
      </p>
      <p className={HINT}>
        want more settings? click on the top right, open your menu, then tweaks.
      </p>
    </div>
  );
}
