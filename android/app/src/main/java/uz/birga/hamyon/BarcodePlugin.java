package uz.birga.hamyon;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.BinaryBitmap;
import com.google.zxing.DecodeHintType;
import com.google.zxing.MultiFormatReader;
import com.google.zxing.RGBLuminanceSource;
import com.google.zxing.Result;
import com.google.zxing.common.HybridBinarizer;
import java.util.EnumMap;
import java.util.EnumSet;

@CapacitorPlugin(name = "Barcode")
public class BarcodePlugin extends Plugin {
    @PluginMethod
    public void decode(PluginCall call) {
        String photo = call.getString("image", "");
        if (photo.isEmpty() || photo.length() > 12_000_000) {
            call.reject("invalid_image");
            return;
        }
        Bitmap bitmap = null;
        try {
            byte[] bytes = Base64.decode(photo, Base64.DEFAULT);
            BitmapFactory.Options options = new BitmapFactory.Options();
            options.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(bytes, 0, bytes.length, options);
            options.inSampleSize = 1;
            while (Math.max(options.outWidth, options.outHeight) / options.inSampleSize > 1600) {
                options.inSampleSize *= 2;
            }
            options.inJustDecodeBounds = false;
            bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length, options);
            if (bitmap == null) {
                call.reject("invalid_image");
                return;
            }
            EnumMap<DecodeHintType, Object> hints = new EnumMap<>(DecodeHintType.class);
            hints.put(DecodeHintType.TRY_HARDER, Boolean.TRUE);
            hints.put(DecodeHintType.POSSIBLE_FORMATS, EnumSet.of(BarcodeFormat.EAN_13,
                BarcodeFormat.EAN_8, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39,
                BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.QR_CODE));
            MultiFormatReader reader = new MultiFormatReader();
            for (int rotation = 0; rotation < 2; rotation++) {
                int width = bitmap.getWidth();
                int height = bitmap.getHeight();
                int[] pixels = new int[width * height];
                bitmap.getPixels(pixels, 0, width, 0, 0, width, height);
                try {
                    Result result = reader.decode(new BinaryBitmap(
                        new HybridBinarizer(new RGBLuminanceSource(width, height, pixels))), hints);
                    call.resolve(new JSObject().put("value", result.getText()).put("format", result.getBarcodeFormat().name()));
                    return;
                } catch (com.google.zxing.NotFoundException missing) {
                    if (rotation == 0) {
                        Matrix matrix = new Matrix();
                        matrix.postRotate(90);
                        Bitmap rotated = Bitmap.createBitmap(bitmap, 0, 0, width, height, matrix, true);
                        bitmap.recycle();
                        bitmap = rotated;
                    }
                }
            }
            call.reject("barcode_not_found");
        } catch (RuntimeException error) {
            call.reject("invalid_image");
        } finally {
            if (bitmap != null) bitmap.recycle();
        }
    }
}
