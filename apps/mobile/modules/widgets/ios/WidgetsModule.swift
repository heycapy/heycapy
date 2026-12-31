import ExpoModulesCore
import WidgetKit

public final class WidgetsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Widgets")

    AsyncFunction("show") { (lists: String) in
      try SharedLists.write(lists)
      WidgetCenter.shared.reloadTimelines(ofKind: SharedLists.widgetKind)
    }

    AsyncFunction("clear") {
      try SharedLists.remove()
      WidgetCenter.shared.reloadTimelines(ofKind: SharedLists.widgetKind)
    }
  }
}
