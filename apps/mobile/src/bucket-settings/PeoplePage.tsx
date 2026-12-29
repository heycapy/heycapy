import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { Loading } from "@/components/Loading";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import type { Person } from "@/item-form/people";
import { ROW } from "@/settings/row";
import { Rows } from "@/settings/Rows";
import { INVITE_NOTE, LIST_HEIGHT_PART } from "./constants";
import { timeLeft } from "./invites";
import { PersonRow } from "./PersonRow";
import { useBucketPeople } from "./useBucketPeople";

type PeoplePageProps = { bucket: SyncedBucket; people: Person[]; owned: boolean };

export function PeoplePage({ bucket, people, owned }: PeoplePageProps) {
  const { invites, error, busy, reload, invite, cancel, remove, makeOwner } = useBucketPeople(
    bucket,
    owned
  );
  const { height } = useWindowDimensions();
  const full = invites && people.length >= invites.membersMax;

  return (
    <>
      <ScrollView
        nestedScrollEnabled
        style={[styles.list, { maxHeight: height * LIST_HEIGHT_PART }]}
      >
        <Rows>
          {people.map((person) => (
            <PersonRow
              key={person.userId}
              person={person}
              isOwner={person.userId === bucket.userId}
              bucketName={bucket.name}
              {...(owned &&
                !person.isYou && {
                  onRemove: () => void remove(person.userId),
                  onMakeOwner: () => void makeOwner(person.userId),
                })}
            />
          ))}
          {invites?.invites.map((open) => (
            <View key={open.id} style={ROW.row}>
              <Text color="mutedForeground" style={ROW.label}>
                open invite, {timeLeft(open, new Date())}
              </Text>
              <TextButton
                label="cancel"
                spoken="cancel invite"
                tone="quiet"
                disabled={busy}
                onPress={() => void cancel(open.id)}
              />
            </View>
          ))}
        </Rows>
      </ScrollView>
      {invites && (
        <View style={styles.invite}>
          <Text size="small" color="mutedForeground" style={ROW.label}>
            {full ? `a bucket holds ${invites.membersMax} people` : INVITE_NOTE}
          </Text>
          {!full && <TextButton label="invite" disabled={busy} onPress={() => void invite()} />}
        </View>
      )}
      {owned && !invites && !error && <Loading />}
      {error && (
        <View style={styles.invite}>
          <Text size="small" color="mutedForeground" style={ROW.label}>
            {error}
          </Text>
          <TextButton label="try again" onPress={reload} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 0 },
  invite: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 8 },
});
