import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { MOBILE_MEDIA_QUERY } from "@/constants";
import { ITEM_TITLE_MAX_LENGTH } from "@heycapy/core/items/constants";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  findHashToken,
  hashOptions,
  type HashDetail,
  type HashOption,
} from "@/lib/items/hash-token";
import {
  findMention,
  mentionOptions,
  removeMention,
  type MentionMember,
  type MentionOption,
} from "@/lib/items/mention";
import { cn } from "@/lib/utils";
import { HASH_LIST_MAX_PX, HASH_LIST_ROW_PX } from "./constants";
import { EditorDrawer } from "./EditorDrawer";
import { HashList, hashOptionId } from "./HashList";
import { MentionList } from "./MentionList";

export type HashPicker = {
  date: string;
  details: HashDetail[];
  onPick: (option: HashOption) => void;
};

type InlineTitleProps = {
  value: string;
  // The heading of the side panel instead of a row in the list
  large?: boolean;
  placeholder?: string;
  autoFocus: boolean;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  mention?: { members: MentionMember[]; onPick: (userId: number | null) => void };
  hash?: HashPicker;
  onChange: (value: string) => void;
  onEnter: () => void;
};

export function InlineTitle({
  value,
  large = false,
  placeholder,
  autoFocus,
  inputRef: ref,
  mention,
  hash,
  onChange,
  onEnter,
}: InlineTitleProps) {
  const listId = useId();
  const caretAfterPick = useRef<number | null>(null);
  const [caret, setCaret] = useState(0);
  const [highlighted, setHighlighted] = useState(0);
  const [closedOn, setClosedOn] = useState<string | null>(null);
  const [closedHash, setClosedHash] = useState<number | null>(null);
  const [composing, setComposing] = useState(false);
  const [above, setAbove] = useState(false);
  const phone = useMediaQuery(MOBILE_MEDIA_QUERY);

  const found = mention ? findMention(value, caret) : null;
  const options = found && mention ? mentionOptions(mention.members, found.query) : [];
  const listOpen = found !== null && options.length > 0 && closedOn !== value;

  const foundHash = hash ? findHashToken(value, caret, composing) : null;
  const hashMatches =
    foundHash && hash
      ? hashOptions(foundHash.query, { now: new Date(), date: hash.date, details: hash.details })
      : [];
  // On a phone the strip already offers the days and times, so a bare # lists only the details
  const hashItems =
    phone && foundHash?.query === ""
      ? hashMatches.filter((option) => option.kind === "detail")
      : hashMatches;
  const hashOpen = foundHash !== null && hashItems.length > 0 && closedHash !== foundHash.start;

  const count = hashOpen ? hashItems.length : listOpen ? options.length : 0;
  const active = Math.min(highlighted, Math.max(count - 1, 0));

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !autoFocus) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
    setCaret(el.value.length);
  }, [autoFocus, ref]);

  // Near the bottom of the screen the list opens above the title, so it isn't off-screen
  useLayoutEffect(() => {
    const el = ref.current;
    if (!hashOpen || !el || phone) return;
    const rect = el.getBoundingClientRect();
    const needed = Math.min(hashItems.length * HASH_LIST_ROW_PX + 16, HASH_LIST_MAX_PX);
    const below = window.innerHeight - rect.bottom;
    setAbove(below < needed && rect.top > below);
  }, [hashOpen, hashItems.length, phone, ref]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
    if (caretAfterPick.current === null) return;
    el.setSelectionRange(caretAfterPick.current, caretAfterPick.current);
    caretAfterPick.current = null;
  }, [value, ref]);

  function pick(option: MentionOption) {
    if (!found || !mention) return;
    const next = removeMention(value, found);
    caretAfterPick.current = next.caret;
    setCaret(next.caret);
    onChange(next.text);
    mention.onPick(option.userId);
  }

  function pickHash(option: HashOption) {
    if (!foundHash || !hash) return;
    const next = removeMention(value, foundHash);
    caretAfterPick.current = next.caret;
    setCaret(next.caret);
    onChange(next.text);
    hash.onPick(option);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.nativeEvent.isComposing) return;
    if (count > 0) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const step = e.key === "ArrowDown" ? 1 : -1;
        setHighlighted((active + step + count) % count);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        if (hashOpen) pickHash(hashItems[active]);
        else pick(options[active]);
        return;
      }
      if (e.key === "Escape") {
        e.stopPropagation();
        if (hashOpen && foundHash) setClosedHash(foundHash.start);
        else setClosedOn(value);
        return;
      }
    }
    if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    onEnter();
  }

  return (
    <div className="relative">
      <textarea
        ref={ref}
        rows={1}
        value={value}
        placeholder={placeholder}
        maxLength={ITEM_TITLE_MAX_LENGTH}
        aria-label="title"
        role={hash ? "combobox" : undefined}
        aria-expanded={hash ? hashOpen : undefined}
        aria-controls={hashOpen ? listId : undefined}
        aria-activedescendant={hashOpen ? hashOptionId(listId, active) : undefined}
        aria-autocomplete={hash ? "list" : undefined}
        onChange={(e) => {
          onChange(e.target.value);
          setCaret(e.target.selectionStart);
          setHighlighted(0);
          if (!findHashToken(e.target.value, e.target.selectionStart)) setClosedHash(null);
        }}
        onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={() => setComposing(false)}
        onKeyDown={onKeyDown}
        className={cn(
          "block max-h-[4lh] w-full resize-none bg-transparent p-0 outline-none",
          large
            ? "font-ui placeholder:text-muted-foreground/60 text-xl font-semibold"
            : "text-base sm:text-sm"
        )}
      />
      {listOpen && (
        <div className="pt-2">
          <MentionList
            options={options}
            highlighted={active}
            onPick={pick}
            onHover={setHighlighted}
          />
        </div>
      )}
      {hashOpen && (
        <HashListPlacement phone={phone} above={above}>
          <HashList
            id={listId}
            options={hashItems}
            highlighted={active}
            bare={phone}
            onPick={pickHash}
            onHover={setHighlighted}
          />
        </HashListPlacement>
      )}
    </div>
  );
}

type HashListPlacementProps = { phone: boolean; above: boolean; children: ReactNode };

function HashListPlacement({ phone, above, children }: HashListPlacementProps) {
  if (phone) return <EditorDrawer label="details">{children}</EditorDrawer>;
  return (
    <div className={above ? "absolute inset-x-0 bottom-full z-20 pb-2" : "pt-2"}>{children}</div>
  );
}
