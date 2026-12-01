package app.bordas

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.graphics.drawable.toBitmap
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlin.math.roundToInt

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { BordasTheme { MainScreen() } }
    }

    override fun onStop() {
        super.onStop()
        // o modo de teste vale só enquanto o app está aberto
        val prefs = Prefs(this)
        val c = prefs.config()
        if (c.dryRun) prefs.save(c.copy(dryRun = false))
    }
}

// Cores da marca (o mesmo azul do ícone)
private val LightColors = lightColorScheme(
    primary = Color(0xFF1E5FB4),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFD7E3FF),
    onPrimaryContainer = Color(0xFF001B3F),
    secondary = Color(0xFF555F71),
    secondaryContainer = Color(0xFFDAE2F9),
    onSecondaryContainer = Color(0xFF131C2B),
    tertiary = Color(0xFF8A5100),
    tertiaryContainer = Color(0xFFFFDCBE),
    onTertiaryContainer = Color(0xFF2C1600),
    background = Color(0xFFF9F9FF),
    surface = Color(0xFFF9F9FF),
    surfaceContainerLowest = Color(0xFFFFFFFF),
    surfaceContainerLow = Color(0xFFF3F3FA),
    surfaceContainer = Color(0xFFEDEDF4),
    surfaceContainerHigh = Color(0xFFE7E8EE),
    surfaceContainerHighest = Color(0xFFE2E2E9),
)

private val DarkColors = darkColorScheme(
    primary = Color(0xFFABC7FF),
    onPrimary = Color(0xFF002F65),
    primaryContainer = Color(0xFF00458E),
    onPrimaryContainer = Color(0xFFD7E3FF),
    secondary = Color(0xFFBDC7DC),
    secondaryContainer = Color(0xFF3E4759),
    onSecondaryContainer = Color(0xFFDAE2F9),
    tertiary = Color(0xFFFFB870),
    tertiaryContainer = Color(0xFF693C00),
    onTertiaryContainer = Color(0xFFFFDCBE),
    background = Color(0xFF111318),
    surface = Color(0xFF111318),
    surfaceContainerLowest = Color(0xFF0C0E13),
    surfaceContainerLow = Color(0xFF191C20),
    surfaceContainer = Color(0xFF1D2024),
    surfaceContainerHigh = Color(0xFF282A2F),
    surfaceContainerHighest = Color(0xFF33353A),
)

@Composable
fun BordasTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = if (isSystemInDarkTheme()) DarkColors else LightColors, content = content)
}

private sealed interface Picker {
    data class PickAction(val side: Side, val gesture: Gesture) : Picker
    data class PickApp(val side: Side, val gesture: Gesture, val forActivity: Boolean) : Picker
    data class PickActivity(val side: Side, val gesture: Gesture, val pkg: String, val appLabel: String) : Picker
    data class PickUrl(val side: Side, val gesture: Gesture) : Picker
    data object ExcludeApp : Picker
    data object ConfirmReset : Picker
}

private fun Context.open(intent: Intent) {
    runCatching { startActivity(intent) }
}

private fun isIgnoringBattery(ctx: Context): Boolean =
    ctx.getSystemService(PowerManager::class.java)?.isIgnoringBatteryOptimizations(ctx.packageName) ?: true

