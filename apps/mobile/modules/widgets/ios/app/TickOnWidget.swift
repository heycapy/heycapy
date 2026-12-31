import AppIntents
import Foundation

@available(iOS 17.0, *)
struct TickOnWidget: AppIntent {
  static let title: LocalizedStringResource = "Tick an item on the widget"
  static let isDiscoverable = false
  private static let saveSeconds: TimeInterval = 20
  private static let sendSeconds: TimeInterval = 4

  @Parameter(title: "Item")
  var item: String

  init() {}

  init(item: String) {
    self.item = item
  }

  func perform() async throws -> some IntentResult {
    // Not decided when the circle was drawn: a second tap can come before it is drawn again
    let done = SharedTicks.shown(at: .now)[item]?.done ?? false
    try SharedTicks.add(item, done: !done)
    stayAwake()
    return .result()
  }

  // The widget need not wait for the app to save the tick and send it, but the phone would put the
  // app to sleep before that
  private func stayAwake() {
    let item = item
    ProcessInfo.processInfo.performExpiringActivity(withReason: "save a tick") { expired in
      guard !expired else { return }
      let end = Date.now.addingTimeInterval(Self.saveSeconds)
      while Date.now < end, SharedTicks.waiting().contains(where: { $0.item == item }) {
        Thread.sleep(forTimeInterval: 0.2)
      }
      Thread.sleep(forTimeInterval: Self.sendSeconds)
    }
  }
}

// Makes it run in the app, which the phone starts for it without showing it: in the widget nothing
// could save the tick. As a LiveActivityIntent the phone would hold the widget for 3 seconds more
@available(iOS 17.0, *)
@available(iOSApplicationExtension, unavailable)
extension TickOnWidget: ForegroundContinuableIntent {}
