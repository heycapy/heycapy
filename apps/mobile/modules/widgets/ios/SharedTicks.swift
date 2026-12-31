import Foundation

// Items ticked, or unticked again, on the widget. Only the app's process writes them. A tick and
// the note that it was saved are files of their own, so neither can overwrite the other
enum SharedTicks {
  static let added = Notification.Name("widgetTickAdded")
  // How long a ticked item stays on the widget, to be unticked. The phone can take a few of these
  // seconds to draw the tick
  static let undoSeconds: TimeInterval = 8
  private static let forgottenAfter: TimeInterval = 60

  struct Tick: Codable {
    let item: String
    let done: Bool
    // In milliseconds, as the app's JavaScript counts
    let at: Double
  }

  private struct Saved: Codable {
    let tick: Double
    let at: Date
  }

  static func add(_ item: String, done: Bool) throws {
    guard let folder else { throw CocoaError(.fileNoSuchFile) }
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    let tick = Tick(item: item, done: done, at: (Date.now.timeIntervalSince1970 * 1000).rounded())
    try JSONEncoder().encode(tick).write(to: file(item, "tick", in: folder), options: .atomic)
    forgetOld(except: item)
    NotificationCenter.default.post(name: added, object: nil)
  }

  static func waiting() -> [Tick] {
    all().filter { savedAt($0) == nil }
  }

  static func markSaved(_ item: String, tick: Double) throws {
    guard let folder else { return }
    try JSONEncoder().encode(Saved(tick: tick, at: .now))
      .write(to: file(item, "saved", in: folder), options: .atomic)
  }

  // Those that say more than the app's lists, which are written just after a tick is saved
  static func shown(at date: Date) -> [String: Tick] {
    let ticks = all().filter { tick in
      savedAt(tick).map { date < $0.addingTimeInterval(2 * undoSeconds) } ?? true
    }
    return Dictionary(ticks.map { ($0.item, $0) }, uniquingKeysWith: { $1 })
  }

  static func removeAll() throws {
    guard let folder, FileManager.default.fileExists(atPath: folder.path) else { return }
    try FileManager.default.removeItem(at: folder)
  }

  private static var folder: URL? { SharedLists.folder?.appendingPathComponent("ticks") }

  private static func file(_ item: String, _ kind: String, in folder: URL) -> URL {
    folder.appendingPathComponent(item).appendingPathExtension(kind)
  }

  private static func all() -> [Tick] {
    guard let folder else { return [] }
    let files = try? FileManager.default
      .contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)
    return (files ?? [])
      .filter { $0.pathExtension == "tick" }
      .compactMap { read(Tick.self, $0) }
      .sorted { $0.at < $1.at }
  }

  private static func savedAt(_ tick: Tick) -> Date? {
    guard let folder, let saved = read(Saved.self, file(tick.item, "saved", in: folder)) else {
      return nil
    }
    return saved.tick == tick.at ? saved.at : nil
  }

  private static func read<Value: Decodable>(_ type: Value.Type, _ file: URL) -> Value? {
    (try? Data(contentsOf: file)).flatMap { try? JSONDecoder().decode(type, from: $0) }
  }

  private static func forgetOld(except item: String) {
    guard let folder else { return }
    for tick in all() where tick.item != item {
      guard let at = savedAt(tick), at.addingTimeInterval(forgottenAfter) < .now else { continue }
      for kind in ["tick", "saved"] {
        try? FileManager.default.removeItem(at: file(tick.item, kind, in: folder))
      }
    }
  }
}
