package com.cinevo.app

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.SslErrorHandler
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import java.io.IOException

class MainActivity : AppCompatActivity() {

    companion object {
        private const val LOCAL_HOST = "cinevo.local"
        private const val LOCAL_ORIGIN = "https://$LOCAL_HOST/"
        private const val WEBAPP_DIR = "webapp"
    }

    private lateinit var rootLayout: FrameLayout
    private lateinit var webView: WebView
    private lateinit var loadingOverlay: LinearLayout
    private lateinit var errorOverlay: LinearLayout
    private lateinit var errorTitle: TextView
    private lateinit var errorMessage: TextView
    private lateinit var retryButton: Button
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private var lastBackPressMs = 0L
    private val updateHandler = android.os.Handler(android.os.Looper.getMainLooper())
    private val periodicUpdateCheck = object : Runnable {
        override fun run() {
            AppUpdater.checkForUpdate(this@MainActivity)
            updateHandler.postDelayed(this, 5 * 60 * 1000L) // Re-check every 5 minutes while open
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Keep screen awake during movie playback (especially useful on Mi Android TV)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        rootLayout = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#09090b"))
            fitsSystemWindows = !BuildConfig.IS_TV
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        webView = createWebView()
        loadingOverlay = createLoadingOverlay()
        errorOverlay = createErrorOverlay()

        rootLayout.addView(webView)
        rootLayout.addView(loadingOverlay)
        rootLayout.addView(errorOverlay)
        setContentView(rootLayout)

        // Apply system bar styling AFTER setContentView() to prevent Android 12 zero-height WebView bugs
        configureSystemBars()
        setupBackNavigation()

        // Load bundled Cinevo Next.js static app directly from APK assets (instant, never 404s!)
        webView.loadUrl(LOCAL_ORIGIN)

        // Check GitHub Releases for newer APK versions & notify automatically
        AppUpdater.checkForUpdate(this, force = true)
    }

    override fun onResume() {
        super.onResume()
        updateHandler.removeCallbacks(periodicUpdateCheck)
        updateHandler.postDelayed(periodicUpdateCheck, 5 * 60 * 1000L)
        AppUpdater.checkForUpdate(this)
    }

    override fun onPause() {
        super.onPause()
        updateHandler.removeCallbacks(periodicUpdateCheck)
    }

    private fun resolveLocalAsset(rawPath: String?): WebResourceResponse? {
        val clean = (rawPath ?: "/")
            .substringBefore('?')
            .substringBefore('#')
            .trimStart('/')

        val candidates = mutableListOf<String>()
        if (clean.isEmpty()) {
            candidates.add("$WEBAPP_DIR/index.html")
        } else {
            candidates.add("$WEBAPP_DIR/$clean")
            if (!clean.contains('.')) {
                candidates.add("$WEBAPP_DIR/$clean.html")
                candidates.add("$WEBAPP_DIR/$clean/index.html")
            }
            // Dynamic SPA route fallbacks (matches frontend/public/_redirects)
            when {
                clean.startsWith("watch/") -> candidates.add("$WEBAPP_DIR/fallback/watch.html")
                clean.startsWith("movie/") -> candidates.add("$WEBAPP_DIR/fallback/movie.html")
                clean.startsWith("tv/") -> candidates.add("$WEBAPP_DIR/fallback/tv.html")
            }
            // Soft fallback for unknown app routes (not static assets)
            if (!clean.contains('.')) {
                candidates.add("$WEBAPP_DIR/index.html")
            }
        }

        for (candidate in candidates) {
            try {
                val stream = assets.open(candidate)
                val mime = getMimeType(candidate)
                val headers = mapOf(
                    "Access-Control-Allow-Origin" to "*",
                    "Cache-Control" to if (candidate.contains("/_next/static/")) "public, max-age=31536000, immutable" else "no-cache"
                )
                return WebResourceResponse(mime, "UTF-8", 200, "OK", headers, stream)
            } catch (_: IOException) {
                // Try next candidate
            }
        }
        return null
    }

    private fun getMimeType(assetPath: String): String {
        return when (assetPath.substringAfterLast('.', "").lowercase()) {
            "html" -> "text/html"
            "js", "mjs" -> "application/javascript"
            "css" -> "text/css"
            "json" -> "application/json"
            "svg" -> "image/svg+xml"
            "png" -> "image/png"
            "jpg", "jpeg" -> "image/jpeg"
            "webp" -> "image/webp"
            "gif" -> "image/gif"
            "ico" -> "image/x-icon"
            "woff2" -> "font/woff2"
            "woff" -> "font/woff"
            "ttf" -> "font/ttf"
            "txt" -> "text/plain"
            "map" -> "application/json"
            else -> "application/octet-stream"
        }
    }

    private fun showError(title: String, message: String) {
        loadingOverlay.visibility = View.GONE
        errorTitle.text = title
        errorMessage.text = message
        errorOverlay.visibility = View.VISIBLE
        if (BuildConfig.IS_TV) {
            retryButton.requestFocus()
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun createWebView(): WebView {
        return WebView(this).apply {
            setBackgroundColor(Color.parseColor("#09090b"))
            setLayerType(View.LAYER_TYPE_HARDWARE, null)
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            isFocusable = true
            isFocusableInTouchMode = true
            overScrollMode = View.OVER_SCROLL_NEVER
            setLayerType(View.LAYER_TYPE_HARDWARE, null)

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = false
                loadWithOverviewMode = true
                useWideViewPort = true
                cacheMode = WebSettings.LOAD_DEFAULT
                mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                setSupportMultipleWindows(false)
                javaScriptCanOpenWindowsAutomatically = false
                setGeolocationEnabled(false)
                setSupportZoom(false)
                builtInZoomControls = false
                displayZoomControls = false
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    offscreenPreRaster = true
                }
                @Suppress("DEPRECATION")
                setRenderPriority(WebSettings.RenderPriority.HIGH)

                if (BuildConfig.IS_TV) {
                    userAgentString =
                        "Mozilla/5.0 (Linux; Android TV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 CinevoTV/1.0"
                }
            }

            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView?,
                    request: WebResourceRequest?
                ): WebResourceResponse? {
                    val uri = request?.url ?: return null
                    if (uri.host.equals(LOCAL_HOST, ignoreCase = true)) {
                        return resolveLocalAsset(uri.path)
                    }
                    // Block ad networks, popunders, trackers, and redirectors at the network layer
                    if (AdBlocker.shouldBlock(uri)) {
                        return AdBlocker.emptyResponse()
                    }
                    return super.shouldInterceptRequest(view, request)
                }

                override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                    super.onPageStarted(view, url, favicon)
                    errorOverlay.visibility = View.GONE
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    loadingOverlay.visibility = View.GONE
                    errorOverlay.visibility = View.GONE
                    injectPerformanceAndAdShield(view)
                    if (BuildConfig.IS_TV) {
                        injectTvRemoteSupport(view)
                    }
                }

                override fun onReceivedError(
                    view: WebView?,
                    request: WebResourceRequest?,
                    error: WebResourceError?
                ) {
                    super.onReceivedError(view, request, error)
                    if (request?.isForMainFrame == true) {
                        val desc = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                            error?.description?.toString() ?: "Load error"
                        } else {
                            "Load error"
                        }
                        showError(
                            "Unable to load Cinevo",
                            "$desc\n\nTap Retry to reload the app."
                        )
                    }
                }

