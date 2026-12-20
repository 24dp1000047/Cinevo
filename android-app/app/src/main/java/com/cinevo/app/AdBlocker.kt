package com.cinevo.app

import android.net.Uri
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.util.concurrent.atomic.AtomicInteger

object AdBlocker {
    val blockedCount = AtomicInteger(0)

    // Domains never to block (Cinevo UI, metadata, images, direct video formats)
    private val ALLOW_HOSTS = setOf(
        "cinevo.local",
        "cinevo-1rf.pages.dev",
        "api.themoviedb.org",
        "image.tmdb.org",
        "github.com",
        "objects.githubusercontent.com",
        "release-assets.githubusercontent.com",
        "raw.githubusercontent.com"
    )

    // Major popunder, redirect, video-ad, tracker, and spam networks
    private val AD_DOMAINS = setOf(
        "doubleclick.net",
        "googlesyndication.com",
        "googleadservices.com",
        "adservice.google.com",
        "googletagmanager.com",
        "google-analytics.com",
        "imasdk.googleapis.com",
        "popads.net",
        "popcash.net",
        "propellerads.com",
        "propu.sh",
        "pushub.net",
        "adsterra.com",
        "highperformanceformat.com",
        "highcpmgate.com",
        "profitablecpmrate.com",
        "effectiveratecpm.com",
        "alwingulla.com",
        "dolohen.com",
        "oacko.com",
        "monetag.com",
        "hilltopads.net",
        "ad-maven.com",
        "admaven.com",
        "exoclick.com",
        "exosrv.com",
        "realsrv.com",
        "trafficjunky.net",
        "trafficstars.com",
        "juicyads.com",
        "clickadu.com",
        "clickaine.com",
        "onclickalgo.com",
        "onclickmax.com",
        "onclickperformance.com",
        "acscdn.com",
        "adcash.com",
        "bidvertiser.com",
        "revcontent.com",
        "taboola.com",
        "outbrain.com",
        "mgid.com",
        "zergnet.com",
        "mc.yandex.ru",
        "adnxs.com",
        "criteo.com",
        "criteo.net",
        "pubmatic.com",
        "rubiconproject.com",
        "openx.net",
        "casalemedia.com",
        "smartadserver.com",
        "serving-sys.com",
        "adsrvr.org",
        "scorecardresearch.com",
        "quantserve.com",
        "histats.com",
        "whos.amung.us",
        "statcounter.com",
        "hotjar.com",
        "clarity.ms",
        "bvtpk.com",
        "pemsrv.com",
        "tzegilo.com",
        "al5sm.com",
        "groleegni.net",
        "deqik.com",
        "tsyndicate.com",
        "a-ads.com",
        "coinzilla.com",
        "vidazoo.com",
        "aniview.com",
        "springserve.com",
        "spotxchange.com",
        "1xbet.com",
        "melbet.com",
        "mostbet.com",
        "bc.game",
        "stake.com",
        "bet365.com",
        "wpu.sh",
        "d24u8y1b7q3g5.cloudfront.net",
        "boudja.com",
        "shukriya90.com",
        "magsrv.com",
        "ptauxegw.net",
        "thaudray.com",
        "pertawee.net",
        "nap5k.com",
        "jads.co",
        "adspyglass.com",
        "adserver.org",
        "adsymptotic.com",
        "plausible.io",
        "rtmark.net",
        "onmarshtomorrow.com",
        "aistakes.com",
        "whispersp.com",
        "outridge.com",
        "bvtpk.com",
        "glizauvo.net",
        "pushwhy.com",
        "pushame.com",
        "pnd.su",
        "inpagepush.com",
        "richpush.co",
        "evadav.com",
        "rollerads.com",
        "galaksion.com",
        "clickster.net",
        "ero-advertising.com",
        "plugrush.com",
        "popmyads.com",
        "adxpansion.com",
        "yllix.com",
        "a-ads.com",
        "syndication.exdynsrv.com",
        "exdynsrv.com",
        "optinmonster.com",
        "onesignal.com",
        "fbcdn.net",
        "connect.facebook.net",
        "ads.twitter.com",
        "analytics.tiktok.com"
    )

    private val AD_KEYWORDS = listOf(
        "popunder", "popads", "clickunder", "adsterra", "propeller", "monetag",
        "doubleclick", "googlesyndication", "clickadu", "exoclick",
        "hilltopads", "admaven", "trafficjunky", "juicyads",
        "inpagepush", "vignette", "interstitial", "vast.xml", "preroll",
        "/pagead/", "/adserver/", "/adframe/", "/advert/", "/pop.js",
        "/popunder.js", "/ads.js", "/banner.js", "/vast/"
    )

    private val MEDIA_EXTENSIONS = listOf(
        ".m3u8", ".ts", ".mp4", ".webm", ".mkv", ".vtt", ".srt", ".key", ".m4s", ".mpd"
    )

    fun shouldBlock(uri: Uri?): Boolean {
        if (uri == null) return false
        val host = uri.host?.lowercase() ?: return false
        if (ALLOW_HOSTS.contains(host)) return false

        val path = (uri.path ?: "").lowercase()
        val full = uri.toString().lowercase()

        // Never block actual video/subtitle streams
        if (MEDIA_EXTENSIONS.any { path.endsWith(it) || full.contains("$it?") }) {
            return false
        }

        // Exact or subdomain match against known ad networks
        for (domain in AD_DOMAINS) {
            if (host == domain || host.endsWith(".$domain")) {
                blockedCount.incrementAndGet()
                return true
            }
        }

        // Heuristic match on third-party ad scripts/endpoints
        for (kw in AD_KEYWORDS) {
            if (host.contains(kw) || path.contains(kw)) {
                blockedCount.incrementAndGet()
                return true
            }
        }

        return false
    }

    fun emptyResponse(): WebResourceResponse {
        return WebResourceResponse(
            "text/plain",
            "UTF-8",
            200,
            "OK",
            mapOf("Cache-Control" to "no-store"),
            ByteArrayInputStream(ByteArray(0))
        )
    }
}
