import ExpoModulesCore
import WidgetKit

public final class WidgetsModule: Module {
  private var ticks: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("Widgets")

    Events("onTick")

    OnStartObserving {
      ticks = NotificationCenter.default.addObserver(
        forName: SharedTicks.added, object: nil, queue: nil
      ) { [weak self] _ in self?.sendEvent("onTick") }
    }

    OnStopObserving {
      if let ticks { NotificationCenter.default.removeObserver(ticks) }
      ticks = nil
    }

    AsyncFunction("show") { (lists: String) in
      try SharedLists.write(lists)
      WidgetCenter.shared.reloadTimelines(ofKind: SharedLists.widgetKind)
    }

    AsyncFunction("clear") {
      try SharedLists.remove()
      try SharedTicks.removeAll()
      WidgetCenter.shared.reloadTimelines(ofKind: SharedLists.widgetKind)
    }

    // Those the app has not saved yet, the oldest first
    AsyncFunction("ticks") { () -> [[String: Any]] in
      SharedTicks.waiting().map { ["item": $0.item, "done": $0.done, "at": $0.at] }
    }

    AsyncFunction("tickSaved") { (item: String, at: Double) in
      try SharedTicks.markSaved(item, tick: at)
    }
  }
}
