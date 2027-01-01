import { useState } from "react";
import { PANEL_ROW, PANEL_ROWS } from "@/components/ui/constants";
import { cn } from "@/lib/utils";
import { SignOutConfirm } from "./SignOutConfirm";

export function SignOutRow() {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className={cn(PANEL_ROWS, "mb-0")}>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={cn(PANEL_ROW, "text-destructive")}
      >
        sign out
      </button>
      {confirming && <SignOutConfirm scope="here" onCancel={() => setConfirming(false)} />}
    </div>
  );
}
