import SwiftUI
import WidgetKit

@main
struct HeyCapyWidgets: WidgetBundle {
  var body: some Widget {
    BucketWidget()
    if #available(iOS 26.0, *) {
      AlarmCard()
    }
  }
}
