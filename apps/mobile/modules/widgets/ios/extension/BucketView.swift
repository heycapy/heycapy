import SwiftUI
import WidgetKit

// The list an entry asks for, nil when its bucket is gone
private struct ShownList {
  let name: String
  // nil for today, which has items of more than one bucket
  let bucket: Lists.Bucket?
  let items: [Lists.Item]
  let canAdd: Bool

  var open: Int { items.filter { !$0.isDone }.count }

  init?(_ lists: Lists, _ entry: ListEntry) {
    let bucket = lists.buckets.first { String($0.id) == entry.choice.id }
    guard bucket != nil || entry.choice.id == ListChoice.today.id else { return nil }
    let sort: Lists.Sort =
      switch entry.sort {
      case .app: bucket?.sort ?? .deadline
      case .deadline: .deadline
      case .added: .added
      case .own: .own
      }
    self.bucket = bucket
    name = bucket?.name ?? ListChoice.today.name
    items =
      bucket.map { lists.items(of: $0, by: sort) } ?? lists.today(by: sort, now: entry.date)
    canAdd = bucket?.canChange ?? lists.buckets.contains { $0.canChange }
  }
}

struct BucketView: View {
  let entry: ListEntry
  @Environment(\.colorScheme) private var scheme

  var body: some View {
    let palette = entry.lists.map { scheme == .dark ? $0.dark : $0.light }
    Group {
      if let lists = entry.lists, let palette {
        if let list = ShownList(lists, entry) {
          ListView(list: list, lists: lists, palette: palette, now: entry.date)
            .widgetURL(link(to: entry.choice.id))
        } else {
          Message(text: "this bucket is gone. hold to pick another", color: Color(hex: palette.soft))
        }
      } else {
        Message(text: "open heycapy to see your buckets here", color: .secondary)
      }
    }
    .dynamicTypeSize(...DynamicTypeSize.xLarge)
    .containerBackground(for: .widget) {
      if let palette { Color(hex: palette.background) } else { Color(.systemBackground) }
    }
  }
}

// Read by the app's useLinkTap
private func link(to list: String, adding: Bool = false) -> URL? {
  URL(string: "heycapy://widget?bucket=\(list)\(adding ? "&add=1" : "")")
}

private struct ListView: View {
  let list: ShownList
  let lists: Lists
  let palette: Lists.Palette
  let now: Date
  @Environment(\.widgetFamily) private var family

  private var rows: Int { family == .systemLarge ? 7 : 3 }
  private var hidden: Int { list.items.dropFirst(rows).filter { !$0.isDone }.count }

  private var count: String {
    guard hidden > 0 else { return "\(list.open)" }
    return family == .systemSmall ? "+\(hidden)" : "\(hidden) more"
  }

