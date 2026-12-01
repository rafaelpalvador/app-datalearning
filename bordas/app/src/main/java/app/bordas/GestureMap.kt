package app.bordas

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.absoluteOffset
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.core.graphics.drawable.toBitmap

private data class Slot(val gesture: Gesture, val x: Dp, val y: Dp)

/** Posição de cada gesto no mapa: um arco saindo da borda, como os próprios gestos. */
private val slots = listOf(
    Slot(Gesture.ALONG_UP, 14.dp, (-124).dp),
    Slot(Gesture.DIAG_UP_SHORT, 72.dp, (-62).dp),
    Slot(Gesture.STRAIGHT_SHORT, 100.dp, 0.dp),
    Slot(Gesture.DIAG_DOWN_SHORT, 72.dp, 62.dp),
    Slot(Gesture.ALONG_DOWN, 14.dp, 124.dp),
)

private val CIRCLE = 48.dp
private val MAP_HEIGHT = 312.dp

/**
 * Mapa visual dos 5 gestos de uma borda: a alça na borda e cada gesto como um
 * "botão" no fim do seu raio, com o ícone e o nome da ação. Toque para trocar.
 */
@Composable
fun GestureMap(
    side: Side,
    enabled: Boolean,
    actions: Map<Pair<Side, Gesture>, Action>,
    onClick: (Gesture) -> Unit,
) {
    val left = side == Side.LEFT
    val line = MaterialTheme.colorScheme.outlineVariant
    val handle = MaterialTheme.colorScheme.primary
    BoxWithConstraints(Modifier.fillMaxWidth().height(MAP_HEIGHT)) {
        val full = maxWidth
        val center = MAP_HEIGHT / 2

        // raios tracejados saindo da alça
        Canvas(Modifier.fillMaxSize()) {
            val oy = center.toPx()
            val ox = if (left) 0f else size.width
            val dash = PathEffect.dashPathEffect(floatArrayOf(6.dp.toPx(), 6.dp.toPx()))
            slots.forEach { s ->
                val cx = (s.x + CIRCLE / 2).toPx()
                val x = if (left) cx else size.width - cx
                drawLine(line, Offset(ox, oy), Offset(x, oy + s.y.toPx()), 1.5.dp.toPx(), StrokeCap.Round, dash)
            }
            val w = 5.dp.toPx()
            val h = 72.dp.toPx()
            drawRoundRect(
                color = if (enabled) handle else line,
                topLeft = Offset(if (left) 0f else size.width - w, oy - h / 2),
                size = Size(w, h),
                cornerRadius = CornerRadius(w / 2),
            )
        }

        slots.forEach { s ->
            val action = actions[side to s.gesture] ?: Action.NONE
            val rowWidth = full - s.x
            Row(
                modifier = Modifier
                    .absoluteOffset(x = if (left) s.x else 0.dp, y = center + s.y - CIRCLE / 2)
                    .width(rowWidth)
                    .clip(RoundedCornerShape(CIRCLE / 2))
                    .clickable(enabled = enabled) { onClick(s.gesture) },
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = if (left) Arrangement.Start else Arrangement.End,
            ) {
                if (left) {
                    ActionCircle(action, enabled)
                    SlotLabel(side, s.gesture, action, enabled, TextAlign.Start, Modifier.weight(1f).padding(start = 10.dp))
                } else {
                    SlotLabel(side, s.gesture, action, enabled, TextAlign.End, Modifier.weight(1f).padding(end = 10.dp))
                    ActionCircle(action, enabled)
                }
            }
        }
    }
}

