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
      LockScreenCard(metadata: context.attributes.metadata, state: context.state)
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
    }
  }
}

private struct LockScreenCard: View {
  let metadata: ItemMetadata?
  let state: AlarmPresentationState
  @Environment(\.colorScheme) private var scheme

  var body: some View {
    let colors = scheme == .dark ? CardColors.dark : CardColors.light
    HStack(spacing: 0) {
      Tick(metadata: metadata, alarm: state.alarmID, color: colors.ring)
      VStack(alignment: .leading, spacing: 2) {
        Text(metadata?.title ?? "")
          .font(.headline)
          .foregroundStyle(colors.text)
          .lineLimit(2)
        Status(state: state)
          .font(.subheadline)
          .foregroundStyle(colors.soft)
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      Image("capy")
        .resizable()
        .frame(width: 30, height: 30)
        .clipShape(RoundedRectangle(cornerRadius: 8))
        .accessibilityHidden(true)
    }
    .padding(.vertical, 8)
    .padding(.leading, 4)
    .padding(.trailing, 16)
    .activityBackgroundTint(colors.background)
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

private struct CardColors {
  let background: Color
  let text: Color
  let soft: Color
  let ring: Color

  static let dark = CardColors(
    background: Color(hex: 0x26211D),
    text: Color(hex: 0xEBDBB2),
    soft: Color(hex: 0xBDAE93),
    ring: Color(hex: 0xBDA675)
  )
  static let light = CardColors(
    background: Color(hex: 0xFBF1C7),
    text: Color(hex: 0x3C3836),
    soft: Color(hex: 0x665C54),
    ring: Color(hex: 0x7C6F64)
  )
}

private extension Color {
  init(hex: Int) {
    self.init(
      red: Double(hex >> 16 & 0xFF) / 255,
      green: Double(hex >> 8 & 0xFF) / 255,
      blue: Double(hex & 0xFF) / 255
    )
  }
}
