import SwiftUI

struct TestAppProps {
  let title: String
  let count: Double
  let onIncrement: () -> Void
  let formatter: ((Double) -> String)?
}

struct TestAppView: View {
  let props: TestAppProps
  
  var body: some View {
    VStack {
      Text("Test App")
    }
  }
}