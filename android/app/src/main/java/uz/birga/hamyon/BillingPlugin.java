package uz.birga.hamyon;

import com.android.billingclient.api.*;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;

@CapacitorPlugin(name = "Billing")
public class BillingPlugin extends Plugin implements PurchasesUpdatedListener {
    private BillingClient client;
    private PluginCall purchaseCall;

    private void connected(PluginCall call, Runnable action) {
        if (!BuildConfig.PLAY_BILLING_ENABLED || BuildConfig.DEBUG) {
            call.reject("billing disabled");
            return;
        }
        if (client == null) {
            client = BillingClient.newBuilder(getContext())
                .setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder()
                    .enableOneTimeProducts().enablePrepaidPlans().build())
                .enableAutoServiceReconnection()
                .build();
        }
        if (client.isReady()) {
            action.run();
            return;
        }
        client.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                if (ok(result)) action.run();
                else call.reject("billing connection unavailable");
            }
            @Override public void onBillingServiceDisconnected() {}
        });
    }

    private boolean ok(BillingResult result) {
        return result.getResponseCode() == BillingClient.BillingResponseCode.OK;
    }

    private boolean allowed(String id) {
        return "birga_premium".equals(id) || "birga_business".equals(id);
    }

    private void products(PluginCall call, List<String> ids, Consumer<List<ProductDetails>> next) {
        List<QueryProductDetailsParams.Product> products = new ArrayList<>();
        for (String id : ids) {
            if (allowed(id)) products.add(QueryProductDetailsParams.Product.newBuilder()
                .setProductId(id).setProductType(BillingClient.ProductType.SUBS).build());
        }
        if (products.isEmpty()) {
            call.reject("unknown subscription");
            return;
        }
        connected(call, () -> client.queryProductDetailsAsync(
            QueryProductDetailsParams.newBuilder().setProductList(products).build(),
            (result, details) -> {
                if (ok(result)) next.accept(details.getProductDetailsList());
                else call.reject("product details unavailable");
            }));
    }

    @PluginMethod
    public void queryProductDetails(PluginCall call) {
        products(call, List.of("birga_premium", "birga_business"), details -> {
            JSArray list = new JSArray();
            for (ProductDetails product : details) {
                JSArray offers = new JSArray();
                if (product.getSubscriptionOfferDetails() != null) {
                    for (ProductDetails.SubscriptionOfferDetails offer : product.getSubscriptionOfferDetails()) {
                        if (offer.getOfferId() != null) continue;
                        JSArray phases = new JSArray();
                        for (ProductDetails.PricingPhase phase : offer.getPricingPhases().getPricingPhaseList()) {
                            phases.put(new JSObject().put("formattedPrice", phase.getFormattedPrice()));
                        }
                        offers.put(new JSObject().put("basePlanId", offer.getBasePlanId())
                            .put("pricingPhases", new JSObject().put("pricingPhaseList", phases)));
                    }
                }
                list.put(new JSObject().put("productId", product.getProductId())
                    .put("subscriptionOfferDetails", offers));
            }
            call.resolve(new JSObject().put("products", list));
        });
    }

    private void owned(PluginCall call, Consumer<List<Purchase>> next) {
        connected(call, () -> client.queryPurchasesAsync(QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.SUBS).build(), (result, purchases) -> {
                if (ok(result)) next.accept(purchases);
                else call.reject("owned subscriptions unavailable");
            }));
    }

    @PluginMethod
    public void queryPurchases(PluginCall call) {
        owned(call, purchases -> {
            JSArray list = new JSArray();
            for (Purchase purchase : purchases) {
                if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                    list.put(new JSObject().put("purchaseToken", purchase.getPurchaseToken()));
                }
            }
            call.resolve(new JSObject().put("purchases", list));
        });
    }

    @PluginMethod public void purchase(PluginCall call) { launch(call, null); }

    @PluginMethod
    public void changeSubscription(PluginCall call) {
        String account = call.getString("obfuscatedAccountId");
        owned(call, purchases -> {
            List<Purchase> matches = new ArrayList<>();
            for (Purchase purchase : purchases) {
                AccountIdentifiers ids = purchase.getAccountIdentifiers();
                if (account != null && ids != null && account.equals(ids.getObfuscatedAccountId())
                    && purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED
                    && purchase.getProducts().stream().anyMatch(this::allowed)) matches.add(purchase);
            }
            if (matches.size() != 1) {
                call.reject("one existing subscription required");
                return;
            }
            launch(call, matches.get(0));
        });
    }

    private void launch(PluginCall call, Purchase previous) {
        String id = call.getString("productId");
        String plan = call.getString("basePlanId");
        String account = call.getString("obfuscatedAccountId");
        if (!allowed(id) || plan == null || account == null || !account.matches("[0-9a-f]{64}")) {
            call.reject("invalid purchase parameters");
            return;
        }
        products(call, List.of(id), details -> {
            if (details.isEmpty() || details.get(0).getSubscriptionOfferDetails() == null) {
                call.reject("subscription unavailable");
                return;
            }
            ProductDetails product = details.get(0);
            for (ProductDetails.SubscriptionOfferDetails offer : product.getSubscriptionOfferDetails()) {
                if (!plan.equals(offer.getBasePlanId()) || offer.getOfferId() != null) continue;
                BillingFlowParams.ProductDetailsParams.Builder item = BillingFlowParams.ProductDetailsParams
                    .newBuilder().setProductDetails(product).setOfferToken(offer.getOfferToken());
                BillingFlowParams.Builder flow = BillingFlowParams.newBuilder()
                    .setObfuscatedAccountId(account);
                if (previous != null) {
                    flow.setSubscriptionUpdateParams(BillingFlowParams.SubscriptionUpdateParams.newBuilder()
                        .setOldPurchaseToken(previous.getPurchaseToken()).build());
                    item.setSubscriptionProductReplacementParams(
                        BillingFlowParams.ProductDetailsParams.SubscriptionProductReplacementParams.newBuilder()
                            .setOldProductId(previous.getProducts().get(0))
                            .setReplacementMode(BillingFlowParams.ProductDetailsParams
                                .SubscriptionProductReplacementParams.ReplacementMode.WITHOUT_PRORATION).build());
                }
                flow.setProductDetailsParamsList(List.of(item.build()));
                getActivity().runOnUiThread(() -> {
                    if (purchaseCall != null) {
                        call.reject("purchase in progress");
                        return;
                    }
                    purchaseCall = call;
                    if (!ok(client.launchBillingFlow(getActivity(), flow.build()))) {
                        purchaseCall = null;
                        call.reject("purchase unavailable");
                    }
                });
                return;
            }
            call.reject("base plan unavailable");
        });
    }

    @Override
    public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        getActivity().runOnUiThread(() -> {
            PluginCall call = purchaseCall;
            purchaseCall = null;
            if (call == null) return;
            if (!ok(result) || purchases == null || purchases.size() != 1) {
                call.reject("purchase incomplete");
                return;
            }
            Purchase purchase = purchases.get(0);
            if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) {
                call.resolve(new JSObject().put("reason", "pending")
                    .put("purchaseToken", purchase.getPurchaseToken()));
                return;
            }
            call.resolve(new JSObject().put("purchaseToken", purchase.getPurchaseToken()));
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (client != null) client.endConnection();
        super.handleOnDestroy();
    }
}