@Composable
private fun SlotLabel(side: Side, g: Gesture, action: Action, enabled: Boolean, align: TextAlign, modifier: Modifier) {
    val none = action.type == ActionType.NONE
    Column(modifier) {
        Text(
            "${g.arrow(side)}  ${g.label}",
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.outline,
            textAlign = align,
            maxLines = 1,
            modifier = Modifier.fillMaxWidth(),
        )
        Text(
            action.label,
            style = MaterialTheme.typography.bodyLarge,
            fontWeight = FontWeight.SemiBold,
            color = when {
                !enabled -> MaterialTheme.colorScheme.outline
                none -> MaterialTheme.colorScheme.onSurfaceVariant
                else -> MaterialTheme.colorScheme.onSurface
            },
            textAlign = align,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.fillMaxWidth(),
        )
    }
}

@Composable
fun ActionCircle(action: Action, enabled: Boolean = true, size: Dp = CIRCLE) {
    val none = action.type == ActionType.NONE
    Surface(
        shape = CircleShape,
        color = when {
            !enabled || none -> MaterialTheme.colorScheme.surfaceContainerHighest
            else -> MaterialTheme.colorScheme.primaryContainer
        },
        modifier = Modifier.size(size),
    ) {
        Box(contentAlignment = Alignment.Center) {
            ActionGlyph(
                action,
                if (!enabled || none) MaterialTheme.colorScheme.outline else MaterialTheme.colorScheme.onPrimaryContainer,
            )
        }
    }
}

/** Ícone da ação; para "abrir app", o ícone do próprio app. */
@Composable
fun ActionGlyph(action: Action, tint: Color) {
    if (action.type == ActionType.OPEN_APP) {
        val ctx = LocalContext.current
        val bmp = remember(action.param) {
            runCatching { ctx.packageManager.getApplicationIcon(action.param).toBitmap(96, 96).asImageBitmap() }.getOrNull()
        }
        if (bmp != null) {
            Image(bitmap = bmp, contentDescription = null, modifier = Modifier.size(30.dp))
            return
        }
    }
    Icon(action.type.icon(), contentDescription = null, tint = tint, modifier = Modifier.size(24.dp))
}

/** Celular em miniatura mostrando onde as alças ficam e o tamanho delas. */
@Composable
fun HandlePreview(cfg: Config, modifier: Modifier = Modifier) {
    val conf = LocalConfiguration.current
    val screenH = maxOf(conf.screenHeightDp, conf.screenWidthDp).toFloat().coerceAtLeast(1f)
    val screenW = minOf(conf.screenHeightDp, conf.screenWidthDp).toFloat().coerceAtLeast(1f)
    val body = MaterialTheme.colorScheme.surfaceContainerHighest
    val frame = MaterialTheme.colorScheme.outline
    val handle = MaterialTheme.colorScheme.primary
    Canvas(modifier.width(84.dp).height(172.dp)) {
        val r = CornerRadius(14.dp.toPx())
        drawRoundRect(body, cornerRadius = r)
        drawRoundRect(frame, cornerRadius = r, style = Stroke(2.dp.toPx()))
        // "tela" com uma barrinha de status
        drawRoundRect(
            frame.copy(alpha = 0.35f),
            topLeft = Offset(size.width * 0.38f, 6.dp.toPx()),
            size = Size(size.width * 0.24f, 3.dp.toPx()),
            cornerRadius = CornerRadius(2.dp.toPx()),
        )
        val h = (cfg.heightDp / screenH * size.height).coerceIn(4.dp.toPx(), size.height)
        val w = (cfg.widthDp / screenW * size.width).coerceAtLeast(3.dp.toPx())
        val cy = size.height * cfg.position / 100f
        val top = (cy - h / 2).coerceIn(0f, size.height - h)
        val alpha = 0.3f + 0.7f * cfg.handleAlpha / 100f
        val color = handle.copy(alpha = if (cfg.enabled) alpha else 0.2f)
        if (cfg.leftOn) {
            drawRoundRect(color, topLeft = Offset(0f, top), size = Size(w, h), cornerRadius = CornerRadius(w / 2))
        }
        if (cfg.rightOn) {
            drawRoundRect(color, topLeft = Offset(size.width - w, top), size = Size(w, h), cornerRadius = CornerRadius(w / 2))
        }
    }
}
