import AlarmKit
import ExpoModulesCore
import SwiftUI

private let snoozeSeconds: TimeInterval = 10 * 60
private let itemsKey = "alarmItems"

struct NewAlarm: Record {
  @Field var id = ""
  @Field var itemId = ""
  @Field var bucketId = 0
  @Field var title = ""
  @Field var at = 0.0
  @Field var background = ""
  @Field var text = ""
  @Field var soft = ""
  @Field var followUp = false
}

public final class AlarmsModule: Module {
  private var ticks: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("Alarms")

    Events("onTick")

    OnStartObserving {
      ticks = NotificationCenter.default.addObserver(
        forName: AlarmTicks.added, object: nil, queue: nil
      ) { [weak self] _ in self?.sendEvent("onTick") }
    }

    OnStopObserving {
      if let ticks { NotificationCenter.default.removeObserver(ticks) }
      ticks = nil
    }

    AsyncFunction("permission") { () -> String in
      guard #available(iOS 26.0, *) else { return "unsupported" }
      return permissionName(AlarmManager.shared.authorizationState)
    }

    AsyncFunction("ask") { () async throws -> String in
      guard #available(iOS 26.0, *) else { return "unsupported" }
      return permissionName(try await AlarmManager.shared.requestAuthorization())
    }

    // Those still to ring for the first time
    AsyncFunction("scheduled") { () throws -> [String] in
      guard #available(iOS 26.0, *) else { return [] }
      return try AlarmManager.shared.alarms
        .filter { $0.state == .scheduled }
        .map { name($0.id) }
    }

    // Ringing or snoozed, with the item each is for
    AsyncFunction("rung") { () throws -> [[String: String]] in
      guard #available(iOS 26.0, *) else { return [] }
      let items = savedItems()
      return try AlarmManager.shared.alarms
        .filter { $0.state != .scheduled }
        .compactMap { alarm in
          items[name(alarm.id)].map { ["id": name(alarm.id), "itemId": $0] }
        }
    }

    // False once the phone has as many as it takes
    AsyncFunction("schedule") { (new: NewAlarm) async throws -> Bool in
      guard #available(iOS 26.0, *) else { return false }
      let configuration = AlarmManager.AlarmConfiguration(
        countdownDuration: Alarm.CountdownDuration(preAlert: nil, postAlert: snoozeSeconds),
        schedule: .fixed(Date(timeIntervalSince1970: new.at / 1000)),
        attributes: AlarmAttributes(
          presentation: AlarmPresentation(
            alert: alert(new.title),
            countdown: AlarmPresentation.Countdown(title: "\(new.title)")
          ),
          metadata: ItemMetadata(
            item: new.itemId,
            bucket: new.bucketId,
            title: new.title,
            colors: CardColors(background: new.background, text: new.text, soft: new.soft)
          ),
          tintColor: Color(red: 0.88, green: 0.65, blue: 0.18)
        ),
        stopIntent: new.followUp
          ? StopIntent(item: new.itemId, bucket: new.bucketId, name: new.title) : nil
      )
      do {
        let alarm = try await AlarmManager.shared.schedule(
          id: try uuid(new.id), configuration: configuration)
        try saveItem(new.itemId, for: alarm.id)
        return true
      } catch AlarmManager.AlarmError.maximumLimitReached {
        return false
      }
    }

    AsyncFunction("cancel") { (id: String) throws in
      guard #available(iOS 26.0, *) else { return }
      try AlarmManager.shared.cancel(id: try uuid(id))
    }

    AsyncFunction("ticked") { AlarmTicks.items }

    AsyncFunction("clearTick") { (item: String) in AlarmTicks.remove(item) }
  }
}

@available(iOS 26.0, *)
private func permissionName(_ state: AlarmManager.AuthorizationState) -> String {
  switch state {
  case .authorized: return "allowed"
  case .denied: return "denied"
  default: return "unasked"
  }
}

@available(iOS 26.0, *)
private func alert(_ title: String) -> AlarmPresentation.Alert {
  let snooze = AlarmButton(text: "snooze", textColor: .black, systemImageName: "zzz")
  if #available(iOS 26.1, *) {
    return AlarmPresentation.Alert(
      title: "\(title)", secondaryButton: snooze, secondaryButtonBehavior: .countdown)
  }
  return AlarmPresentation.Alert(
    title: "\(title)",
    stopButton: AlarmButton(text: "stop", textColor: .white, systemImageName: "stop.fill"),
    secondaryButton: snooze,
    secondaryButtonBehavior: .countdown
  )
}

// The phone gives back an alarm's id and state, not the item it was set for
private func savedItems() -> [String: String] {
  UserDefaults.standard.dictionary(forKey: itemsKey) as? [String: String] ?? [:]
}

@available(iOS 26.0, *)
private func saveItem(_ item: String, for alarm: UUID) throws {
  let known = Set(try AlarmManager.shared.alarms.map { name($0.id) })
  var items = savedItems().filter { known.contains($0.key) }
  items[name(alarm)] = item
  UserDefaults.standard.set(items, forKey: itemsKey)
}

private func name(_ id: UUID) -> String {
  id.uuidString.lowercased()
}

private func uuid(_ id: String) throws -> UUID {
  guard let uuid = UUID(uuidString: id) else { throw InvalidAlarmIdException(id) }
  return uuid
}

private final class InvalidAlarmIdException: GenericException<String> {
  override var reason: String { "'\(param)' is not an alarm id" }
}
