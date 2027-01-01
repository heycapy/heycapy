import { TextButton, TextLink } from "@/components/ui/TextButton";
import { CHANGELOG_URL, RELEASES, RELEASES_SHOWN } from "@/lib/whats-new/constants";

type WhatsNewProps = {
  onShowGuide: () => void;
};

export function WhatsNew({ onShowGuide }: WhatsNewProps) {
  return (
    <>
      <div className="flex flex-col gap-5">
        {RELEASES.slice(0, RELEASES_SHOWN).map((release) => (
          <section
            key={release.version}
            aria-label={release.version}
            className="flex flex-col gap-3"
          >
            <h2 className="text-muted-foreground font-ui text-sm">{release.version}</h2>
            {release.notes.map((note) => (
              <div key={note.title} className="flex flex-col gap-1">
                <h3 className="text-foreground font-ui text-sm">{note.title}</h3>
                <p className="text-muted-foreground font-ui text-xs leading-snug">{note.text}</p>
                {note.showGuide && (
                  <TextButton onClick={onShowGuide} className="self-start">
                    show me
                  </TextButton>
                )}
              </div>
            ))}
          </section>
        ))}
      </div>
      <div className="border-foreground/10 flex items-center justify-between gap-3 border-t pt-3">
        <p className="text-muted-foreground font-ui text-xs leading-snug">
          older releases and every detail are on github
        </p>
        <TextLink href={CHANGELOG_URL} target="_blank" rel="noreferrer" className="shrink-0">
          all changes
        </TextLink>
      </div>
    </>
  );
}
