import Foundation

// What the app wrote for the widget, by widget-lists.ts
struct Lists: Decodable {
  let dark: Palette
  let light: Palette
  let buckets: [Bucket]
  // The open ones and those ticked just now, a bucket after the other and each in its own order
  var items: [Item]

  struct Palette: Decodable {
    let background: String
    let text: String
    let soft: String
    let accent: String
    let late: String
    let today: String
    let soon: String
    let buckets: [String]
  }

  struct Bucket: Decodable {
    let id: Int
    let name: String
    let color: Int
    let sort: Sort
    let canChange: Bool
  }

  enum Sort: String, Decodable {
    case deadline
    case added = "created_at"
    case own = "manual"
  }

  struct Item: Decodable {
    let id: String
    let title: String
    let bucket: Int
    // "2026-11-13" for one that is due all day, else the moment
    let day: String?
    let at: Double?
    let added: Double
    var done: Bool?

    var isDone: Bool { done ?? false }
  }

  static func saved() -> Lists? {
    SharedLists.read().flatMap { try? JSONDecoder().decode(Lists.self, from: $0) }
  }
}

extension Lists.Item {
  var due: Due? {
    if let at { return Due(date: Date(timeIntervalSince1970: at / 1000), allDay: false) }
    guard let parts = day?.split(separator: "-").compactMap({ Int($0) }), parts.count == 3 else {
      return nil
    }
    return Calendar.gregorian
      .date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2]))
      .map { Due(date: $0, allDay: true) }
  }
}

extension Lists {
  // With what was ticked on the widget, which the app may not know yet. A ticked item stays for a
  // moment, to be unticked
  func ticked(_ ticks: [String: SharedTicks.Tick], at date: Date) -> Lists {
    var lists = self
    lists.items = items.compactMap { item in
      guard let tick = ticks[item.id] else { return item.isDone ? nil : item }
      guard !tick.done || date < tick.undoEnd else { return nil }
      var item = item
      item.done = tick.done
      return item
    }
    return lists
  }

  func items(of bucket: Bucket, by sort: Sort) -> [Item] {
    let own = items.filter { $0.bucket == bucket.id }
    switch sort {
    case .own: return own
    case .added: return own.sorted { $0.whenAdded < $1.whenAdded }
    case .deadline:
      return own.sorted { ($0.whenDue, $0.added, $0.id) < ($1.whenDue, $1.added, $1.id) }
    }
  }

  // Late or due today in every bucket. By date the late ones come first, as in the app
  func today(by sort: Sort, now: Date) -> [Item] {
    let due = items.filter { item in item.due.map { $0.days(from: now) <= 0 } ?? false }
    switch sort {
    case .own: return due
    case .added: return due.sorted { $0.whenAdded < $1.whenAdded }
    case .deadline:
      let sorted = due.sorted { ($0.whenDue, $0.id) < ($1.whenDue, $1.id) }
      return sorted.filter { $0.isLate(at: now) } + sorted.filter { !$0.isLate(at: now) }
    }
  }
}

extension SharedTicks.Tick {
  var undoEnd: Date {
    Date(timeIntervalSince1970: at / 1000).addingTimeInterval(SharedTicks.undoSeconds)
  }
}

private extension Lists.Item {
  // Those without a date come last
  var whenDue: Double { due?.date.timeIntervalSince1970 ?? .infinity }
  var whenAdded: (Double, String) { (added, id) }

  func isLate(at now: Date) -> Bool { due?.isLate(at: now) ?? false }
}
