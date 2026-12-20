package com.cinevo.app

import android.app.Activity
import android.app.AlertDialog
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.widget.Toast
import androidx.core.app.NotificationCompat
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

data class UpdateInfo(
    val versionCode: Int,
    val versionName: String,
    val apkUrl: String,
    val notes: String
)

object AppUpdater {
    private const val CHANNEL_ID = "cinevo_updates"
    private const val NOTIFICATION_ID = 1001
    private val executor = Executors.newSingleThreadExecutor()
    private val mainHandler = Handler(Looper.getMainLooper())

    fun checkForUpdate(activity: Activity) {
        executor.execute {
            try {
                val conn = (URL(BuildConfig.UPDATE_JSON_URL).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 8000
                    readTimeout = 8000
                    instanceFollowRedirects = true
                    requestMethod = "GET"
                }
                if (conn.responseCode != 200) {
                    conn.disconnect()
                    return@execute
                }
                val body = conn.inputStream.bufferedReader().use { it.readText() }
                conn.disconnect()

                val json = JSONObject(body)
                val remoteCode = json.optInt("versionCode", 0)
                val remoteName = json.optString("versionName", "New Version")
                val apkUrl = if (BuildConfig.IS_TV) {
                    json.optString("tvApkUrl", "")
                } else {
                    json.optString("mobileApkUrl", "")
                }
                val notes = json.optString("notes", "Bug fixes and improvements.")

                if (remoteCode > BuildConfig.VERSION_CODE && apkUrl.startsWith("https://")) {
                    val info = UpdateInfo(remoteCode, remoteName, apkUrl, notes)
                    mainHandler.post {
                        if (!activity.isFinishing && !activity.isDestroyed) {
                            showUpdateNotification(activity, info)
                            showUpdateDialog(activity, info)
                        }
                    }
                }
            } catch (_: Exception) {
                // Silent fail when offline or release metadata unavailable
            }
        }
    }

    private fun showUpdateNotification(context: Context, info: UpdateInfo) {
        try {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "Cinevo Updates",
                    NotificationManager.IMPORTANCE_DEFAULT
                ).apply {
                    description = "Notifies when a new Cinevo app version is available."
                }
                nm.createNotificationChannel(channel)
            }

            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingFlags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            } else {
                PendingIntent.FLAG_UPDATE_CURRENT
            }
            val pi = PendingIntent.getActivity(context, 0, openIntent, pendingFlags)

            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.stat_sys_download_done)
                .setContentTitle("New Update Available (v${info.versionName})")
                .setContentText("Tap to open Cinevo and install the latest update.")
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setAutoCancel(true)
                .setContentIntent(pi)
                .build()

            nm.notify(NOTIFICATION_ID, notification)
        } catch (_: Exception) {
            // Notification permission may be denied on Android 13+; dialog still shows
        }
    }

    private fun showUpdateDialog(activity: Activity, info: UpdateInfo) {
        AlertDialog.Builder(activity)
            .setTitle("New Update Available (v${info.versionName})")
            .setMessage("${info.notes}\n\nInstalled: v${BuildConfig.VERSION_NAME}\nLatest: v${info.versionName}")
            .setCancelable(true)
            .setPositiveButton("Update Now") { _, _ ->
                if (canInstallPackages(activity)) {
                    downloadAndInstall(activity, info)
                } else {
                    Toast.makeText(
                        activity,
                        "Allow 'Install unknown apps' for Cinevo, then tap Update again.",
                        Toast.LENGTH_LONG
                    ).show()
                    openInstallPermissionSettings(activity)
                }
            }
            .setNegativeButton("Later", null)
            .show()
    }

    private fun canInstallPackages(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.packageManager.canRequestPackageInstalls()
        } else {
            true
        }
    }

    private fun openInstallPermissionSettings(activity: Activity) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES).apply {
                    data = Uri.parse("package:${activity.packageName}")
                }
                activity.startActivity(intent)
            } catch (_: Exception) {
                // Fallback ignored
            }
        }
    }

    private fun downloadAndInstall(activity: Activity, info: UpdateInfo) {
        Toast.makeText(activity, "Downloading Cinevo v${info.versionName}...", Toast.LENGTH_LONG).show()
        executor.execute {
            try {
                val dir = File(activity.externalCacheDir ?: activity.cacheDir, "updates")
                if (!dir.exists()) dir.mkdirs()
                val apkFile = File(dir, if (BuildConfig.IS_TV) "cinevo-tv.apk" else "cinevo-mobile.apk")
                if (apkFile.exists()) apkFile.delete()

                val conn = (URL(info.apkUrl).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 15000
                    readTimeout = 30000
                    instanceFollowRedirects = true
                }
                if (conn.responseCode != 200) {
                    throw IllegalStateException("Download failed (HTTP ${conn.responseCode})")
                }
                conn.inputStream.use { input ->
                    FileOutputStream(apkFile).use { output ->
                        input.copyTo(output)
                    }
                }
                conn.disconnect()

                mainHandler.post {
                    if (!activity.isFinishing && !activity.isDestroyed) {
                        promptInstall(activity, apkFile)
                    }
                }
            } catch (e: Exception) {
                mainHandler.post {
                    Toast.makeText(
                        activity,
                        "Update download failed: ${e.message ?: "Unknown error"}",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }
        }
    }

    private fun promptInstall(activity: Activity, apkFile: File) {
        val uri: Uri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            FileProvider.getUriForFile(
                activity,
                "${activity.packageName}.fileprovider",
                apkFile
            )
        } else {
            Uri.fromFile(apkFile)
        }

        val installIntent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION
        }
        try {
            activity.startActivity(installIntent)
        } catch (_: Exception) {
            Toast.makeText(activity, "Could not launch installer for update.", Toast.LENGTH_LONG).show()
        }
    }
}
