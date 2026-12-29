import AlarmKit
import ExpoModulesCore
import SwiftUI

public final class AlarmsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Alarms")

    AsyncFunction("permission") { () -> String in
      guard #available(iOS 26.0, *) else { return "unsupported" }
      return permissionName(AlarmManager.shared.authorizationState)
    }

    AsyncFunction("ask") { () async throws -> String in
      guard #available(iOS 26.0, *) else { return "unsupported" }
      return permissionName(try await AlarmManager.shared.requestAuthorization())
    }

    // Leaves out one that is ringing, or matching the plan would cut it off
    AsyncFunction("scheduled") { () throws -> [String] in
      guard #available(iOS 26.0, *) else { return [] }
      return try AlarmManager.shared.alarms
        .filter { $0.state == .scheduled }
        .map { $0.id.uuidString.lowercased() }
    }

    // False once the phone has as many as it takes
    AsyncFunction("schedule") { (id: String, title: String, at: Double) async throws -> Bool in
      guard #available(iOS 26.0, *) else { return false }
      let configuration = AlarmManager.AlarmConfiguration.alarm(
        schedule: .fixed(Date(timeIntervalSince1970: at / 1000)),
        attributes: AlarmAttributes<ItemMetadata>(
          presentation: AlarmPresentation(alert: alert(title)),
          metadata: nil,
          tintColor: .orange
        )
      )
      do {
        _ = try await AlarmManager.shared.schedule(id: try uuid(id), configuration: configuration)
        return true
      } catch AlarmManager.AlarmError.maximumLimitReached {
        return false
      }
    }

    AsyncFunction("cancel") { (id: String) throws in
      guard #available(iOS 26.0, *) else { return }
      try AlarmManager.shared.cancel(id: try uuid(id))
    }
  }
}

@available(iOS 26.0, *)
private struct ItemMetadata: AlarmMetadata {}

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
  if #available(iOS 26.1, *) {
    return AlarmPresentation.Alert(title: "\(title)")
  }
  return AlarmPresentation.Alert(
    title: "\(title)",
    stopButton: AlarmButton(text: "stop", textColor: .white, systemImageName: "stop.fill")
  )
}

private func uuid(_ id: String) throws -> UUID {
  guard let uuid = UUID(uuidString: id) else { throw InvalidAlarmIdException(id) }
  return uuid
}

private final class InvalidAlarmIdException: GenericException<String> {
  override var reason: String { "'\(param)' is not an alarm id" }
}
