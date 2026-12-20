plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val cinevoUrl: String = (project.findProperty("CINEVO_URL") as String?) ?: "https://cinevo.pages.dev"

android {
    namespace = "com.cinevo.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.cinevo.app"
        minSdk = 21
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
        buildConfigField("String", "CINEVO_URL", "\"$cinevoUrl\"")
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

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("debug")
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
