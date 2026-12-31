import AppIntents
import WidgetKit

// What is asked under the phone's own "Edit Widget"
struct ChooseList: WidgetConfigurationIntent {
  static let title: LocalizedStringResource = "Choose a bucket"
  static let description = IntentDescription("Picks the bucket the widget shows.")

  @Parameter(title: "Bucket")
  var list: ListChoice?

  @Parameter(title: "Sort by", default: .app)
  var sort: SortChoice
}

enum SortChoice: String, AppEnum {
  case app, deadline, added, own

  static let typeDisplayRepresentation: TypeDisplayRepresentation = "Sort by"
  static let caseDisplayRepresentations: [SortChoice: DisplayRepresentation] = [
    .app: "same as in the app",
    .deadline: "due date",
    .added: "date added",
    .own: "my own order",
  ]
}

struct ListChoice: AppEntity {
  static let today = ListChoice(id: "today", name: "today")

  // A bucket's number, or "today"
  let id: String
  let name: String

  static let typeDisplayRepresentation: TypeDisplayRepresentation = "Bucket"
  static let defaultQuery = ListChoices()

  var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(name)") }
}

struct ListChoices: EntityQuery {
  // One that is gone is still answered for, or the widget would quietly show today instead
  func entities(for ids: [String]) async throws -> [ListChoice] {
    let known = all
    return ids.map { id in
      known.first { $0.id == id } ?? ListChoice(id: id, name: "a bucket that is gone")
    }
  }

  func suggestedEntities() async throws -> [ListChoice] { all }

  func defaultResult() async -> ListChoice? { .today }

  private var all: [ListChoice] {
    [.today] + (Lists.saved()?.buckets ?? []).map { ListChoice(id: String($0.id), name: $0.name) }
  }
}
