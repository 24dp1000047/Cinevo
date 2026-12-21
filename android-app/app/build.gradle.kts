plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val cinevoUrl: String = (project.findProperty("CINEVO_URL") as String?) ?: "https://cinevo.local/"
val appVersionCode: Int = (project.findProperty("VERSION_CODE") as String?)?.toIntOrNull() ?: 1
val appVersionName: String = (project.findProperty("VERSION_NAME") as String?) ?: "1.0.0"

android {
    namespace = "com.cinevo.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.cinevo.app"
        minSdk = 21
        targetSdk = 34
        versionCode = appVersionCode
        versionName = appVersionName
        buildConfigField("String", "CINEVO_URL", "\"$cinevoUrl\"")
        buildConfigField(
            "String",
            "UPDATE_JSON_URL",
            "\"https://github.com/24dp1000047/Cinevo/releases/latest/download/version.json\""
        )
    }

    flavorDimensions += "device"
    productFlavors {
        create("mobile") {
            dimension = "device"
            resValue("string", "app_name", "Cinevo")
            buildConfigField("Boolean", "IS_TV", "false")
        }
        create("tv") {
            dimension = "device"
            applicationIdSuffix = ".tv"
            resValue("string", "app_name", "Cinevo TV")
            buildConfigField("Boolean", "IS_TV", "true")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    // Keep Next.js _next/ static directory inside APK assets (default AAPT2 ignores _* dirs!)
    androidResources {
        ignoreAssetsPattern = "!.svn:!.git:!.ds_store:!*.scc:.*:!CVS:!thumbs.db:!picasa.ini:!*~"
    }

    signingConfigs {
        val storePath = System.getenv("RELEASE_STORE_FILE") ?: (project.findProperty("RELEASE_STORE_FILE") as String?)
        if (!storePath.isNullOrBlank() && file(storePath).exists()) {
            create("release") {
                storeFile = file(storePath)
                storePassword = System.getenv("RELEASE_STORE_PASSWORD") ?: (project.findProperty("RELEASE_STORE_PASSWORD") as String?) ?: ""
                keyAlias = System.getenv("RELEASE_KEY_ALIAS") ?: (project.findProperty("RELEASE_KEY_ALIAS") as String?) ?: ""
                keyPassword = System.getenv("RELEASE_KEY_PASSWORD") ?: (project.findProperty("RELEASE_KEY_PASSWORD") as String?) ?: ""
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
        debug {
            isDebuggable = true
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
