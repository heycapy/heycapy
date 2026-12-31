import SwiftUI
import WidgetKit

struct BucketWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(
      kind: SharedLists.widgetKind, intent: ChooseList.self, provider: ListProvider()
    ) { entry in
      BucketView(entry: entry)
    }
    .configurationDisplayName("a bucket")
    .description("the next items of a bucket, or what is due today.")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    .contentMarginsDisabled()
  }
}

struct ListEntry: TimelineEntry {
  let date: Date
  let lists: Lists?
  let choice: ListChoice
  let sort: SortChoice
}

struct ListProvider: AppIntentTimelineProvider {
  private static let daysAhead = 3
  private static let maxEntries = 40

  func placeholder(in context: Context) -> ListEntry {
    ListEntry(date: .now, lists: .sample, choice: .today, sort: .app)
  }

  func snapshot(for intent: ChooseList, in context: Context) async -> ListEntry {
    entry(intent, lists: Lists.saved() ?? (context.isPreview ? .sample : nil), date: .now)
  }

  // The app has the widget drawn again after each change. In between, only the clock changes what
  // it says: at midnight, when something becomes late and when a ticked item goes
  func timeline(for intent: ChooseList, in context: Context) async -> Timeline<ListEntry> {
    let now = Date.now
    let lists = Lists.saved()
    let calendar = Calendar.gregorian
    let midnights = (1...Self.daysAhead).compactMap {
      calendar.date(byAdding: .day, value: $0, to: calendar.startOfDay(for: now))
    }
    let end = midnights.last ?? now
    let deadlines = (lists?.items ?? [])
      .compactMap { $0.due?.date }
      .filter { $0 > now && $0 < end }
    let undoEnds = SharedTicks.shown(at: now).values.map(\.undoEnd).filter { $0 > now }
    let moments = Set(midnights + deadlines + undoEnds).sorted().prefix(Self.maxEntries)
    return Timeline(
      entries: ([now] + moments).map { entry(intent, lists: lists, date: $0) },
      policy: .atEnd
    )
  }

  private func entry(_ intent: ChooseList, lists: Lists?, date: Date) -> ListEntry {
    ListEntry(
      date: date,
      lists: lists?.ticked(SharedTicks.shown(at: date), at: date),
      choice: intent.list ?? .today,
      sort: intent.sort
    )
  }
}
