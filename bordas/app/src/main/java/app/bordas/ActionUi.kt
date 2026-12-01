package app.bordas

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.automirrored.rounded.VolumeDown
import androidx.compose.material.icons.automirrored.rounded.VolumeUp
import androidx.compose.material.icons.rounded.Accessibility
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.BatteryAlert
import androidx.compose.material.icons.rounded.Block
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.FlashlightOn
import androidx.compose.material.icons.rounded.Gesture
import androidx.compose.material.icons.rounded.GraphicEq
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Layers
import androidx.compose.material.icons.rounded.Link
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.PhotoCamera
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.PowerSettingsNew
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.RestartAlt
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Screenshot
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.SkipPrevious
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.TouchApp
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.VerticalSplit
import androidx.compose.material.icons.rounded.Warning
import androidx.compose.ui.graphics.vector.ImageVector

/** Ícone de cada ação. */
fun ActionType.icon(): ImageVector = when (this) {
    ActionType.NONE -> Icons.Rounded.Block
    ActionType.BACK -> Icons.AutoMirrored.Rounded.ArrowBack
    ActionType.HOME -> Icons.Rounded.Home
    ActionType.RECENTS -> Icons.Rounded.Layers
    ActionType.LAST_APP -> Icons.Rounded.SwapHoriz
    ActionType.NOTIFICATIONS -> Icons.Rounded.Notifications
    ActionType.QUICK_SETTINGS -> Icons.Rounded.Tune
    ActionType.SCREENSHOT -> Icons.Rounded.Screenshot
    ActionType.LOCK -> Icons.Rounded.Lock
    ActionType.POWER -> Icons.Rounded.PowerSettingsNew
    ActionType.SPLIT_SCREEN -> Icons.Rounded.VerticalSplit
    ActionType.FLASHLIGHT -> Icons.Rounded.FlashlightOn
    ActionType.PLAY_PAUSE -> Icons.Rounded.PlayArrow
    ActionType.NEXT_TRACK -> Icons.Rounded.SkipNext
    ActionType.PREV_TRACK -> Icons.Rounded.SkipPrevious
    ActionType.VOLUME_UP -> Icons.AutoMirrored.Rounded.VolumeUp
    ActionType.VOLUME_DOWN -> Icons.AutoMirrored.Rounded.VolumeDown
    ActionType.VOLUME_PANEL -> Icons.Rounded.GraphicEq
    ActionType.CAMERA -> Icons.Rounded.PhotoCamera
    ActionType.QR_SCANNER -> Icons.Rounded.QrCodeScanner
    ActionType.ASSISTANT -> Icons.Rounded.Mic
    ActionType.OPEN_APP -> Icons.Rounded.Apps
    ActionType.OPEN_ACTIVITY -> Icons.AutoMirrored.Rounded.OpenInNew
    ActionType.OPEN_URL -> Icons.Rounded.Link
}

/** Ações agrupadas para o seletor. */
val actionGroups: List<Pair<String, List<ActionType>>> = listOf(
    "Navegação" to listOf(
        ActionType.BACK, ActionType.HOME, ActionType.RECENTS, ActionType.LAST_APP, ActionType.SPLIT_SCREEN,
    ),
    "Sistema" to listOf(
        ActionType.NOTIFICATIONS, ActionType.QUICK_SETTINGS, ActionType.SCREENSHOT, ActionType.LOCK,
        ActionType.POWER, ActionType.FLASHLIGHT, ActionType.ASSISTANT,
    ),
    "Música e volume" to listOf(
        ActionType.PLAY_PAUSE, ActionType.NEXT_TRACK, ActionType.PREV_TRACK,
        ActionType.VOLUME_UP, ActionType.VOLUME_DOWN, ActionType.VOLUME_PANEL,
    ),
    "Abrir" to listOf(
        ActionType.CAMERA, ActionType.QR_SCANNER, ActionType.OPEN_APP, ActionType.OPEN_ACTIVITY, ActionType.OPEN_URL,
    ),
    "Outros" to listOf(ActionType.NONE),
)

/** Ícones usados nas telas (centralizados aqui para não espalhar imports). */
object Ic {
    val Accessibility = Icons.Rounded.Accessibility
    val Add = Icons.Rounded.Add
    val Battery = Icons.Rounded.BatteryAlert
    val Block = Icons.Rounded.Block
    val Check = Icons.Rounded.Check
    val CheckCircle = Icons.Rounded.CheckCircle
    val Close = Icons.Rounded.Close
    val Gesture = Icons.Rounded.Gesture
    val Info = Icons.Rounded.Info
    val Palette = Icons.Rounded.Palette
    val Reset = Icons.Rounded.RestartAlt
    val Test = Icons.Rounded.Science
    val Touch = Icons.Rounded.TouchApp
    val Tune = Icons.Rounded.Tune
    val Warning = Icons.Rounded.Warning
}
