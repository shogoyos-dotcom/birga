package uz.birga.hamyon;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Build;
import android.provider.Settings;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;

@CapacitorPlugin(name = "NativeBiometric")
public class SecureBiometricPlugin extends Plugin {
    private static final String STORE = "AndroidKeyStore";
    private static final String ALIAS = "birga.biometric.unlock.v1";
    private static final int STRONG = BiometricManager.Authenticators.BIOMETRIC_STRONG;
    private BiometricPrompt active;

    @PluginMethod
    public void isAvailable(PluginCall call) {
        int status = BiometricManager.from(getContext()).canAuthenticate(STRONG);
        call.resolve(new JSObject()
            .put("isAvailable", status == BiometricManager.BIOMETRIC_SUCCESS)
            .put("needsEnrollment", status == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED));
    }

    @PluginMethod
    public void openEnrollmentSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_SECURITY_SETTINGS);
        if (Build.VERSION.SDK_INT >= 30) {
            intent = new Intent(Settings.ACTION_BIOMETRIC_ENROLL)
                .putExtra(Settings.EXTRA_BIOMETRIC_AUTHENTICATORS_ALLOWED, STRONG);
        }
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException | SecurityException unavailable) {
            call.reject("biometric_settings_unavailable");
        }
    }

    private Cipher unlockCipher(boolean enroll) throws Exception {
        KeyStore store = KeyStore.getInstance(STORE);
        store.load(null);
        if (!store.containsAlias(ALIAS) || enroll) {
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, STORE);
            KeyGenParameterSpec.Builder params = new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_CBC)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_PKCS7)
                .setUserAuthenticationRequired(true);
            if (Build.VERSION.SDK_INT >= 30) params.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
            else params.setUserAuthenticationValidityDurationSeconds(-1);
            if (Build.VERSION.SDK_INT >= 24) params.setInvalidatedByBiometricEnrollment(true);
            generator.init(params.build());
            generator.generateKey();
        }
        Cipher cipher = Cipher.getInstance("AES/CBC/PKCS7Padding");
        cipher.init(Cipher.ENCRYPT_MODE, (SecretKey) store.getKey(ALIAS, null));
        return cipher;
    }

    @PluginMethod
    public void verifyIdentity(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (active != null) {
                call.reject("authentication_busy");
                return;
            }
            try {
                if (BiometricManager.from(getContext()).canAuthenticate(STRONG) != BiometricManager.BIOMETRIC_SUCCESS) {
                    call.reject("strong_biometrics_unavailable");
                    return;
                }
                Cipher cipher = unlockCipher(Boolean.TRUE.equals(call.getBoolean("enroll")));
                active = new BiometricPrompt(getActivity(), ContextCompat.getMainExecutor(getContext()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            active = null;
                            BiometricPrompt.CryptoObject object = result.getCryptoObject();
                            if (object == null || object.getCipher() != cipher) {
                                call.reject("keystore_authentication_required");
                                return;
                            }
                            try {
                                cipher.doFinal(new byte[16]);
                                call.resolve();
                            } catch (GeneralSecurityException | RuntimeException failure) {
                                call.reject("keystore_authentication_required");
                            }
                        }

                        @Override
                        public void onAuthenticationError(int error, CharSequence message) {
                            active = null;
                            call.reject("authentication_cancelled");
                        }
                    });
                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle("AllWallet")
                    .setSubtitle(call.getString("subtitle", ""))
                    .setAllowedAuthenticators(STRONG)
                    .setNegativeButtonText("PIN")
                    .build();
                active.authenticate(info, new BiometricPrompt.CryptoObject(cipher));
            } catch (KeyPermanentlyInvalidatedException invalidated) {
                active = null;
                call.reject("biometric_enrollment_changed");
            } catch (Exception failure) {
                active = null;
                call.reject("keystore_unavailable");
            }
        });
    }
}
