import androidx.compose.runtime.Composable
import androidx.compose.material3.*
import androidx.compose.foundation.layout.*

data class TestAppProps(
  val title: String,
  val count: Double,
  val onIncrement: () -> Unit,
  val formatter: ((Double) -> String)?
)

@Composable
fun TestApp(props: TestAppProps) {
  Column {
    Text("Test App")
  }
}