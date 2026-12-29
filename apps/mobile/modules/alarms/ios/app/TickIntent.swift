import AlarmKit
import AppIntents

// Runs in the app, which the phone starts for it without showing it
@available(iOS 26.0, *)
struct TickIntent: LiveActivityIntent {
  static let title: LocalizedStringResource = "Tick an item"
  static let isDiscoverable = false

  @Parameter(title: "Alarm")
  var alarm: String

  @Parameter(title: "Item")
  var item: String

  init() {}

  init(alarm: UUID, item: String) {
    self.alarm = alarm.uuidString
    self.item = item
  }

  func perform() async throws -> some IntentResult {
    AlarmTicks.add(item)
    if let id = UUID(uuidString: alarm) {
      try AlarmManager.shared.cancel(id: id)
    }
    return .result()
  }
}
