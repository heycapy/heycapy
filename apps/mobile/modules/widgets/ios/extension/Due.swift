import Foundation

extension Calendar {
  // The app's days, whatever calendar the phone shows
  static var gregorian: Calendar {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .current
    return calendar
  }
}

// Says when an item is due in the same words as the app: due-label.ts and compactDue
struct Due {
  let date: Date
  let allDay: Bool

  enum Tone { case late, today, soon, later }

  func days(from now: Date) -> Int {
    let calendar = Calendar.gregorian
    return calendar.dateComponents(
      [.day], from: calendar.startOfDay(for: now), to: calendar.startOfDay(for: date)
    ).day ?? 0
  }

  func isLate(at now: Date) -> Bool {
    let days = days(from: now)
    return days < 0 || (days == 0 && !allDay && date <= now)
  }

  func tone(at now: Date) -> Tone {
    if isLate(at: now) { return .late }
    switch days(from: now) {
    case 0: return .today
    case ...Due.nearDays: return .soon
    default: return .later
    }
  }

  func text(at now: Date, inToday: Bool) -> String {
    let days = days(from: now)
    if days < 0 { return "\(-days)d late" }
    if isLate(at: now) { return "late" }
    if days == 0 {
      if allDay { return inToday ? "" : "today" }
      return inToday ? clock : "today \(clock)"
    }
    if days == 1 { return "tomorrow" }
    return days <= Due.weekdayDays ? weekday : day
  }

  private static let nearDays = 2
  private static let weekdayDays = 6

  private var parts: DateComponents {
    Calendar.gregorian.dateComponents(
      [.year, .month, .day, .hour, .minute, .weekday], from: date)
  }

  // "5:00 pm"
  private var clock: String {
    let hour = parts.hour ?? 0
    let twelve = hour % 12 == 0 ? 12 : hour % 12
    return String(format: "%d:%02d %@", twelve, parts.minute ?? 0, hour >= 12 ? "pm" : "am")
  }

  private var weekday: String {
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][(parts.weekday ?? 1) - 1]
  }

  // "13/11/26"
  private var day: String {
    String(format: "%02d/%02d/%02d", parts.day ?? 0, parts.month ?? 0, (parts.year ?? 0) % 100)
  }
}
