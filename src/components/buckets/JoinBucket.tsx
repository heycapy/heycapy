import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TextButton } from "@/components/ui/TextButton";
import { HINT } from "@/components/layout/settings-constants";
import { joinBucketAction } from "@/app/(app)/actions";
import { formatInviteCode, isInviteCode } from "@heycapy/core/buckets/invite-code";

type JoinBucketProps = {
  onJoined: () => void;
};

export function JoinBucket({ onJoined }: JoinBucketProps) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const ready = isInviteCode(code);

  function join() {
    if (!ready || pending) return;
    setError("");
    startTransition(async () => {
      const result = await joinBucketAction(code);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onJoined();
      router.push(`/?bucket=${result.bucketId}`);
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        join();
      }}
      className="flex flex-col gap-3"
    >
      <p className={HINT}>type the code someone sent you, or paste their link.</p>
      <input
        value={code}
        onChange={(e) => setCode(formatInviteCode(e.target.value))}
        aria-label="invite code"
        placeholder="XXXX-XXXX"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        disabled={pending}
        className="bg-foreground/6 rounded-panel placeholder:text-muted-foreground/70 font-ui min-h-12 w-full px-3.5 text-sm tracking-widest outline-none disabled:opacity-50"
      />
      {error && (
        <p role="alert" className="text-destructive font-ui text-sm">
          {error}
        </p>
      )}
      <TextButton type="submit" variant="primary" disabled={!ready || pending} className="self-end">
        {pending ? "..." : "join"}
      </TextButton>
    </form>
  );
}
