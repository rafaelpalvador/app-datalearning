package app.bordas

import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/** Bloco nas configurações rápidas: toque para pausar ou ligar os gestos. */
class GesturesTile : TileService() {

    override fun onStartListening() {
        super.onStartListening()
        update()
    }

    override fun onClick() {
        super.onClick()
        val prefs = Prefs(this)
        val c = prefs.config()
        prefs.save(c.copy(enabled = !c.enabled))
        update()
    }

    private fun update() {
        val tile = qsTile ?: return
        val cfg = Prefs(this).config()
        val serviceOn = EdgeService.isEnabled(this)
        tile.state = if (serviceOn && cfg.enabled) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        if (Build.VERSION.SDK_INT >= 29) {
            tile.subtitle = when {
                !serviceOn -> "Serviço desligado"
                cfg.enabled -> "Ligados"
                else -> "Pausados"
            }
        }
        tile.updateTile()
    }
}
