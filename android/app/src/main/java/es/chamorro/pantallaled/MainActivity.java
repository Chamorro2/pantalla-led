package es.chamorro.pantallaled;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AudioVizPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
