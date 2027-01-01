import { LookPicker } from "./LookPicker";
import { ThemeTabs } from "./ThemeTabs";
import { BackgroundSettings } from "./BackgroundSettings";

type LookPageProps = {
  theme: string | undefined;
  setTheme: (theme: string) => void;
};

export function LookPage({ theme, setTheme }: LookPageProps) {
  return (
    <>
      <ThemeTabs theme={theme} onPick={setTheme} />
      <BackgroundSettings />
      <LookPicker />
    </>
  );
}
