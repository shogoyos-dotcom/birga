package uz.birga.hamyon;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

@CapacitorPlugin(name = "Voice", permissions = {
    @Permission(alias = "microphone", strings = {Manifest.permission.RECORD_AUDIO})
})
public class VoicePlugin extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable timeout = () -> finish(null, "timeout");
    private SpeechRecognizer recognizer;
    private PluginCall active;
    private boolean foreground = true;
    private boolean permissionReady;

    private boolean onDevice() {
        return Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext());
    }

    @PluginMethod
    public void availability(PluginCall call) {
        getActivity().runOnUiThread(() -> call.resolve(new JSObject()
            .put("local", onDevice())
            .put("system", SpeechRecognizer.isRecognitionAvailable(getContext()))));
    }

    @PluginMethod
    public void record(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (!foreground || active != null) {
                call.reject("unavailable");
                return;
            }
            String language = call.getString("language", "");
            String mode = call.getString("mode", "");
            if ((!language.equals("uz-UZ") && !language.equals("ru-RU") && !language.equals("en-US"))
                || (!"local".equals(mode) && !"system".equals(mode))) {
                call.reject("invalid_options");
                return;
            }
            if ("system".equals(mode) && !Boolean.TRUE.equals(call.getBoolean("remoteConsent"))) {
                call.reject("consent_required");
                return;
            }
            active = call;
            main.postDelayed(timeout, 20_000);
            if (getPermissionState("microphone") != PermissionState.GRANTED) {
                requestPermissionForAlias("microphone", call, "microphoneResult");
            } else {
                begin(call);
            }
        });
    }

    @PermissionCallback
    private void microphoneResult(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (active != call) return;
            if (getPermissionState("microphone") != PermissionState.GRANTED) finish(null, "permission_denied");
            else if (foreground) begin(call);
            else permissionReady = true;
        });
    }

    private void begin(PluginCall call) {
        if (active != call || !foreground) return;
        boolean local = "local".equals(call.getString("mode"));
        if (local ? !onDevice() : !SpeechRecognizer.isRecognitionAvailable(getContext())) {
            finish(null, "unavailable");
            return;
        }
        try {
            recognizer = local ? SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext())
                : SpeechRecognizer.createSpeechRecognizer(getContext());
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle params) {}
                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float rms) {}
                @Override public void onBufferReceived(byte[] buffer) {}
                @Override public void onEndOfSpeech() {}
                @Override public void onPartialResults(Bundle results) {
                    if (active != call || !foreground) return;
                    String requestId = call.getString("requestId");
                    ArrayList<String> choices = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (requestId == null || choices == null || choices.isEmpty()) return;
                    String text = choices.get(0);
                    notifyListeners("partial", new JSObject().put("requestId", requestId)
                        .put("text", text.substring(0, Math.min(400, text.length()))));
                }
                @Override public void onEvent(int type, Bundle params) {}

                @Override public void onError(int code) {
                    if (active != call) return;
                    if (code == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) finish(null, "permission_denied");
                    else if (code == SpeechRecognizer.ERROR_NETWORK || code == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                        finish(null, "network");
                    } else if (code == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) finish(null, "recognizer_busy");
                    else if (code == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) finish(null, "silence");
                    else if (code == SpeechRecognizer.ERROR_NO_MATCH) finish(null, "no_match");
                    else finish(null, "recognition_failed");
                }

                @Override public void onResults(Bundle results) {
                    if (active != call) return;
                    ArrayList<String> choices = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    String transcript = choices == null || choices.isEmpty() ? "" : choices.get(0).trim();
                    if (transcript.isEmpty()) finish(null, "recognition_failed");
                    else finish(transcript.substring(0, Math.min(400, transcript.length())), null);
                }
            });
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("language"));
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, call.getString("requestId") != null);
            recognizer.startListening(intent);
        } catch (RuntimeException error) {
            finish(null, "unavailable");
        }
    }

    private void finish(String transcript, String error) {
        main.removeCallbacks(timeout);
        PluginCall call = active;
        active = null;
        permissionReady = false;
        SpeechRecognizer current = recognizer;
        recognizer = null;
        if (current != null) {
            try { current.cancel(); } catch (RuntimeException ignored) {}
            try { current.destroy(); } catch (RuntimeException ignored) {}
        }
        if (call == null) return;
        if (error != null) call.reject(error);
        else call.resolve(new JSObject().put("text", transcript));
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                if (recognizer != null) recognizer.stopListening();
                call.resolve();
            } catch (RuntimeException error) {
                finish(null, "recognition_failed");
                call.reject("recognition_failed");
            }
        });
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            finish(null, "cancelled");
            call.resolve();
        });
    }

    @Override protected void handleOnResume() {
        foreground = true;
        if (permissionReady && active != null) {
            permissionReady = false;
            begin(active);
        }
    }

    @Override protected void handleOnPause() {
        foreground = false;
        // Android may pause the activity while the permission prompt is shown.
        if (recognizer != null) finish(null, "cancelled");
    }

    @Override protected void handleOnDestroy() {
        foreground = false;
        finish(null, "cancelled");
    }
}
