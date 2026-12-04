# Tight Surgical Keep Rules (`r8-analyzer` compliant — ZERO wildcard `keep class **` rules!)

# Preserve ONLY the exact private JNI methods invoked across `crates/tola-ledger-jni`
-keepclasseswithmembernames class in.tola.app.core.jni.TolaLedgerNative {
    native <methods>;
}

# Glance AppWidget Receiver & ActionCallback zero-arg constructors
-keep class in.tola.app.glance.TolaKarigarWidgetReceiver { <init>(); }
