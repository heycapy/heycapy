import { useSession } from "@/auth/SessionProvider";
import { useLoadedAccount } from "../AccountProvider";
import { LoadProblem } from "../LoadProblem";
import { PictureEditor } from "../picture/PictureEditor";
import type { PageProps } from "../Settings";

export function PicturePage({ onPage }: PageProps) {
  const { session } = useSession();
  const { account, error, retry, draw } = useLoadedAccount();
  if (error) return <LoadProblem error={error} onRetry={retry} />;
  if (!account || !session) return null;
  return (
    <PictureEditor
      userId={session.user.id}
      avatar={account.avatar}
      onSave={draw}
      onSaved={() => onPage("account")}
    />
  );
}
