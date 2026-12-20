package com.cinevo.app

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : AppCompatActivity() {

    private lateinit var rootLayout: FrameLayout
    private lateinit var webView: WebView
    private lateinit var errorOverlay: LinearLayout
    private lateinit var retryButton: Button
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private var lastBackPressMs = 0L

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Keep screen awake during movie playback (especially useful on Mi Android TV)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        hideSystemBars()

        rootLayout = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#09090b"))
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#09090b"))
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            isFocusable = true
            isFocusableInTouchMode = true
        }

        errorOverlay = createErrorOverlay()

        rootLayout.addView(webView)
        rootLayout.addView(errorOverlay)
        setContentView(rootLayout)

        configureWebView()
        webView.loadUrl(BuildConfig.CINEVO_URL)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.allowFileAccess = false
        settings.loadWithOverviewMode = true
        settings.useWideViewPort = true
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        settings.setSupportMultipleWindows(false)

        if (BuildConfig.IS_TV) {
            // Desktop viewport for crisp 1080p/4K Mi 43" Android TV rendering
            settings.userAgentString =
                "Mozilla/5.0 (Linux; Android TV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 CinevoTV/1.0"
        }

        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(webView, true)
        }

        webView.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                errorOverlay.visibility = View.GONE
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                errorOverlay.visibility = View.GONE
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
                    errorOverlay.visibility = View.VISIBLE
                    if (BuildConfig.IS_TV) {
                        retryButton.requestFocus()
                    }
                }
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase() ?: return false
                if (scheme == "http" || scheme == "https") {
                    // Stay inside app for Cinevo domain; allow embedded players normally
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

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                if (customView != null) {
                    callback?.onCustomViewHidden()
                    return
                }
                customView = view
                customViewCallback = callback
                webView.visibility = View.GONE
                rootLayout.addView(
                    view,
                    FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                )
                hideSystemBars()
            }

            override fun onHideCustomView() {
                customView?.let { rootLayout.removeView(it) }
                customView = null
                customViewCallback?.onCustomViewHidden()
                customViewCallback = null
                webView.visibility = View.VISIBLE
                hideSystemBars()
            }
        }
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
            // Let native Android handle keys when offline Retry overlay or fullscreen video is active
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
                // Allow native Enter key handling inside <input>/<textarea>/<select>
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

    private fun createErrorOverlay(): LinearLayout {
        retryButton = Button(this@MainActivity).apply {
            text = "Retry"
            isFocusable = true
            isFocusableInTouchMode = true
            setBackgroundColor(Color.parseColor("#e50914"))
            setTextColor(Color.WHITE)
            setOnClickListener {
                errorOverlay.visibility = View.GONE
                webView.loadUrl(BuildConfig.CINEVO_URL)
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

            addView(TextView(this@MainActivity).apply {
                text = "Unable to connect to Cinevo"
                setTextColor(Color.WHITE)
                textSize = 20f
                gravity = Gravity.CENTER
            })
            addView(TextView(this@MainActivity).apply {
                text = "Check your internet connection and try again."
                setTextColor(Color.parseColor("#a1a1aa"))
                textSize = 14f
                gravity = Gravity.CENTER
                setPadding(0, 16, 0, 32)
            })
            addView(retryButton)
        }
    }

    private fun hideSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowInsetsControllerCompat(window, window.decorView).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            if (BuildConfig.IS_TV) {
                hide(WindowInsetsCompat.Type.systemBars())
            } else {
                hide(WindowInsetsCompat.Type.navigationBars())
            }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (customView != null) {
            webView.webChromeClient?.onHideCustomView()
            return
        }
        if (webView.canGoBack()) {
            webView.goBack()
            return
        }
        val now = System.currentTimeMillis()
        if (now - lastBackPressMs < 2000) {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        } else {
            lastBackPressMs = now
            Toast.makeText(this, "Press back again to exit Cinevo", Toast.LENGTH_SHORT).show()
        }
    }
}
