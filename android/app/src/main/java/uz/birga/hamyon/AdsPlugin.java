package uz.birga.hamyon;

import android.os.Bundle;
import android.view.View;
import android.widget.FrameLayout;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.ads.mediation.admob.AdMobAdapter;
import com.google.android.gms.ads.*;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

@CapacitorPlugin(name = "Ads")
public class AdsPlugin extends Plugin {
    private static final String TEST_BANNER = "ca-app-pub-3940256099942544/6300978111";
    private AdView banner;
    private int generation;

    @PluginMethod
    public void prepare(PluginCall call) {
        if (!BuildConfig.DEBUG) {
            call.reject("test banners require a debug build");
            return;
        }
        getActivity().runOnUiThread(() -> {
            clear();
            int request = generation;
            var consent = UserMessagingPlatform.getConsentInformation(getContext());
            consent.requestConsentInfoUpdate(getActivity(), new ConsentRequestParameters.Builder().build(),
                () -> {
                    if (request != generation) { call.reject("banner cancelled"); return; }
                    UserMessagingPlatform.loadAndShowConsentFormIfRequired(getActivity(), error -> {
                        if (request != generation || error != null || !consent.canRequestAds()) {
                            call.reject("ads consent unavailable");
                            return;
                        }
                        loadBanner(call, request);
                    });
                }, error -> call.reject("ads consent unavailable"));
        });
    }

    private void loadBanner(PluginCall call, int request) {
        AdView view = new AdView(getActivity());
        banner = view;
        view.setAdUnitId(TEST_BANNER);
        view.setAdSize(AdSize.BANNER);
        view.setVisibility(View.GONE);
        int width = AdSize.BANNER.getWidthInPixels(getContext());
        int height = AdSize.BANNER.getHeightInPixels(getContext());
        ((FrameLayout) getActivity().findViewById(android.R.id.content))
            .addView(view, new FrameLayout.LayoutParams(width, height));
        view.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (request == generation) call.resolve(new JSObject().put("height", 50));
                else call.reject("banner cancelled");
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (request == generation) clear();
                call.reject("banner unavailable");
            }
        });
        Bundle npa = new Bundle();
        npa.putString("npa", "1");
        view.loadAd(new AdRequest.Builder().addNetworkExtrasBundle(AdMobAdapter.class, npa).build());
    }

    @PluginMethod
    public void place(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (banner != null) {
                Double top = call.getDouble("top");
                if (top == null) banner.setVisibility(View.GONE);
                else {
                    int[] web = new int[2];
                    int[] parent = new int[2];
                    getBridge().getWebView().getLocationOnScreen(web);
                    ((View) banner.getParent()).getLocationOnScreen(parent);
                    float density = getContext().getResources().getDisplayMetrics().density;
                    banner.setY(web[1] - parent[1] + (float) (top * density));
                    banner.setX((((View) banner.getParent()).getWidth() - banner.getLayoutParams().width) / 2f);
                    banner.setVisibility(View.VISIBLE);
                }
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void hide(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            clear();
            call.resolve();
        });
    }

    private void clear() {
        generation++;
        if (banner == null) return;
        ((FrameLayout) banner.getParent()).removeView(banner);
        banner.destroy();
        banner = null;
    }

    @Override
    protected void handleOnDestroy() {
        clear();
        super.handleOnDestroy();
    }
}
