import type { BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { OpenRow } from "@/settings/OpenRow";
import { Rows } from "@/settings/Rows";
import { ChannelsPage } from "./ChannelsPage";
import { ADVANCED_PAGES, type AdvancedPageName } from "./constants";
import { WebhookPage } from "./WebhookPage";

type AdvancedPagesProps = {
  bucketId: number;
  // undefined for the list of them
  page: AdvancedPageName | undefined;
  onPage: (page: AdvancedPageName) => void;
  notifyOnArrival: boolean;
  // Left out for someone who isn't the owner: only their own channels are theirs to pick
  onChange?: (patch: BucketSettingsPatch) => void;
};

export function AdvancedPages({
  bucketId,
  page,
  onPage,
  notifyOnArrival,
  onChange,
}: AdvancedPagesProps) {
  if (page === "where reminders go") return <ChannelsPage bucketId={bucketId} />;
  if (page === "add items from other apps" && onChange) {
    return (
      <WebhookPage
        bucketId={bucketId}
        notifyOnArrival={notifyOnArrival}
        onNotify={(on) => onChange({ notifyOnArrival: on })}
      />
    );
  }
  return (
    <Rows>
      {ADVANCED_PAGES.map((each) =>
        each === "where reminders go" || onChange ? (
          <OpenRow key={each} label={each} onPress={() => onPage(each)} />
        ) : null
      )}
    </Rows>
  );
}
