"use client";

import { useRef, useState, type CSSProperties } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CloseButton } from "@/components/ui/CloseButton";
import { notify } from "@/components/ui/notify";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { queueMutation } from "@/hooks/useSync";
import { ITEM_STATUS, ADD_DATE_CUSTOM } from "@/constants";
import { newItemId } from "@/lib/items/item-id";
import { findTitleDate } from "@/lib/items/title-date";
import { dueLabel } from "@/lib/items/due-label";
import { dueClock } from "@/lib/format-date";
import { buildDeadline, defaultTimeFor, itemDeadline } from "@/lib/time";
import { addDateChips, tomorrowDay } from "@/lib/items/add-dates";
import { useUIStore } from "@/store/ui";
import { SimpleDateChips, type CustomDate } from "./SimpleDateChips";

type SimpleAddSheetProps = {
  bucketId: number;
  bucketName: string;
  defaultDeadline: string;
  defaultStatus: string;
  onExit: () => void;
};

function dateText(deadline: string) {
  const [year = 0, month = 1, date = 1] = deadline.split("-").map(Number);
  const due = deadline.includes("T")
    ? itemDeadline(new Date(deadline), null)
    : { at: new Date(year, month - 1, date), allDay: true };
  const { state } = dueLabel(due, ITEM_STATUS.active);
  return due.allDay ? state : `${state} · ${dueClock(due.at)}`;
}

export function SimpleAddSheet({
  bucketId,
  bucketName,
  defaultDeadline,
  defaultStatus,
  onExit,
}: SimpleAddSheetProps) {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const saving = useRef(false);
  const markAdded = useUIStore((s) => s.markAdded);
  const keyboardInset = useKeyboardInset();
  const [keepWords, setKeepWords] = useState(false);
  const [chips] = useState(() => addDateChips());
  const [choice, setChoice] = useState<string | null>(null);
  const [custom, setCustom] = useState<CustomDate>(() => {
    const date = tomorrowDay();
    return { date, time: defaultTimeFor(date) };
  });
  const blank = !text.trim();
  const chosen =
    choice === ADD_DATE_CUSTOM
      ? buildDeadline(custom.date, custom.time.hour, custom.time.min, custom.time.ampm)
      : (chips.find((chip) => chip.id === choice)?.deadline ?? "");
  const typed = choice === null && !keepWords ? findTitleDate(text.trim()) : null;
  const deadline = chosen || typed?.deadline || "";

  async function add() {
    const title = text.trim();
    if (!title || saving.current) return;
    saving.current = true;
    const id = newItemId();
    try {
      await queueMutation({
        type: "item.create",
        id,
        bucketId,
        title: typed?.title ?? title,
        deadline: deadline || defaultDeadline || null,
        status: defaultStatus,
      });
      markAdded(id);
      notify.info(`added ${typed?.title ?? title}${deadline ? `, due ${dateText(deadline)}` : ""}`);
      onExit();
    } catch {
      notify.error("couldn't keep the item on this device");
    } finally {
      saving.current = false;
    }
  }

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onExit()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            inputRef.current?.focus();
          }}
          style={{ "--keyboard-inset": `${keyboardInset}px` } as CSSProperties}
          className="bg-background fixed inset-x-0 top-0 bottom-(--keyboard-inset) z-50 flex flex-col outline-none"
        >
          <div className="max-w-column mx-auto flex min-h-0 w-full flex-1 flex-col gap-4 px-5 pt-5 pb-5">
            <div className="flex items-center justify-between gap-3">
              <Dialog.Title className="text-muted-foreground font-ui truncate text-base font-normal">
                add to {bucketName}
              </Dialog.Title>
              <CloseButton onClick={onExit} />
            </div>
            <textarea
              ref={inputRef}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setKeepWords(false);
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing)
                  return;
                event.preventDefault();
                void add();
              }}
              enterKeyHint="done"
              aria-label="new item"
              placeholder="what needs doing?"
              className="border-primary placeholder:text-muted-foreground min-h-0 flex-1 resize-none border-b-4 bg-transparent pb-3 text-3xl leading-snug outline-none"
            />
            <SimpleDateChips
              chips={chips}
              choice={choice}
              onChoice={setChoice}
              custom={custom}
              onCustom={setCustom}
            />
            {deadline ? (
              <div className="flex min-h-14 items-center gap-1 text-lg">
                <span role="status">due {dateText(deadline)}</span>
                <button
                  type="button"
                  onClick={() => (choice === null ? setKeepWords(true) : setChoice(null))}
                  aria-label="don't set a date"
                  className="text-muted-foreground flex size-14 items-center justify-center text-2xl"
                >
                  ×
                </button>
              </div>
            ) : (
              <p className="text-muted-foreground font-ui min-h-14 text-lg">
                or type it in words, like tomorrow 5pm
              </p>
            )}
            <button
              type="button"
              onClick={() => void add()}
              disabled={blank}
              className="bg-primary text-primary-foreground font-ui min-h-18 w-full shrink-0 rounded-2xl text-2xl font-bold transition-opacity hover:opacity-85 disabled:opacity-40"
            >
              add
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