                override fun onReceivedSslError(
                    view: WebView?,
                    handler: SslErrorHandler?,
                    error: SslError?
                ) {
                    // Only cancel on main frame errors; third-party embeds handle their own errors
                    handler?.cancel()
                }

                override fun onRenderProcessGone(
                    view: WebView?,
                    detail: RenderProcessGoneDetail?
                ): Boolean {
                    showError(
                        "Display Process Restarted",
                        "Android restarted the renderer. Tap Retry to reload Cinevo."
                    )
                    return true
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val uri = request?.url ?: return false
                    val host = uri.host?.lowercase() ?: ""
                    val scheme = uri.scheme?.lowercase() ?: return true

                    // Always allow internal Cinevo app navigation
                    if (host == LOCAL_HOST) {
                        return false
                    }

                    // Block known ad/popunder URLs completely
                    if (AdBlocker.shouldBlock(uri)) {
                        return true
                    }

                    // Prevent third-party embed iframes from hijacking top-level screen with ad redirects
                    if (request.isForMainFrame) {
                        if (host == "github.com" && uri.path?.startsWith("/24dp1000047/Cinevo") == true) {
                            return try {
                                startActivity(Intent(Intent.ACTION_VIEW, uri))
                                true
                            } catch (_: Exception) {
                                true
                            }
                        }
                        return true
                    }

                    // Non-HTTP intents blocked from ad redirects
                    return scheme != "http" && scheme != "https"
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onCreateWindow(
                    view: WebView?,
                    isDialog: Boolean,
                    isUserGesture: Boolean,
                    resultMsg: android.os.Message?
                ): Boolean {
                    // Block all popup/new-window ads from embedded players
                    return false
                }

                override fun onProgressChanged(view: WebView?, newProgress: Int) {
                    super.onProgressChanged(view, newProgress)
                    if (newProgress >= 75) {
                        loadingOverlay.visibility = View.GONE
                    }
                }

                override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                    if (customView != null) {
                        callback?.onCustomViewHidden()
                        return
                    }
                    customView = view
                    customViewCallback = callback
                    webView.visibility = View.GONE
                    loadingOverlay.visibility = View.GONE
                    rootLayout.addView(
                        view,
                        FrameLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT
                        )
                    )
                    configureSystemBars(fullscreen = true)
                }

                override fun onHideCustomView() {
                    customView?.let { rootLayout.removeView(it) }
                    customView = null
                    customViewCallback?.onCustomViewHidden()
                    customViewCallback = null
                    webView.visibility = View.VISIBLE
                    configureSystemBars(fullscreen = false)
                }
            }
        }
    }

    private fun createLoadingOverlay(): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#09090b"))
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )

            addView(ProgressBar(this@MainActivity).apply {
                isIndeterminate = true
            })
            addView(TextView(this@MainActivity).apply {
                text = "Loading Cinevo..."
                setTextColor(Color.parseColor("#d4d4d8"))
                textSize = 15f
                gravity = Gravity.CENTER
                setPadding(0, 24, 0, 0)
            })
        }
    }

    private fun createErrorOverlay(): LinearLayout {
        errorTitle = TextView(this@MainActivity).apply {
            text = "Unable to load Cinevo"
            setTextColor(Color.WHITE)
            textSize = 20f
            gravity = Gravity.CENTER
        }
        errorMessage = TextView(this@MainActivity).apply {
            text = "Tap Retry to reload the app."
            setTextColor(Color.parseColor("#a1a1aa"))
            textSize = 14f
            gravity = Gravity.CENTER
            setPadding(0, 16, 0, 32)
        }
        retryButton = Button(this@MainActivity).apply {
            text = "Retry"
            isFocusable = true
            isFocusableInTouchMode = true
            setBackgroundColor(Color.parseColor("#e50914"))
            setTextColor(Color.WHITE)
            setPadding(48, 20, 48, 20)
            setOnClickListener {
                errorOverlay.visibility = View.GONE
                loadingOverlay.visibility = View.VISIBLE
                webView.loadUrl(LOCAL_ORIGIN)
            }
        }

        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#09090b"))
            visibility = View.GONE
            setPadding(48, 48, 48, 48)
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )

            addView(errorTitle)
            addView(errorMessage)
            addView(retryButton)
        }
    }

    private fun injectPerformanceAndAdShield(view: WebView?) {
        val js = """
            (function() {
              if (window.__cinevoShieldInjected) return;
              window.__cinevoShieldInjected = true;

              // Block window.open popups completely
              try {
                Object.defineProperty(window, 'open', {
                  value: function() { return null; },
                  writable: false,
                  configurable: false
                });
              } catch (_) {
                window.open = function() { return null; };
              }

              // Block synthetic/popunder _blank ad links inside the top-level document
              document.addEventListener('click', function(e) {
                const a = e.target && e.target.closest ? e.target.closest('a[target="_blank"]') : null;
                if (!a) return;
                try {
                  const u = new URL(a.href, window.location.href);
                  const allowed = u.hostname === 'cinevo.local' || u.hostname === 'github.com' || u.hostname.endsWith('.github.io');
                  if (!allowed) {
                    e.preventDefault();
                    e.stopPropagation();
                  }
                } catch (_) {
                  e.preventDefault();
                }
              }, true);

              // GPU-smooth styling: remove expensive blur lag & tap flashes on mobile/TV WebView
              const style = document.createElement('style');
              style.innerHTML = `
                * {
                  -webkit-tap-highlight-color: transparent !important;
                }
                .backdrop-blur, .backdrop-blur-sm, .backdrop-blur-md, .backdrop-blur-lg, .backdrop-blur-xl {
                  -webkit-backdrop-filter: none !important;
                  backdrop-filter: none !important;
                }
                .overflow-x-auto {
                  -webkit-overflow-scrolling: touch;
                  will-change: scroll-position;
                }
                ${if (BuildConfig.IS_TV) """
                html, body, .overflow-x-auto {
                  scroll-behavior: auto !important;
                }
                *, *::before, *::after {
                  animation-duration: 0.01ms !important;
                  transition-duration: 0.05s !important;
                  box-shadow: none !important;
                }
                """ else ""}
                .adsbygoogle, [id^="google_ads_"], [class*="popunder"], [id*="adsterra"] {
                  display: none !important;
                }
              `;
              document.head.appendChild(style);
            })();
        """.trimIndent()
        view?.evaluateJavascript(js, null)
    }

    private fun injectTvRemoteSupport(view: WebView?) {
        val js = """
            (function() {
              if (window.__cinevoTvInjected) {
                if (window.__cinevoUpdateCursor) window.__cinevoUpdateCursor();
                return;
              }
              window.__cinevoTvInjected = true;
              const style = document.createElement('style');
              style.innerHTML = `
                a:focus, button:focus, input:focus, select:focus, [tabindex]:focus {
                  outline: 3px solid #fbbf24 !important;
                  outline-offset: 2px !important;
                }
                body { cursor: none; }
                #cinevo-tv-cursor {
                  position: fixed;
                  z-index: 2147483647;
                  pointer-events: none;
                  border: 3px solid #fbbf24;
                  border-radius: 12px;
                  box-shadow: 0 0 0 4px rgba(251, 191, 36, 0.35), 0 0 18px rgba(251, 191, 36, 0.65);
                  transition: top 0.08s ease-out, left 0.08s ease-out, width 0.08s ease-out, height 0.08s ease-out;
                  display: none;
                }
              `;
              document.head.appendChild(style);

              const cursor = document.createElement('div');
              cursor.id = 'cinevo-tv-cursor';
              document.body.appendChild(cursor);

              function updateCursor(targetEl) {
                const el = targetEl || document.activeElement;
                if (!el || el === document.body || el === document.documentElement) {
                  cursor.style.display = 'none';
                  return;
                }
                const boxEl = el.closest('[data-tv-card="true"]') || el;
                const r = boxEl.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) {
                  cursor.style.display = 'none';
                  return;
                }
                cursor.style.display = 'block';
                cursor.style.top = (r.top - 3) + 'px';
                cursor.style.left = (r.left - 3) + 'px';
                cursor.style.width = (r.width + 6) + 'px';
                cursor.style.height = (r.height + 6) + 'px';
              }

              window.__cinevoUpdateCursor = updateCursor;
              document.addEventListener('focusin', (e) => updateCursor(e.target), true);
              window.addEventListener('scroll', () => updateCursor(), { passive: true, capture: true });
              window.addEventListener('resize', () => updateCursor(), { passive: true });

              function getFocusable() {
                // In fullscreen player mode, lock D-pad cursor strictly to player controls + video iframe
                const fsRoot = document.querySelector('[data-tv-fullscreen="true"]');
                const scope = fsRoot || document;
                const raw = scope.querySelectorAll('a[href], button:not([disabled]), input, select, iframe, [role="button"], [tabindex]:not([tabindex="-1"])');
                const out = [];
                for (let i = 0; i < raw.length; i++) {
                  const el = raw[i];
                  if (el.tabIndex < 0 && el.tagName !== 'IFRAME') continue;
                  if (el.getClientRects().length === 0) continue;
                  const r = el.getBoundingClientRect();
                  if (r.width > 0 && r.height > 0) {
                    out.push(el);
                  }
                }
                return out;
              }

              function focusAndScroll(el) {
                el.focus({ preventScroll: true });
                el.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' });
                requestAnimationFrame(() => updateCursor(el));
              }

              function moveFocus(dir) {
                const els = getFocusable();
                if (!els.length) return;
                const active = document.activeElement;
                if (!active || els.indexOf(active) === -1) {
                  focusAndScroll(els[0]);
                  return;
                }
                const a = (active.closest('[data-tv-card="true"]') || active).getBoundingClientRect();
                const acx = a.left + a.width / 2;
                const acy = a.top + a.height / 2;
                let best = null;
                let bestScore = Infinity;

                for (let i = 0; i < els.length; i++) {
                  const el = els[i];
                  if (el === active) continue;
                  const b = (el.closest('[data-tv-card="true"]') || el).getBoundingClientRect();
                  const bcx = b.left + b.width / 2;
                  const bcy = b.top + b.height / 2;
                  const dx = bcx - acx;
                  const dy = bcy - acy;

                  if (dir === 'right' && dx <= 10) continue;
                  if (dir === 'left' && dx >= -10) continue;
                  if (dir === 'down' && dy <= 10) continue;
                  if (dir === 'up' && dy >= -10) continue;

                  const primary = (dir === 'left' || dir === 'right') ? Math.abs(dx) : Math.abs(dy);
                  const secondary = (dir === 'left' || dir === 'right') ? Math.abs(dy) : Math.abs(dx);
                  const score = primary + secondary * 2.2;
                  if (score < bestScore) {
                    bestScore = score;
                    best = el;
                  }
                }

                if (best) {
                  focusAndScroll(best);
                }
              }

              window.__cinevoMoveFocus = moveFocus;
            })();
        """.trimIndent()
        view?.evaluateJavascript(js, null)
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (BuildConfig.IS_TV && event.action == KeyEvent.ACTION_DOWN) {
            if (errorOverlay.visibility == View.VISIBLE || customView != null) {
                return super.dispatchKeyEvent(event)
            }

            val dir = when (event.keyCode) {
                KeyEvent.KEYCODE_DPAD_UP -> "up"
                KeyEvent.KEYCODE_DPAD_DOWN -> "down"
                KeyEvent.KEYCODE_DPAD_LEFT -> "left"
                KeyEvent.KEYCODE_DPAD_RIGHT -> "right"
                else -> null
            }
            if (dir != null) {
                // Throttle key-repeat events on low-end TV CPUs so focus stays smooth
                if (event.repeatCount > 0 && event.repeatCount % 2 == 1) {
                    return true
                }
                webView.evaluateJavascript("window.__cinevoMoveFocus && window.__cinevoMoveFocus('$dir');", null)
                return true
            }
            if (event.keyCode == KeyEvent.KEYCODE_DPAD_CENTER || event.keyCode == KeyEvent.KEYCODE_ENTER) {
                webView.evaluateJavascript(
                    """
                    (function() {
                      const el = document.activeElement;
                      if (!el) return;
                      const tag = (el.tagName || '').toUpperCase();
                      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
                        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
                        return;
                      }
                      if (el.click) el.click();
                    })();
                    """.trimIndent(),
                    null
                )
                return true
            }
        }
        return super.dispatchKeyEvent(event)
    }

    private fun configureSystemBars(fullscreen: Boolean = false) {
        if (BuildConfig.IS_TV || fullscreen) {
            WindowCompat.setDecorFitsSystemWindows(window, false)
            WindowInsetsControllerCompat(window, window.decorView).apply {
                systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                hide(WindowInsetsCompat.Type.systemBars())
            }
        } else {
            WindowCompat.setDecorFitsSystemWindows(window, true)
            WindowInsetsControllerCompat(window, window.decorView).apply {
                isAppearanceLightStatusBars = false
                isAppearanceLightNavigationBars = false
                show(WindowInsetsCompat.Type.systemBars())
            }
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (customView != null) {
                    webView.webChromeClient?.onHideCustomView()
                    return
                }
                if (webView.canGoBack() && errorOverlay.visibility != View.VISIBLE) {
                    webView.goBack()
                    return
                }
                val now = System.currentTimeMillis()
                if (now - lastBackPressMs < 2000) {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                } else {
                    lastBackPressMs = now
                    Toast.makeText(this@MainActivity, "Press back again to exit Cinevo", Toast.LENGTH_SHORT).show()
                }
            }
        })
    }

    override fun onDestroy() {
        updateHandler.removeCallbacks(periodicUpdateCheck)
        if (::webView.isInitialized) {
            webView.destroy()
        }
        super.onDestroy()
    }
}
