package com.cinevo.app

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.text.InputType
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
import android.widget.EditText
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

class MainActivity : AppCompatActivity() {

    private val prefsName = "cinevo_prefs"
    private val prefsUrlKey = "server_url"

    private lateinit var rootLayout: FrameLayout
    private lateinit var webView: WebView
    private lateinit var loadingOverlay: LinearLayout
    private lateinit var errorOverlay: LinearLayout
    private lateinit var errorTitle: TextView
    private lateinit var errorMessage: TextView
    private lateinit var retryButton: Button
    private lateinit var changeUrlButton: Button
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private var lastBackPressMs = 0L
    private var currentUrl: String = BuildConfig.CINEVO_URL
    private var mainFrameFailed = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        currentUrl = getSavedUrl()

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

        loadTargetUrl(currentUrl)
        AppUpdater.checkForUpdate(this)
    }

    private fun getSavedUrl(): String {
        val prefs = getSharedPreferences(prefsName, Context.MODE_PRIVATE)
        val saved = prefs.getString(prefsUrlKey, null)?.trim()
        return if (!saved.isNullOrEmpty() && (saved.startsWith("https://") || saved.startsWith("http://"))) {
            saved
        } else {
            BuildConfig.CINEVO_URL
        }
    }

    private fun saveUrl(url: String) {
        getSharedPreferences(prefsName, Context.MODE_PRIVATE)
            .edit()
            .putString(prefsUrlKey, url.trim())
            .apply()
        currentUrl = url.trim()
    }

    private fun loadTargetUrl(url: String) {
        mainFrameFailed = false
        errorOverlay.visibility = View.GONE
        loadingOverlay.visibility = View.VISIBLE
        webView.visibility = View.VISIBLE
        webView.loadUrl(url)
    }

    private fun showError(title: String, message: String) {
        mainFrameFailed = true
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
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            isFocusable = true
            isFocusableInTouchMode = true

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

                if (BuildConfig.IS_TV) {
                    userAgentString =
                        "Mozilla/5.0 (Linux; Android TV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 CinevoTV/1.0"
                }
            }

            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)

            webViewClient = object : WebViewClient() {
                override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                    super.onPageStarted(view, url, favicon)
                    mainFrameFailed = false
                    errorOverlay.visibility = View.GONE
                    loadingOverlay.visibility = View.VISIBLE
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    loadingOverlay.visibility = View.GONE
                    if (!mainFrameFailed) {
                        errorOverlay.visibility = View.GONE
                    }
                    if (BuildConfig.IS_TV && !mainFrameFailed) {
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
                            error?.description?.toString() ?: "Network error"
                        } else {
                            "Network error"
                        }
                        showError(
                            "Unable to connect to Cinevo",
                            "$desc\n\nURL: $currentUrl\nCheck your internet connection or update the server URL."
                        )
                    }
                }

                override fun onReceivedHttpError(
                    view: WebView?,
                    request: WebResourceRequest?,
                    errorResponse: WebResourceResponse?
                ) {
                    super.onReceivedHttpError(view, request, errorResponse)
                    if (request?.isForMainFrame == true) {
                        val code = errorResponse?.statusCode ?: 0
                        if (code >= 400) {
                            showError(
                                "Site returned HTTP $code",
                                "Could not load:\n$currentUrl\n\nTap \"Change URL\" to enter your live Cinevo website address."
                            )
                        }
                    }
                }

                override fun onReceivedSslError(
                    view: WebView?,
                    handler: SslErrorHandler?,
                    error: SslError?
                ) {
                    handler?.cancel()
                    showError(
                        "SSL Connection Error",
                        "A secure connection could not be established to:\n$currentUrl\n\nCheck your device date/time or update the URL."
                    )
                }

                override fun onRenderProcessGone(
                    view: WebView?,
                    detail: RenderProcessGoneDetail?
                ): Boolean {
                    showError(
                        "Display Process Restarted",
                        "Android reclaimed the WebView renderer. Tap Retry to reload Cinevo."
                    )
                    return true
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val uri = request?.url ?: return false
                    val scheme = uri.scheme?.lowercase() ?: return false
                    if (scheme == "http" || scheme == "https") {
                        return false
                    }
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
                        true
                    } catch (_: Exception) {
                        true
                    }
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView?, newProgress: Int) {
                    super.onProgressChanged(view, newProgress)
                    if (newProgress >= 85 && !mainFrameFailed) {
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
            text = "Unable to connect to Cinevo"
            setTextColor(Color.WHITE)
            textSize = 20f
            gravity = Gravity.CENTER
        }
        errorMessage = TextView(this@MainActivity).apply {
            text = "Check your internet connection and try again."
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
            setOnClickListener { loadTargetUrl(currentUrl) }
        }
        changeUrlButton = Button(this@MainActivity).apply {
            text = "Change URL"
            isFocusable = true
            isFocusableInTouchMode = true
            setBackgroundColor(Color.parseColor("#27272a"))
            setTextColor(Color.WHITE)
            setPadding(48, 20, 48, 20)
            setOnClickListener { showChangeUrlDialog() }
        }

        val buttonRow = LinearLayout(this@MainActivity).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            addView(retryButton)
            addView(View(this@MainActivity).apply {
                layoutParams = LinearLayout.LayoutParams(24, 1)
            })
            addView(changeUrlButton)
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
            addView(buttonRow)
        }
    }

    private fun showChangeUrlDialog() {
        val input = EditText(this).apply {
            inputType = InputType.TYPE_TEXT_VARIATION_URI
            setText(currentUrl)
            hint = "https://your-cinevo-domain.pages.dev"
            setTextColor(Color.WHITE)
            setHintTextColor(Color.GRAY)
        }

        AlertDialog.Builder(this)
            .setTitle("Cinevo Server URL")
            .setMessage("Enter your live Cinevo website URL:")
            .setView(input)
            .setPositiveButton("Save & Load") { _, _ ->
                val raw = input.text.toString().trim()
                val normalized = when {
                    raw.startsWith("https://") || raw.startsWith("http://") -> raw
                    raw.isNotEmpty() -> "https://$raw"
                    else -> BuildConfig.CINEVO_URL
                }
                saveUrl(normalized)
                loadTargetUrl(normalized)
            }
            .setNeutralButton("Reset Default") { _, _ ->
                saveUrl(BuildConfig.CINEVO_URL)
                loadTargetUrl(BuildConfig.CINEVO_URL)
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun injectTvRemoteSupport(view: WebView?) {
        val js = """
            (function() {
              if (window.__cinevoTvInjected) return;
              window.__cinevoTvInjected = true;
              const style = document.createElement('style');
              style.innerHTML = `
                a:focus, button:focus, input:focus, select:focus, [tabindex]:focus {
                  outline: 3px solid #fbbf24 !important;
                  outline-offset: 2px !important;
                  border-radius: 10px !important;
                  box-shadow: 0 0 0 6px rgba(251, 191, 36, 0.25) !important;
                  transition: outline 0.12s ease, transform 0.12s ease !important;
                }
                body { cursor: none; }
              `;
              document.head.appendChild(style);

              function getFocusable() {
                return Array.from(document.querySelectorAll('a[href], button:not([disabled]), input, select, [tabindex="0"]'))
                  .filter(el => {
                    const r = el.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && window.getComputedStyle(el).visibility !== 'hidden';
                  });
              }

              function moveFocus(dir) {
                const els = getFocusable();
                if (!els.length) return;
                const active = document.activeElement;
                if (!active || !els.includes(active)) {
                  els[0].focus();
                  els[0].scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
                  return;
                }
                const a = active.getBoundingClientRect();
                const acx = a.left + a.width / 2;
                const acy = a.top + a.height / 2;
                let best = null;
                let bestScore = Infinity;

                for (const el of els) {
                  if (el === active) continue;
                  const b = el.getBoundingClientRect();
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
                  best.focus();
                  best.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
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
            // Safe layout on Android 12 phones (prevents cutout/zero-height WebView bugs)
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
        if (::webView.isInitialized) {
            webView.destroy()
        }
        super.onDestroy()
    }
}
