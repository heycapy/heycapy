import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_TITLE_MAX_LENGTH } from "@heycapy/core/items/constants";
import { TextField } from "@/components/TextField";
import { DetailInput } from "./DetailInput";
import { detailIds } from "./details";
import type { Draft } from "./draft";
import { FormRow } from "./FormRow";
import { clockFor, type Person } from "./people";
import { withTitle } from "./title";

type ItemFieldsProps = {
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  onChange: (changed: Partial<Draft>) => void;
  onSubmit: () => void;
};

export function ItemFields({ bucket, people, draft, onChange, onSubmit }: ItemFieldsProps) {
  const zone = clockFor(people, draft.assigned);
  return (
    <>
      <FormRow label="title">
        <TextField
          label="title"
          value={draft.title}
          onChangeText={(title) => onChange(withTitle(draft, title, zone, new Date()))}
          maxLength={ITEM_TITLE_MAX_LENGTH}
          returnKeyType="done"
          onSubmitEditing={onSubmit}
        />
      </FormRow>
      {detailIds(draft, people).map((id) => (
        <DetailInput
          key={id}
          id={id}
          bucket={bucket}
          people={people}
          draft={draft}
          onChange={onChange}
        />
      ))}
    </>
  );
}
