import AlarmKit
import Foundation

// Built into the app, this module and the lock screen card: the phone matches them by name
@available(iOS 26.0, *)
struct ItemMetadata: AlarmMetadata {
  let item: String
  let bucket: Int
  let title: String
  let colors: CardColors
}

// Of the theme picked in the app, as "#rrggbb"
struct CardColors: Codable, Hashable, Sendable {
  let background: String
  let text: String
  let soft: String
}

// Items ticked on the lock screen, kept until the app has saved them
enum AlarmTicks {
  static let added = Notification.Name("alarmTickAdded")
  private static let key = "alarmTicks"

  static var items: [String] {
    UserDefaults.standard.stringArray(forKey: key) ?? []
  }

  static func add(_ item: String) {
    UserDefaults.standard.set(items.filter { $0 != item } + [item], forKey: key)
    NotificationCenter.default.post(name: added, object: nil)
  }

  static func remove(_ item: String) {
    UserDefaults.standard.set(items.filter { $0 != item }, forKey: key)
  }
}
