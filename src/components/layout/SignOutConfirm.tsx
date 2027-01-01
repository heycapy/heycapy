import { logoutAction, logoutEverywhereAction } from "@/app/(app)/actions";
import { Modal, ModalTitle } from "@/components/ui/Modal";
import { TextButton } from "@/components/ui/TextButton";
import { useUnsentChanges } from "@/hooks/useUnsentChanges";
import { clearSignedInState } from "@/store/signedOut";

export type SignOutScope = "here" | "everywhere";

const SIGN_OUT_COPY: Record<SignOutScope, { title: string; body: string; action: string }> = {
  here: { title: "sign out?", body: "you'll need to sign in again.", action: "sign out" },
  everywhere: {
    title: "sign out everywhere?",
    body: "ends your sessions on every device, including this one.",
    action: "sign out everywhere",
  },
};

type SignOutConfirmProps = { scope: SignOutScope; onCancel: () => void };

export function SignOutConfirm({ scope, onCancel }: SignOutConfirmProps) {
  const copy = SIGN_OUT_COPY[scope];
  const { count: unsent } = useUnsentChanges(true);

  function signOut() {
    clearSignedInState();
    void (scope === "everywhere" ? logoutEverywhereAction() : logoutAction());
  }

  return (
    <Modal
      open
      layer="raised"
      onClose={onCancel}
      className="shadow-raised top-1/2 w-auto max-w-[calc(100%-2rem)] min-w-[220px] -translate-y-1/2 sm:top-1/2"
    >
      <div className="bg-background border-border rounded-panel border-frame p-5">
        <ModalTitle className="mb-1 text-sm">{copy.title}</ModalTitle>
        <p className="text-muted-foreground font-ui mb-4 text-xs">{copy.body}</p>
        {unsent > 0 && (
          <p role="alert" className="text-destructive font-ui mb-4 text-xs">
            {unsent === 1
              ? "1 change hasn't reached the server and will be lost."
              : `${unsent} changes haven't reached the server and will be lost.`}
          </p>
        )}
        <div className="flex gap-2">
          <TextButton onClick={signOut} variant="destructive" className="px-2 py-1">
            {copy.action}
          </TextButton>
          <TextButton onClick={onCancel} className="px-2 py-1">
            cancel
          </TextButton>
        </div>
      </div>
    </Modal>
  );
}
