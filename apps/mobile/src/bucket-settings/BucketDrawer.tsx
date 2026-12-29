import { useEffect, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { FROM_TWEAKS } from "@heycapy/core/buckets/settings";
import { Text } from "@/components/Text";
import type { Person } from "@/item-form/people";
import { useLookParts } from "@/looks/LookProvider";
import { remindersText } from "@/item-form/reminder-times";
import { PageBar } from "@/settings/PageBar";
import { PageRow } from "@/settings/PageRow";
import { Rows } from "@/settings/Rows";
import { SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { BucketName } from "./BucketName";
import { AdvancedPages } from "./AdvancedPages";
import {
  ADVANCED_PAGES,
  BUCKET_PAGES,
  PAGE_ICONS,
  SAME_AS_TWEAKS,
  SORT_NAMES,
  type AdvancedPageName,
  type BucketPage,
} from "./constants";
import { FieldPage } from "./FieldPage";
import { FieldsPage } from "./FieldsPage";
import { ItemsPage } from "./ItemsPage";
import { PeoplePage } from "./PeoplePage";
import type { Removal } from "./removal";
import { RemoveRows } from "./RemoveRows";
import { RemindersPage } from "./RemindersPage";
import { useFieldEditor } from "./useFieldEditor";
import type { BucketValues } from "./values";

const CONTENT = { items: ItemsPage, reminders: RemindersPage };

type BucketDrawerProps = {
  bucket: SyncedBucket;
  // Whose bucket it is, undefined when it is this person's own
  owner: Person | undefined;
  people: Person[];
  values: BucketValues;
  onChange: (patch: BucketSettingsPatch) => void;
  onRename: (name: string) => Promise<string | undefined>;
  onRemove: (how: Removal) => Promise<string | undefined>;
  onClose: () => void;
};

export function BucketDrawer({
  bucket,
  owner,
  people,
  values,
  onChange,
  onRename,
  onRemove,
  onClose,
}: BucketDrawerProps) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  const { heading } = useLookParts();
  const [page, setPage] = useState<BucketPage | AdvancedPageName>();
  const { defaultReminders, sortBy, fields } = values.settings;
  const editor = useFieldEditor(fields, (next) => onChange({ fields: next }));
  const { draft, leave } = editor;
  const summary: Partial<Record<BucketPage, string>> = {
    items: SORT_NAMES[sortBy],
    fields: String(fields.length),
    reminders:
      defaultReminders === FROM_TWEAKS && !owner
        ? SAME_AS_TWEAKS
        : remindersText(
            defaultReminders === FROM_TWEAKS ? values.own.defaultReminders : defaultReminders,
            false
          ),
    people: String(people.length),
  };
  const advanced = ADVANCED_PAGES.find((each) => each === page);
  const Content = page === "items" || page === "reminders" ? CONTENT[page] : undefined;

  function back() {
    if (draft) leave();
    else setPage(advanced && "advanced");
  }

  useEffect(() => {
    if (!page) return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => listener.remove();
  });

  return (
    // The drawer takes its height from this view, so it has to stay a real one
    <View collapsable={false} style={[styles.drawer, { paddingBottom: bottom + SPACE.medium }]}>
      <PageBar
        from={draft ? "fields" : advanced ? "advanced" : page && bucket.name}
        onBack={back}
        onClose={() => {
          if (leave()) onClose();
        }}
      />
      <View style={styles.content}>
        {page && !draft && (
          <Text accessibilityRole="header" style={heading}>
            {page}
          </Text>
        )}
        {page === "people" && <PeoplePage bucket={bucket} people={people} owned={!owner} />}
        {(page === "advanced" || advanced) && (
          <AdvancedPages
            bucketId={bucket.id}
            page={advanced}
            onPage={setPage}
            notifyOnArrival={values.settings.notifyOnArrival}
            onChange={owner ? undefined : onChange}
          />
        )}
        {page === "fields" &&
          (draft ? (
            <FieldPage draft={draft} editor={editor} />
          ) : (
            <FieldsPage editor={editor} owned={!owner} />
          ))}
        {Content && (
          <>
            <Content {...values} onChange={owner ? undefined : onChange} />
            {owner && (
              <Text size="small" color="mutedForeground">
                set by {owner.name}, the owner
              </Text>
            )}
          </>
        )}
        {!page && (
          <>
            <BucketName
              name={bucket.name}
              icon={bucket.icon}
              onRename={owner ? undefined : onRename}
            />
            <Rows>
              {BUCKET_PAGES.map((each) => (
                <PageRow
                  key={each}
                  icon={PAGE_ICONS[each]}
                  label={each}
                  value={summary[each]}
                  onPress={() => setPage(each)}
                />
              ))}
            </Rows>
            <View style={styles.remove}>
              <RemoveRows
                name={bucket.name}
                owned={!owner}
                shared={people.length > 1}
                onRemove={onRemove}
              />
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    drawer: { paddingTop: SPACE.medium },
    remove: { borderTopWidth: 1, borderTopColor: colors.muted },
    content: { gap: SPACE.small, paddingHorizontal: SPACE.medium, paddingTop: SPACE.small },
  })
);
