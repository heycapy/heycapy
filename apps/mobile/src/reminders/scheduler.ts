import type { PlannedReminder } from "@heycapy/core/reminders/plan";

export type Scheduled = { id: string; title: string | null; body: string | null };

export type Notifier = {
  scheduled(): Promise<Scheduled[]>;
  schedule(reminder: PlannedReminder): Promise<void>;
  cancel(id: string): Promise<void>;
};

// Makes what the phone has scheduled match the latest plan. One at a time, and a plan that is
// replaced while it waits is skipped
export function createScheduler(notifier: Notifier) {
  let wanted: PlannedReminder[] | null = null;
  let running: Promise<void> | null = null;

  async function match(plan: PlannedReminder[]) {
    const missing = new Map(plan.map((reminder) => [reminder.id, reminder]));
    // Cancelled first, so there is always room for the new ones
    for (const { id, title, body } of await notifier.scheduled()) {
      const same = missing.get(id);
      if (same && same.title === title && same.body === body) missing.delete(id);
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
    show(plan: PlannedReminder[]): Promise<void> {
      wanted = plan;
      running ??= run().finally(() => {
        running = null;
      });
      return running;
    },
  };
}
