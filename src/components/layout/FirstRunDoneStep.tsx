import { HINT, LABEL } from "./settings-constants";

type FirstRunDoneStepProps = {
  look: string;
  theme: string;
  hand: string;
  pushOn: boolean;
};

export function FirstRunDoneStep({ look, theme, hand, pushOn }: FirstRunDoneStepProps) {
  const rows = [
    ["look", look],
    ["theme", theme],
    ["hand", hand],
    ["push", pushOn ? "on for this device" : "off"],
  ];
  return (
    <div className="flex flex-col gap-3" role="status">
      <div className="flex flex-col gap-1">
        <h2 className={LABEL}>you&apos;re all set</h2>
        <p className={HINT}>these are your starting choices. change any of them later.</p>
      </div>
      <dl className="rounded-control border-border divide-border divide-y border">
        {rows.map(([name, value]) => (
          <div key={name} className="font-ui flex justify-between gap-3 px-3 py-2 text-xs">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="text-foreground text-right">{value}</dd>
          </div>
        ))}
      </dl>
      <p className={`${HINT} max-sm:hidden`}>
        more settings: open your menu at the top right, then tweaks.
      </p>
    </div>
  );
}