private fun versionName(ctx: Context): String =
    runCatching { ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName }.getOrNull() ?: ""

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainScreen() {
    val ctx = LocalContext.current
    val prefs = remember { Prefs(ctx) }
    var cfg by remember { mutableStateOf(prefs.config()) }
    var actions by remember { mutableStateOf(prefs.allActions()) }
    var side by rememberSaveable { mutableStateOf(Side.LEFT) }
    var picker by remember { mutableStateOf<Picker?>(null) }
    var serviceOn by remember { mutableStateOf(EdgeService.isEnabled(ctx)) }
    var batteryOk by remember { mutableStateOf(isIgnoringBattery(ctx)) }

    val lifecycle = LocalLifecycleOwner.current.lifecycle
    DisposableEffect(lifecycle) {
        val obs = LifecycleEventObserver { _, e ->
            if (e == Lifecycle.Event.ON_RESUME) {
                serviceOn = EdgeService.isEnabled(ctx)
                batteryOk = isIgnoringBattery(ctx)
                cfg = prefs.config() // pode ter mudado pelo bloco das configurações rápidas
            }
        }
        lifecycle.addObserver(obs)
        onDispose { lifecycle.removeObserver(obs) }
    }

    fun update(c: Config) {
        cfg = c
        prefs.save(c)
    }

    fun setAction(s: Side, g: Gesture, a: Action) {
        prefs.setAction(s, g, a)
        actions = prefs.allActions()
    }

    val scroll = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()
    Scaffold(
        modifier = Modifier.nestedScroll(scroll.nestedScrollConnection),
        topBar = {
            LargeTopAppBar(
                title = { Text("Bordas", fontWeight = FontWeight.SemiBold) },
                scrollBehavior = scroll,
                colors = TopAppBarDefaults.largeTopAppBarColors(
                    containerColor = MaterialTheme.colorScheme.surface,
                    scrolledContainerColor = MaterialTheme.colorScheme.surfaceContainer,
                ),
            )
        },
    ) { pad ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(pad),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            if (!serviceOn || !batteryOk) {
                item { SetupCard(serviceOn, batteryOk) }
            }
            if (serviceOn) {
                item { HeroCard(cfg) { update(cfg.copy(enabled = it)) } }
            }

            // ---------- Gestos ----------
            item {
                Section(Ic.Gesture, "Gestos", "Toque num gesto para escolher o que ele faz.") {
                    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                        Side.entries.forEachIndexed { i, s ->
                            SegmentedButton(
                                selected = side == s,
                                onClick = { side = s },
                                shape = SegmentedButtonDefaults.itemShape(i, Side.entries.size),
                            ) { Text("Borda ${s.label.lowercase()}") }
                        }
                    }
                    SwitchRow(
                        title = "Usar a borda ${side.label.lowercase()}",
                        checked = cfg.sideOn(side),
                        onChange = { update(if (side == Side.LEFT) cfg.copy(leftOn = it) else cfg.copy(rightOn = it)) },
                    )
                    GestureMap(side, cfg.sideOn(side), actions) { g -> picker = Picker.PickAction(side, g) }
                    AnimatedVisibility(cfg.longGestures) {
                        Column {
                            HorizontalDivider(Modifier.padding(vertical = 8.dp))
                            Text(
                                "Gestos longos",
                                style = MaterialTheme.typography.labelLarge,
                                color = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.padding(vertical = 4.dp),
                            )
                            Gesture.entries.filter { it.isLong }.forEach { g ->
                                val a = actions[side to g] ?: Action.NONE
                                ListItem(
                                    headlineContent = { Text(a.label, fontWeight = FontWeight.SemiBold) },
                                    supportingContent = { Text("${g.arrow(side)}  ${g.label}") },
                                    leadingContent = { ActionCircle(a, cfg.sideOn(side), 40.dp) },
                                    colors = ListItemDefaults.colors(containerColor = Color.Transparent),
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(16.dp))
                                        .clickable(enabled = cfg.sideOn(side)) { picker = Picker.PickAction(side, g) },
                                )
                            }
                        }
                    }
                }
            }

            // ---------- Alça ----------
            item {
                Section(Ic.Palette, "Alça", "Onde ela fica e como aparece. As mudanças valem na hora.") {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        HandlePreview(cfg)
                        Spacer(Modifier.width(16.dp))
                        Column(Modifier.weight(1f)) {
                            SliderRow("Posição", cfg.position, 5..95, "%") { update(cfg.copy(position = it)) }
                            SliderRow("Altura", cfg.heightDp, 60..600, " dp") { update(cfg.copy(heightDp = it)) }
                        }
                    }
                    if (cfg.heightDp > 200) {
                        Hint(
                            "Acima de 200 dp o \"voltar\" da navegação por gestos do Android pode disputar com a alça.",
                            warning = true,
                        )
                    }
                    SliderRow("Largura da área de toque", cfg.widthDp, 4..40, " dp") { update(cfg.copy(widthDp = it)) }
                    SliderRow(
                        "Visibilidade",
                        cfg.handleAlpha,
                        0..100,
                        "%",
                        valueText = if (cfg.handleAlpha == 0) "invisível" else null,
                    ) { update(cfg.copy(handleAlpha = it)) }
                    Hint("Em 0% a alça fica invisível, mas continua funcionando.")
                }
            }

            // ---------- Comportamento ----------
            item {
                Section(Ic.Tune, "Sensibilidade e retorno") {
                    SliderRow("Distância mínima do gesto", cfg.shortDp, 16..120, " dp") { update(cfg.copy(shortDp = it)) }
                    SwitchRow(
                        "Mostrar a seta do gesto",
                        cfg.showFeedback,
                        { update(cfg.copy(showFeedback = it)) },
                        "Ondulação com setinha saindo da borda, como o voltar do Android",
                    )
                    SwitchRow(
                        "Vibrar",
                        cfg.haptic,
                        { update(cfg.copy(haptic = it)) },
                        if (cfg.longGestures) "1 toque = gesto curto, 2º mais forte = longo" else "Vibra quando o gesto é reconhecido",
                    )
                    SwitchRow(
                        "Gestos longos",
                        cfg.longGestures,
                        { update(cfg.copy(longGestures = it)) },
                        "Arrastar mais longe no reto e nas diagonais vira outro gesto",
                    )
                    AnimatedVisibility(cfg.longGestures) {
                        SliderRow("Gesto longo a partir de", cfg.longPct, 15..80, "% da tela") { update(cfg.copy(longPct = it)) }
                    }
                    SwitchRow(
                        "Esconder com o teclado",
                        cfg.hideOnKeyboard,
                        { update(cfg.copy(hideOnKeyboard = it)) },
                        "A alça some enquanto o teclado está por cima dela, para não atrapalhar a digitação",
                    )
                    SwitchRow(
                        "Funcionar na horizontal",
                        cfg.landscape,
                        { update(cfg.copy(landscape = it)) },
                        "Desligado = não atrapalha vídeos e jogos",
                    )
                    SwitchRow(
                        "Avisar o nome da ação",
                        cfg.showToast,
                        { update(cfg.copy(showToast = it)) },
                        "Mostra uma mensagem rápida a cada gesto",
                    )
                }
            }

            // ---------- Pausar em apps ----------
            item {
                Section(Ic.Block, "Pausar nestes apps", "As alças somem enquanto um destes apps está aberto. Bom para jogos.") {
                    if (cfg.excluded.isEmpty()) {
                        Hint("Nenhum app por enquanto.")
                    }
                    cfg.excluded.sorted().forEach { pkg ->
                        ExcludedAppRow(pkg) { update(cfg.copy(excluded = cfg.excluded - pkg)) }
                    }
                    FilledTonalButton(onClick = { picker = Picker.ExcludeApp }) {
                        Icon(Ic.Add, null, Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Adicionar app")
                    }
                }
            }

            // ---------- Testar ----------
            item {
                Section(Ic.Test, "Testar os gestos") {
                    SwitchRow(
                        "Modo de teste",
                        cfg.dryRun,
                        { update(cfg.copy(dryRun = it)) },
                        "Faça os gestos aqui: a seta e o nome da ação aparecem, mas nada é executado. Desliga sozinho ao sair do app.",
                    )
                    if (!serviceOn) Hint("Ligue o serviço de acessibilidade para testar.", warning = true)
                }
            }

            // ---------- Ajuda ----------
            item { HelpCard(onReset = { picker = Picker.ConfirmReset }, version = versionName(ctx)) }
        }
    }

    when (val p = picker) {
        is Picker.PickAction -> ActionSheet(
            title = "${p.gesture.arrow(p.side)}  ${p.gesture.label}",
            subtitle = "Borda ${p.side.label.lowercase()}",
            current = actions[p.side to p.gesture]?.type,
            onDismiss = { picker = null },
            onPick = { t ->
                picker = when (t) {
                    ActionType.OPEN_APP -> Picker.PickApp(p.side, p.gesture, forActivity = false)
                    ActionType.OPEN_ACTIVITY -> Picker.PickApp(p.side, p.gesture, forActivity = true)
                    ActionType.OPEN_URL -> Picker.PickUrl(p.side, p.gesture)
                    else -> {
                        setAction(p.side, p.gesture, Action(t))
                        null
                    }
                }
            },
        )
        is Picker.PickApp -> AppPickerDialog(
            allApps = p.forActivity,
            onDismiss = { picker = null },
            onPick = { app ->
                picker = if (p.forActivity) {
                    Picker.PickActivity(p.side, p.gesture, app.pkg, app.label)
                } else {
                    setAction(p.side, p.gesture, Action(ActionType.OPEN_APP, app.pkg, app.label))
                    null
                }
            },
        )
        is Picker.PickActivity -> ActivityPickerDialog(
            pkg = p.pkg,
            appLabel = p.appLabel,
            onDismiss = { picker = null },
            onPick = { act ->
                val name = if (act.label.isBlank() || act.label == p.appLabel) "${p.appLabel} (${act.shortName})"
                else "${p.appLabel}: ${act.label}"
                setAction(p.side, p.gesture, Action(ActionType.OPEN_ACTIVITY, "${p.pkg}/${act.cls}", name))
                picker = null
            },
        )
        is Picker.PickUrl -> UrlDialog(
            onDismiss = { picker = null },
            onSave = { url, name ->
                setAction(p.side, p.gesture, Action(ActionType.OPEN_URL, url, name))
                picker = null
            },
        )
        Picker.ExcludeApp -> AppPickerDialog(
            allApps = false,
            onDismiss = { picker = null },
            onPick = { app ->
                update(cfg.copy(excluded = cfg.excluded + app.pkg))
                picker = null
            },
        )
        Picker.ConfirmReset -> AlertDialog(
            onDismissRequest = { picker = null },
            icon = { Icon(Ic.Reset, null) },
            title = { Text("Restaurar o padrão?") },
            text = { Text("Todas as ações e ajustes voltam ao original. Isso não pode ser desfeito.") },
            confirmButton = {
                TextButton(onClick = {
                    prefs.reset()
                    cfg = prefs.config()
                    actions = prefs.allActions()
                    picker = null
                }) { Text("Restaurar") }
            },
            dismissButton = { TextButton(onClick = { picker = null }) { Text("Cancelar") } },
        )
        null -> Unit
    }
}

