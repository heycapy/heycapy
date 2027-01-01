import { useCallback, useEffect, useRef, useState } from "react";
import { HINT, ACCENT_BUTTONS } from "@/components/layout/settings-constants";
import { SwitchRow } from "@/components/layout/SwitchRow";
import { CloseWarning, SaveBar } from "@/components/layout/UnsavedChanges";
import { Modal, ModalHeader } from "@/components/ui/Modal";
import { PANEL_ROWS } from "@/components/ui/constants";
import { SIDE_DOCK_MEDIA_QUERY } from "@/constants";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { ViewerBucket } from "@/lib/buckets/access";
import { BucketMembersPanel } from "./BucketMembersPanel";
import { AdvancedList } from "./settings/AdvancedList";
import { BucketList } from "./settings/BucketList";
import { ChannelsPage } from "./settings/ChannelsPage";
import { OWNER_ADVANCED_PAGES, type BucketPage } from "./settings/constants";
import { FieldsPage } from "./settings/FieldsPage";
import { ItemsPage } from "./settings/ItemsPage";
import { RemindersPage } from "./settings/RemindersPage";
import { useBucketForm } from "./settings/useBucketForm";
import { TelegramConfigPanel } from "./TelegramConfigPanel";
import { WebhookPanel } from "./WebhookPanel";

type BucketSettingsProps = {
  open: boolean;
  bucket: ViewerBucket;
  clocksDiffer: boolean;
  onClose: () => void;
  // null for the list of pages
  initialPage?: BucketPage | null;
};

export function BucketSettings(props: BucketSettingsProps) {
  const docked = useMediaQuery(SIDE_DOCK_MEDIA_QUERY);
  const requestCloseRef = useRef(props.onClose);
  return (
    <Modal
      open={props.open}
      onClose={() => requestCloseRef.current()}
      variant={docked ? "side" : "sheet"}
      className={ACCENT_BUTTONS}
    >
      <BucketSettingsPages {...props} requestCloseRef={requestCloseRef} />
    </Modal>
  );
}

const pageBefore = (page: BucketPage) =>
  OWNER_ADVANCED_PAGES.some((each) => each === page) ? "advanced" : null;

// Mounted with the panel, so every open starts from the saved settings
function BucketSettingsPages({
  open,
  bucket,
  clocksDiffer,
  onClose,
  initialPage = null,
  requestCloseRef,
}: BucketSettingsProps & { requestCloseRef: { current: () => void } }) {
  const [page, setPage] = useState<BucketPage | null>(initialPage);
  const [confirming, setConfirming] = useState(false);
  const form = useBucketForm(bucket, {
    onClose,
    onUnnamedField: () => {
      setConfirming(false);
      setPage("fields");
    },
  });
  const owned = bucket.isOwner;
  const locked = !owned;
  const content = useRef<HTMLDivElement>(null);
  const shownPage = useRef(page);
  const askToConfirm = useCallback(() => setConfirming(true), []);
  useLeaveGuard(open, form.dirty, askToConfirm);

  useEffect(() => {
    requestCloseRef.current = () => (form.dirty ? setConfirming(true) : onClose());
  });

  // The pressed row or back button is gone with its page, and the keyboard needs somewhere to go on
  useEffect(() => {
    const before = shownPage.current;
    shownPage.current = page;
    if (before === page) return;
    const panel = content.current?.closest("[data-modal-panel]");
    const row =
      before && pageBefore(before) === page
        ? panel?.querySelector<HTMLElement>(`[data-page="${before}"]`)
        : null;
    (row ?? panel?.querySelector<HTMLElement>("[data-panel-back]"))?.focus();
  }, [page]);

  const ownedBy = locked && (page === "items" || page === "reminders" || page === "fields");

  return (
    <>
      <ModalHeader
        title={page ?? "bucket settings"}
        context={bucket.name}
        onBack={page ? () => setPage(pageBefore(page)) : undefined}
        onClose={() => requestCloseRef.current()}
        plain
      />
      <div
        key={page}
        ref={content}
        data-bucket-settings
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-5.5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      >
        {page === null && <BucketList form={form} owned={owned} onPage={setPage} />}
        {page === "items" && <ItemsPage form={form} locked={locked} />}
        {page === "reminders" && (
          <RemindersPage form={form} locked={locked} clocksDiffer={clocksDiffer} />
        )}
        {page === "fields" && <FieldsPage form={form} locked={locked} />}
        {page === "people" && <BucketMembersPanel bucket={bucket} />}
        {page === "advanced" && <AdvancedList owned={owned} onPage={setPage} />}
        {page === "where reminders go" && <ChannelsPage form={form} />}
        {page === "telegram buttons" && (
          <TelegramConfigPanel
            config={form.telegram}
            onChange={form.setTelegram}
            disabled={form.pending}
          />
        )}
        {page === "add items from other apps" && (
          <>
            <WebhookPanel bucket={bucket} />
            <div className={PANEL_ROWS}>
              <SwitchRow
                label="tell me when one arrives"
                on={form.values.notifyOnArrival}
                onChange={(on) => form.set("notifyOnArrival", on)}
                disabled={form.pending}
              />
            </div>
          </>
        )}
        {ownedBy && <p className={HINT}>set by the owner</p>}
        {form.error && <span className="text-destructive font-ui text-xs">{form.error}</span>}
      </div>
      {form.dirty && (
        <SaveBar
          pending={form.pending}
          invalid={form.nameMissing}
          onSave={form.save}
          onDiscard={form.discard}
        />
      )}
      {confirming && (
        <CloseWarning
          pending={form.pending}
          onSave={() => {
            setConfirming(false);
            form.save();
          }}
          onDiscard={onClose}
          onKeepEditing={() => setConfirming(false)}
        />
      )}
    </>
  );
}
