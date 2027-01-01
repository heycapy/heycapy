import { useState, useTransition } from "react";
import { FEEDBACK_MAX_LENGTH } from "@heycapy/core/feedback";
import { TextButton } from "@/components/ui/TextButton";
import { HINT } from "./settings-constants";
import { sendFeedbackAction } from "@/app/(app)/actions";

export function Feedback() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();
  const ready = message.trim() !== "" && !pending;

  function send() {
    if (!ready) return;
    setError("");
    startTransition(async () => {
      const result = await sendFeedbackAction(
        message,
        window.location.pathname + window.location.search
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage("");
      setSent(true);
    });
  }

  if (sent) {
    return (
      <p role="status" className="font-ui text-sm">
        got it. thanks.
      </p>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      className="flex flex-col gap-3"
    >
      <p className={HINT}>
        something broke, or something you&apos;d like? the page you&apos;re on, the app version and
        your browser go with it, and the reply comes to your email.
      </p>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
        aria-label="feedback"
        placeholder="say something..."
        maxLength={FEEDBACK_MAX_LENGTH}
        rows={5}
        autoFocus
        disabled={pending}
        className="bg-foreground/6 rounded-panel placeholder:text-muted-foreground/70 font-ui w-full resize-none p-3.5 text-sm leading-relaxed outline-none disabled:opacity-50"
      />
      {error && (
        <p role="alert" className="text-destructive font-ui text-sm">
          {error}
        </p>
      )}
      <TextButton type="submit" variant="primary" disabled={!ready} className="self-end">
        {pending ? "..." : "send"}
      </TextButton>
    </form>
  );
}