/** Adiciona o Bordas ao Obtainium já filtrando as releases "Bordas …" (o repositório também tem as do Datum). */
private const val OBTAINIUM_URL =
    "https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22app.bordas.gestos%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2Frafaelpalvador%2Fapp-datalearning%22%2C%22author%22%3A%22rafaelpalvador%22%2C%22name%22%3A%22Bordas%22%2C%22preferredApkIndex%22%3A0%2C%22additionalSettings%22%3A%22%7B%5C%22includePrereleases%5C%22%3Afalse%2C%5C%22fallbackToOlderReleases%5C%22%3Atrue%2C%5C%22filterReleaseTitlesByRegEx%5C%22%3A%5C%22%5EBordas%5C%22%2C%5C%22filterReleaseNotesByRegEx%5C%22%3A%5C%22%5C%22%2C%5C%22verifyLatestTag%5C%22%3Afalse%2C%5C%22dontSortReleasesList%5C%22%3Afalse%2C%5C%22useLatestAssetDateAsReleaseDate%5C%22%3Afalse%2C%5C%22trackOnly%5C%22%3Afalse%2C%5C%22versionExtractionRegEx%5C%22%3A%5C%22%5C%22%2C%5C%22matchGroupToUse%5C%22%3A%5C%22%5C%22%2C%5C%22versionDetection%5C%22%3Atrue%2C%5C%22releaseDateAsVersion%5C%22%3Afalse%2C%5C%22apkFilterRegEx%5C%22%3A%5C%22%5EBordas%5C%22%2C%5C%22invertAPKFilter%5C%22%3Afalse%2C%5C%22autoApkFilterByArch%5C%22%3Atrue%2C%5C%22appName%5C%22%3A%5C%22Bordas%5C%22%2C%5C%22exemptFromBackgroundUpdates%5C%22%3Afalse%2C%5C%22skipUpdateNotifications%5C%22%3Afalse%2C%5C%22about%5C%22%3A%5C%22%5C%22%7D%22%7D"