  var body: some View {
    VStack(spacing: 0) {
      heading
      if list.items.isEmpty {
        AllDone(color: Color(hex: palette.soft))
      } else {
        ForEach(0..<rows, id: \.self) { place in
          Group {
            if place < list.items.count { row(list.items[place]) } else { Color.clear }
          }
          .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
      }
    }
    .padding(.horizontal, family == .systemSmall ? 14 : 16)
    .padding(.top, family == .systemLarge ? 14 : 10)
    .padding(.bottom, 8)
  }

  private var heading: some View {
    HStack(spacing: 6) {
      Circle()
        .fill(list.bucket.map { color(of: $0) } ?? Color(hex: palette.accent))
        .frame(width: 10, height: 10)
      Text(list.name)
        .font(.system(size: family == .systemSmall ? 15 : 16, weight: .semibold))
        .foregroundStyle(Color(hex: palette.text))
        .lineLimit(1)
      if list.open > 0 {
        Text(count)
          .font(.system(size: 14))
          .foregroundStyle(Color(hex: palette.soft))
          .lineLimit(1)
          .fixedSize()
          .accessibilityLabel(
            "\(list.open) open\(hidden > 0 ? ", \(hidden) more in the app" : "")")
      }
      Spacer(minLength: 0)
      if list.canAdd, let add = link(to: list.bucket.map { String($0.id) } ?? "today", adding: true)
      {
        Link(destination: add) {
          Image(systemName: "plus")
            .font(.system(size: 17, weight: .medium))
            .foregroundStyle(Color(hex: palette.accent))
            .frame(width: 44, height: 34, alignment: .trailing)
            .contentShape(Rectangle())
        }
        .accessibilityLabel("add an item")
      }
    }
    .frame(height: 32)
  }

  private func row(_ item: Lists.Item) -> some View {
    let tone = item.due?.tone(at: now)
    let small = family == .systemSmall
    let due = item.due?.text(at: now, inToday: list.bucket == nil) ?? ""
    let bucket = lists.buckets.first { $0.id == item.bucket }
    return HStack(spacing: 10) {
      TickCircle(
        item: item,
        color: bucket.map { color(of: $0) } ?? .secondary,
        check: Color(hex: palette.background),
        canTick: bucket?.canChange ?? false
      )
      HStack(spacing: 10) {
        Text(item.title)
          .font(.system(size: 15))
          .strikethrough(item.isDone)
          // Where there is no room for the date, the color still says it is late
          .foregroundStyle(Color(hex: small && tone == .late ? palette.late : palette.text))
          .lineLimit(1)
        Spacer(minLength: 0)
        if !small, !due.isEmpty {
          Text(due)
            .font(.system(size: 13))
            .foregroundStyle(color(of: tone))
            .lineLimit(1)
            .layoutPriority(1)
        }
      }
      .opacity(item.isDone ? 0.5 : 1)
      .accessibilityElement(children: .combine)
      .accessibilityLabel(due.isEmpty ? item.title : "\(item.title), \(due)")
    }
  }

  private func color(of bucket: Lists.Bucket) -> Color {
    Color(hex: palette.buckets[max(bucket.color, 0) % palette.buckets.count])
  }

  private func color(of tone: Due.Tone?) -> Color {
    switch tone {
    case .late: return Color(hex: palette.late)
    case .today: return Color(hex: palette.today)
    case .soon: return Color(hex: palette.soon)
    case .later, nil: return Color(hex: palette.soft)
    }
  }
}

// Tapping it again while the item is still there unticks it
private struct TickCircle: View {
  let item: Lists.Item
  let color: Color
  let check: Color
  let canTick: Bool

  var body: some View {
    if canTick {
      Toggle(isOn: item.isDone, intent: TickOnWidget(item: item.id)) {
        EmptyView()
      }
      .toggleStyle(CircleStyle(title: item.title, color: color, check: check))
    } else {
      Ring(color: color)
    }
  }
}

private struct Ring: View {
  let color: Color

  var body: some View {
    Circle().strokeBorder(color, lineWidth: 2).frame(width: 20, height: 20)
  }
}

private struct CircleStyle: ToggleStyle {
  let title: String
  let color: Color
  let check: Color

  func makeBody(configuration: Configuration) -> some View {
    ZStack {
      if configuration.isOn {
        Circle().fill(color).frame(width: 20, height: 20)
        Image(systemName: "checkmark").font(.system(size: 10, weight: .bold)).foregroundStyle(check)
      } else {
        Ring(color: color)
      }
    }
    // A finger needs more room than the circle has: to the edge, and to the title
    .frame(width: 44)
    .frame(maxHeight: .infinity)
    .contentShape(Rectangle())
    .padding(.horizontal, -12)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(configuration.isOn ? "untick" : "tick") \(title)")
    .accessibilityAddTraits(.isButton)
  }
}

private struct AllDone: View {
  let color: Color

  var body: some View {
    VStack(spacing: 4) {
      // Image("capy-sitting") only looks in an asset catalog, and this is a file of its own
      if let capy = UIImage(named: "capy-sitting") {
        picture(capy)
          .frame(width: 52, height: 52)
          .accessibilityHidden(true)
      }
      Text("all done").font(.system(size: 14)).foregroundStyle(color)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
  }

  // On a home screen with one tint it would be a plain shape
  @ViewBuilder private func picture(_ capy: UIImage) -> some View {
    let image = Image(uiImage: capy).resizable()
    if #available(iOS 18.0, *) {
      image.widgetAccentedRenderingMode(.fullColor).scaledToFit()
    } else {
      image.scaledToFit()
    }
  }
}

private struct Message: View {
  let text: String
  let color: Color

  var body: some View {
    Text(text)
      .font(.system(size: 14))
      .foregroundStyle(color)
      .multilineTextAlignment(.center)
      .padding(16)
      .frame(maxWidth: .infinity, maxHeight: .infinity)
  }
}
