package es.chamorro.pantallaled;

import android.Manifest;
import android.media.audiofx.Visualizer;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Lee el espectro de lo que suena en el móvil (Spotify, YouTube…) con el Visualizer de Android
 * sobre la mezcla de salida (sesión 0). No graba nada: solo da la energía por frecuencia.
 */
@CapacitorPlugin(
    name = "AudioViz",
    permissions = { @Permission(alias = "audio", strings = { Manifest.permission.RECORD_AUDIO }) }
)
public class AudioVizPlugin extends Plugin {
    private Visualizer viz;

    @PluginMethod
    public void start(PluginCall call) {
        if (getPermissionState("audio") != PermissionState.GRANTED) {
            requestPermissionForAlias("audio", call, "audioPermiso");
            return;
        }
        abrir(call);
    }

    @PermissionCallback
    private void audioPermiso(PluginCall call) {
        if (getPermissionState("audio") == PermissionState.GRANTED) abrir(call);
        else call.reject("Sin permiso de audio: actívalo en Ajustes de Android > Apps > Pantalla LED > Permisos");
    }

    private void abrir(PluginCall call) {
        try {
            if (viz == null) {
                viz = new Visualizer(0);
                viz.setEnabled(false);
                int[] rango = Visualizer.getCaptureSizeRange();
                viz.setCaptureSize(Math.min(1024, rango[1]));
                viz.setScalingMode(Visualizer.SCALING_MODE_NORMALIZED);
            }
            viz.setEnabled(true);
            JSObject r = new JSObject();
            r.put("samplingRate", viz.getSamplingRate() / 1000);
            call.resolve(r);
        } catch (Exception e) {
            cerrar();
            call.reject("Este móvil no deja leer el audio: " + e.getMessage());
        }
    }

    @PluginMethod
    public void read(PluginCall call) {
        if (viz == null) {
            call.reject("El visualizador está parado");
            return;
        }
        byte[] fft = new byte[viz.getCaptureSize()];
        try {
            viz.getFft(fft);
        } catch (Exception e) {
            call.reject(e.getMessage());
            return;
        }
        try {
            // magnitud x10 como entero (JSONArray.put(double) puede lanzar excepción)
            JSArray mag = new JSArray();
            int n = fft.length / 2;
            for (int k = 1; k < n; k++) {
                mag.put((int) Math.round(10 * Math.hypot(fft[2 * k], fft[2 * k + 1])));
            }
            JSObject r = new JSObject();
            r.put("mag", mag);
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        cerrar();
        call.resolve();
    }

    private void cerrar() {
        if (viz != null) {
            try { viz.setEnabled(false); } catch (Exception ignored) { }
            viz.release();
            viz = null;
        }
    }

    @Override
    protected void handleOnDestroy() {
        cerrar();
    }
}
