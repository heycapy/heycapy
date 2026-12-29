import ActivityKit
import AlarmKit
import AppIntents
import SwiftUI
import WidgetKit

@main
struct AlarmCards: WidgetBundle {
  var body: some Widget {
    AlarmCard()
  }
}

struct AlarmCard: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: AlarmAttributes<ItemMetadata>.self) { context in
      if let metadata = context.attributes.metadata {
        LockScreenCard(metadata: metadata, state: context.state)
      }
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Tick(metadata: context.attributes.metadata, alarm: context.state.alarmID, color: .orange)
        }
        DynamicIslandExpandedRegion(.center) {
          VStack(alignment: .leading) {
            Text(context.attributes.metadata?.title ?? "").font(.headline).lineLimit(1)
            Status(state: context.state).font(.subheadline).foregroundStyle(.secondary)
          }
          .frame(maxWidth: .infinity, alignment: .leading)
        }
      } compactLeading: {
        Image(systemName: "alarm").foregroundStyle(.orange)
      } compactTrailing: {
        TimeLeft(state: context.state).frame(maxWidth: 44)
      } minimal: {
        Image(systemName: "alarm").foregroundStyle(.orange)
      }
      .widgetURL(context.attributes.metadata?.link)
    }
  }
}

private extension ItemMetadata {
  // Read by the app's useAlarmTap
  var link: URL? {
    var link = URLComponents()
    link.scheme = "heycapy"
    link.host = "alarm"
    link.queryItems = [
      URLQueryItem(name: "bucket", value: String(bucket)),
      URLQueryItem(name: "item", value: item),
    ]
    return link.url
  }
}

private struct LockScreenCard: View {
  let metadata: ItemMetadata
  let state: AlarmPresentationState

  var body: some View {
    let text = Color(hex: metadata.colors.text)
    let soft = Color(hex: metadata.colors.soft)
    HStack(spacing: 0) {
      Tick(metadata: metadata, alarm: state.alarmID, color: soft)
      VStack(alignment: .leading, spacing: 2) {
        Text(metadata.title)
          .font(.headline)
          .foregroundStyle(text)
          .lineLimit(2)
        Status(state: state)
          .font(.subheadline)
          .foregroundStyle(soft)
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      // Image("capy") only looks in an asset catalog, and this is a file of its own
      if let capy = UIImage(named: "capy") {
        Image(uiImage: capy)
          .resizable()
          .frame(width: 40, height: 40)
          .clipShape(RoundedRectangle(cornerRadius: 10))
          .accessibilityHidden(true)
      }
    }
    .padding(.vertical, 8)
    .padding(.leading, 4)
    .padding(.trailing, 16)
    // As the card's own tint, a light color comes out far brighter
    .background(Color(hex: metadata.colors.background))
    .widgetURL(metadata.link)
  }
}

private struct Tick: View {
  let metadata: ItemMetadata?
  let alarm: UUID
  let color: Color

  var body: some View {
    if let metadata {
      Button(intent: TickIntent(alarm: alarm, item: metadata.item)) {
        Circle()
          .strokeBorder(color, lineWidth: 2.5)
          .frame(width: 30, height: 30)
          .frame(width: 56, height: 56)
          .contentShape(Rectangle())
      }
      .buttonStyle(.plain)
      .accessibilityLabel("tick \(metadata.title)")
    }
  }
}

private struct Status: View {
  let state: AlarmPresentationState

  var body: some View {
    if case .countdown = state.mode {
      HStack(spacing: 4) {
        Text("rings again in")
        TimeLeft(state: state)
      }
    } else {
      Text("ringing")
    }
  }
}

private struct TimeLeft: View {
  let state: AlarmPresentationState

  var body: some View {
    if case .countdown(let countdown) = state.mode {
      Text(timerInterval: countdown.startDate...countdown.fireDate, countsDown: true)
        .monospacedDigit()
        .multilineTextAlignment(.leading)
    }
  }
}

private extension Color {
  init(hex: String) {
    let value = Int(hex.dropFirst(), radix: 16) ?? 0
    self.init(
      red: Double(value >> 16 & 0xFF) / 255,
      green: Double(value >> 8 & 0xFF) / 255,
      blue: Double(value & 0xFF) / 255
    )
  }
}
