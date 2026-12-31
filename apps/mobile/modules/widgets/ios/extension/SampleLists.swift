import Foundation

// Shown where the phone offers the widget, to someone who hasn't signed in yet
extension Lists {
  static var sample: Lists {
    let start = Calendar.gregorian.startOfDay(for: .now).timeIntervalSince1970 * 1000
    let titles = [("pay the rent", -2.0), ("call the bank", 0.99), ("water the plants", 0.999)]
    return Lists(
      dark: Palette(
        background: "#1d1816", text: "#d6c7a9", soft: "#a39678", accent: "#c49331",
        late: "#ea7d80", today: "#d79a2b", soon: "#8ec07c", buckets: ["#fb6a55"]),
      light: Palette(
        background: "#fbf1c7", text: "#3c3836", soft: "#6b5f55", accent: "#8b5b0f",
        late: "#9d0006", today: "#8a5300", soon: "#4d6b1a", buckets: ["#9d0006"]),
      buckets: [Bucket(id: 1, name: "home", color: 0, sort: .own, canChange: true)],
      items: titles.enumerated().map { place, sample in
        Item(
          id: String(place), title: sample.0, bucket: 1, day: nil,
          at: start + sample.1 * 86_400_000, added: Double(place))
      }
    )
  }
}
