import AppIntents
import UserNotifications

private let followUpSeconds: TimeInterval = 10 * 60

// Runs in the app when an alarm is stopped, which the phone's own buttons do too. The app takes the
// notification back when the item is done or moved before it comes
@available(iOS 26.0, *)
struct StopIntent: LiveActivityIntent {
  static let title: LocalizedStringResource = "Stop an alarm"
  static let isDiscoverable = false

  @Parameter(title: "Item")
  var item: String

  @Parameter(title: "Bucket")
  var bucket: Int

  @Parameter(title: "Name")
  var name: String

  init() {}

  init(item: String, bucket: Int, name: String) {
    self.item = item
    self.bucket = bucket
    self.name = name
  }

  func perform() async throws -> some IntentResult {
    let content = UNMutableNotificationContent()
    content.title = "still open: \(name)"
    content.sound = .default
    content.userInfo = ["bucketId": bucket]
    try await UNUserNotificationCenter.current().add(
      UNNotificationRequest(
        identifier: "stopped:\(item)",
        content: content,
        trigger: UNTimeIntervalNotificationTrigger(timeInterval: followUpSeconds, repeats: false)
      )
    )
    return .result()
  }
}