// ======================= Blocos da tela =======================

@Composable
private fun Section(
    icon: ImageVector,
    title: String,
    subtitle: String? = null,
    content: @Composable () -> Unit,
) {
    Card(
        shape = RoundedCornerShape(28.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow),
    ) {
        Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(22.dp))
                Spacer(Modifier.width(10.dp))
                Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            }
            if (subtitle != null) {
                Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Spacer(Modifier.height(4.dp))
            content()
        }
    }
}

@Composable
private fun HeroCard(cfg: Config, onToggle: (Boolean) -> Unit) {
    val on = cfg.enabled
    val sides = listOfNotNull("esquerda".takeIf { cfg.leftOn }, "direita".takeIf { cfg.rightOn })
    Card(
        shape = RoundedCornerShape(28.dp),
        colors = CardDefaults.cardColors(
            containerColor = if (on) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerHigh,
        ),
        modifier = Modifier.clickable { onToggle(!on) },
    ) {
        Row(Modifier.padding(20.dp), verticalAlignment = Alignment.CenterVertically) {
            Surface(
                shape = CircleShape,
                color = if (on) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                modifier = Modifier.size(52.dp),
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(Ic.Touch, null, tint = MaterialTheme.colorScheme.surface, modifier = Modifier.size(28.dp))
                }
            }
            Spacer(Modifier.width(16.dp))
            Column(Modifier.weight(1f)) {
                Text(
                    if (on) "Gestos ligados" else "Gestos pausados",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(
                    when {
                        !on -> "Toque para ligar"
                        sides.isEmpty() -> "Nenhuma borda ativa"
                        else -> "Borda ${sides.joinToString(" e ")}" + if (cfg.excluded.isNotEmpty()) " · pausa em ${cfg.excluded.size} app(s)" else ""
                    },
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
            Switch(checked = on, onCheckedChange = onToggle)
        }
    }
}

@Composable
private fun SetupCard(serviceOn: Boolean, batteryOk: Boolean) {
    val ctx = LocalContext.current
    Card(
        shape = RoundedCornerShape(28.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.tertiaryContainer),
    ) {
        Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Text("Falta pouco", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            Step(
                done = serviceOn,
                icon = Ic.Accessibility,
                title = "Ligar o serviço de acessibilidade",
                text = "É ele que coloca a alça por cima dos apps e executa as ações. Só recebe os toques na alça e vê se o teclado está aberto; não lê o conteúdo da tela.",
                button = "Abrir Acessibilidade",
                onClick = { ctx.open(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) },
                extra = {
                    Text(
                        "Bloqueado (\"configuração restrita\")? Em Informações do app, toque em ⋮ e em \"Permitir configurações restritas\".",
                        style = MaterialTheme.typography.bodySmall,
                    )
                    TextButton(
                        onClick = {
                            ctx.open(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${ctx.packageName}")))
                        },
                        contentPadding = PaddingValues(0.dp),
                    ) { Text("Informações do app") }
                },
            )
            Step(
                done = batteryOk,
                icon = Ic.Battery,
                title = "Não deixar a bateria desligar os gestos",
                text = "No Honor, também coloque o Bordas em Bateria › Inicialização de apps › Gerenciar manualmente.",
                button = "Liberar bateria",
                onClick = {
                    ctx.open(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${ctx.packageName}")))
                },
            )
        }
    }
}

@Composable
private fun Step(
    done: Boolean,
    icon: ImageVector,
    title: String,
    text: String,
    button: String,
    onClick: () -> Unit,
    extra: @Composable () -> Unit = {},
) {
    Row {
        Icon(
            if (done) Ic.CheckCircle else icon,
            null,
            tint = if (done) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onTertiaryContainer,
            modifier = Modifier.size(26.dp),
        )
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            if (done) {
                Text("Pronto", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.primary)
            } else {
                Text(text, style = MaterialTheme.typography.bodyMedium)
                Button(onClick = onClick) { Text(button) }
                extra()
            }
        }
    }
}

@Composable
private fun SliderRow(
    title: String,
    value: Int,
    range: IntRange,
    unit: String,
    valueText: String? = null,
    onChange: (Int) -> Unit,
) {
    Column {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(title, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
            Text(
                valueText ?: "$value$unit",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.primary,
            )
        }
        Slider(
            value = value.toFloat(),
            onValueChange = { onChange(it.roundToInt()) },
            valueRange = range.first.toFloat()..range.last.toFloat(),
        )
    }
}

@Composable
private fun SwitchRow(title: String, checked: Boolean, onChange: (Boolean) -> Unit, subtitle: String? = null) {
    Row(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .clickable { onChange(!checked) }
            .padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge)
            if (subtitle != null) {
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        Spacer(Modifier.width(12.dp))
        Switch(checked = checked, onCheckedChange = onChange)
    }
}

@Composable
private fun Hint(text: String, warning: Boolean = false) {
    Row(verticalAlignment = Alignment.Top) {
        Icon(
            if (warning) Ic.Warning else Ic.Info,
            null,
            tint = if (warning) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.outline,
            modifier = Modifier.size(16.dp).padding(top = 2.dp),
        )
        Spacer(Modifier.width(8.dp))
        Text(text, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun ExcludedAppRow(pkg: String, onRemove: () -> Unit) {
    val ctx = LocalContext.current
    val info = remember(pkg) {
        val pm = ctx.packageManager
        runCatching {
            val ai = pm.getApplicationInfo(pkg, 0)
            pm.getApplicationLabel(ai).toString() to pm.getApplicationIcon(ai).toBitmap(96, 96).asImageBitmap()
        }.getOrNull()
    }
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
        if (info != null) {
            Image(info.second, null, Modifier.size(36.dp))
        } else {
            Spacer(Modifier.size(36.dp))
        }
        Spacer(Modifier.width(12.dp))
        Text(info?.first ?: pkg, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
        IconButton(onClick = onRemove) { Icon(Ic.Close, "Remover") }
    }
}

@Composable
private fun HelpCard(onReset: () -> Unit, version: String) {
    Section(Ic.Info, "Dicas") {
        Hint("Comece o gesto em cima da alça e arraste: reto, nas diagonais, ou para cima e para baixo rente à borda.")
        Hint("Puxe as configurações rápidas e adicione o bloco \"Gestos de borda\" para pausar e ligar sem abrir o app.")
        Hint(
            "Se o \"voltar\" do sistema aparecer no lugar do seu gesto, deixe a alça com até 200 dp ou reduza a " +
                "sensibilidade do gesto de voltar nas configurações de navegação.",
        )
        Hint("\"Abrir uma tela de um app\" abre telas internas, como o leitor de QR do sistema: busque por scan ou qr.")
        Spacer(Modifier.height(4.dp))
        val ctx = LocalContext.current
        FilledTonalButton(onClick = { ctx.open(Intent(Intent.ACTION_VIEW, Uri.parse(OBTAINIUM_URL))) }) {
            Text("Receber atualizações pelo Obtainium")
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            OutlinedButton(onClick = onReset) {
                Icon(Ic.Reset, null, Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("Restaurar padrão")
            }
            Spacer(Modifier.weight(1f))
            Text("Bordas $version", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.outline)
        }
    }
}

// ======================= Seletor de ação =======================

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ActionSheet(
    title: String,
    subtitle: String,
    current: ActionType?,
    onDismiss: () -> Unit,
    onPick: (ActionType) -> Unit,
) {
    val state = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = state) {
        Column(Modifier.padding(horizontal = 24.dp)) {
            Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Spacer(Modifier.height(8.dp))
        LazyColumn(contentPadding = PaddingValues(start = 12.dp, end = 12.dp, bottom = 24.dp)) {
            actionGroups.forEach { (group, types) ->
                val list = types.filter { Build.VERSION.SDK_INT >= it.minSdk }
                item(key = "g_$group") {
                    Text(
                        group,
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.padding(start = 12.dp, top = 16.dp, bottom = 4.dp),
                    )
                }
                items(list, key = { it.name }) { t ->
                    val selected = t == current
                    ListItem(
                        headlineContent = { Text(t.label, fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal) },
                        leadingContent = {
                            Icon(
                                t.icon(),
                                null,
                                tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        },
                        trailingContent = { if (selected) Icon(Ic.Check, null, tint = MaterialTheme.colorScheme.primary) },
                        colors = ListItemDefaults.colors(
                            containerColor = if (selected) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.5f) else Color.Transparent,
                        ),
                        modifier = Modifier.clip(RoundedCornerShape(16.dp)).clickable { onPick(t) },
                    )
                }
            }
        }
    }
}
