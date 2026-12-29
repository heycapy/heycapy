import type { PlannedReminder } from "@heycapy/core/reminders/plan";

export type Scheduled = { id: string; title: string | null; body: string | null };

export const sameText = (scheduled: Scheduled, { title, body }: PlannedReminder) =>
  scheduled.title === title && scheduled.body === body;

export type Notifier<S extends { id: string }, P extends PlannedReminder> = {
  scheduled(): Promise<S[]>;
  isCurrent(scheduled: S, reminder: P): boolean;
  schedule(reminder: P): Promise<void>;
  cancel(id: string): Promise<void>;
};

// Makes what the phone has scheduled match the latest plan. One at a time, and a plan that is
// replaced while it waits is skipped
export function createScheduler<
  S extends { id: string },
  P extends PlannedReminder = PlannedReminder,
>(notifier: Notifier<S, P>) {
  let wanted: P[] | null = null;
  let running: Promise<void> | null = null;

  async function match(plan: P[]) {
    const missing = new Map(plan.map((reminder) => [reminder.id, reminder]));
    // Cancelled first, so there is always room for the new ones
    for (const scheduled of await notifier.scheduled()) {
      const { id } = scheduled;
      const reminder = missing.get(id);
      if (reminder && notifier.isCurrent(scheduled, reminder)) missing.delete(id);
      else await notifier.cancel(id);
    }
    for (const reminder of missing.values()) {
      if (reminder.at.getTime() > Date.now()) await notifier.schedule(reminder);
    }
  }

  async function run() {
    while (wanted) {
      const plan = wanted;
      wanted = null;
      await match(plan);
    }
  }

  return {
    show(plan: P[]): Promise<void> {
      wanted = plan;
      running ??= run().finally(() => {
        running = null;
      });
      return running;
    },
  };
}
