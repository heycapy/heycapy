import Foundation

// Built into the module, which writes the file, the widget, which reads it, and the app
enum SharedLists {
  static let widgetKind = "bucket"
  static let extensionSuffix = ".widgets"

  static func read() -> Data? {
    file.flatMap { try? Data(contentsOf: $0) }
  }

  static func write(_ lists: String) throws {
    guard let file else { throw CocoaError(.fileNoSuchFile) }
    try Data(lists.utf8).write(to: file, options: .atomic)
  }

  static func remove() throws {
    guard let file, FileManager.default.fileExists(atPath: file.path) else { return }
    try FileManager.default.removeItem(at: file)
  }

  private static var file: URL? { folder?.appendingPathComponent("lists.json") }

  // Only the app and its extension can open it
  static var folder: URL? {
    var app = Bundle.main.bundleIdentifier ?? ""
    if app.hasSuffix(extensionSuffix) { app.removeLast(extensionSuffix.count) }
    return FileManager.default
      .containerURL(forSecurityApplicationGroupIdentifier: "group.\(app)")
  }
}
