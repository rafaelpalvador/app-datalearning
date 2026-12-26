package app.datalingo.mobile;

import android.graphics.Color;
import android.view.Window;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Barras do sistema (status no topo, navegação embaixo) acompanhando o tema
// do app: fundo igual ao --bg da identidade Ink e ícones legíveis.
// O plugin StatusBar do Capacitor só cobre a barra de status, e no
// Android 15 (edge-to-edge) a cor das faixas vem do fundo da janela,
// por isso pintamos janela e barras juntos aqui.
@CapacitorPlugin(name = "SystemBars")
public class SystemBarsPlugin extends Plugin {

    // mesmos valores de --bg no celular (css/styles.css)
    private static final int BG_DARK = Color.parseColor("#000000");
    private static final int BG_LIGHT = Color.parseColor("#f6f5f1");

    @PluginMethod
    public void setTheme(PluginCall call) {
        boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", true));
        getActivity().runOnUiThread(() -> apply(dark));
        call.resolve();
    }

    private void apply(boolean dark) {
        Window window = getActivity().getWindow();
        int bg = dark ? BG_DARK : BG_LIGHT;
        window.setStatusBarColor(bg);
        window.setNavigationBarColor(bg);
        // área das margens edge-to-edge do Capacitor mostra o fundo da janela
        window.getDecorView().setBackgroundColor(bg);
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(window, window.getDecorView());
        // "light bars" = ícones escuros, para fundo claro
        controller.setAppearanceLightStatusBars(!dark);
        controller.setAppearanceLightNavigationBars(!dark);
    }
}
