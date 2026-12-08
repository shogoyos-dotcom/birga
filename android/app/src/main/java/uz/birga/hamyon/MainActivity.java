package uz.birga.hamyon;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BillingPlugin.class);
        registerPlugin(AdsPlugin.class);
        registerPlugin(VoicePlugin.class);
        registerPlugin(BarcodePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
