plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

// variável de ambiente vazia (secret não configurado) conta como ausente
fun env(name: String): String? = System.getenv(name)?.takeIf { it.isNotBlank() }

android {
    namespace = "app.bordas"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.bordas.gestos"
        minSdk = 26
        targetSdk = 35
        // versionCode cresce a cada build do CI para o Android aceitar atualizações
        versionCode = (env("VERSION_CODE") ?: "1").toInt()
        versionName = env("VERSION_NAME") ?: "1.0.0"
    }

    signingConfigs {
        create("release") {
            // Mesma chave de sideload do Datum (pública de propósito) ou a chave privada dos secrets.
            val ks = env("ANDROID_KEYSTORE_FILE")
            storeFile = file(ks ?: "${rootDir}/../android/keystore/datalingo-sideload.jks")
            storePassword = env("ANDROID_KEYSTORE_PASSWORD") ?: "datalingo"
            keyAlias = env("ANDROID_KEY_ALIAS") ?: "datalingo"
            keyPassword = env("ANDROID_KEY_PASSWORD") ?: "datalingo"
        }
    }

    buildTypes {
        release {
            // R8 remove o que não é usado (os ícones do Material são muitos)
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    buildFeatures { compose = true }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.12.01")
    implementation(composeBom)
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    testImplementation("junit:junit:4.13.2")
}
