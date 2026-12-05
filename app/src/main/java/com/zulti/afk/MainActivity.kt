package com.zulti.afk

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var btnToggleBot: Button
    private lateinit var btnReload: Button
    private lateinit var tvStatus: TextView

    private var isBotActive = false
    private val targetUrl = "https://zulti.com/"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                ActivityCompat.requestPermissions(
                    this,
                    arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                    1001
                )
            }
        }

        webView = findViewById(R.id.webView)
        btnToggleBot = findViewById(R.id.btnToggleBot)
        btnReload = findViewById(R.id.btnReload)
        tvStatus = findViewById(R.id.tvStatus)

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            cacheMode = WebSettings.LOAD_DEFAULT
            mediaPlaybackRequiresUserGesture = false
            userAgentString =
                "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"
        }

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                CookieManager.getInstance().flush()
                injectBotScript()
            }
        }

        btnReload.setOnClickListener {
            webView.reload()
        }

        btnToggleBot.setOnClickListener {
            isBotActive = !isBotActive
            updateBotState()
        }

        webView.loadUrl(targetUrl)
    }

    private fun injectBotScript() {
        val jsCode = assets.open("zeno_bot.js").bufferedReader().use { it.readText() }
        webView.evaluateJavascript(jsCode) {
            webView.evaluateJavascript("window.__zultiEnabled = $isBotActive;", null)
        }
    }

    private fun updateBotState() {
        webView.evaluateJavascript("window.__zultiEnabled = $isBotActive;", null)
        val serviceIntent = Intent(this, KeepAliveService::class.java)

        if (isBotActive) {
            tvStatus.text = "Status: AFK ZENO ON"
            tvStatus.setTextColor(Color.parseColor("#4ADE80"))
            btnToggleBot.text = "Stop AFK"
            btnToggleBot.setBackgroundColor(Color.parseColor("#DC2626"))

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(serviceIntent)
            } else {
                startService(serviceIntent)
            }
        } else {
            tvStatus.text = "Status: OFF"
            tvStatus.setTextColor(Color.parseColor("#E2E8F0"))
            btnToggleBot.text = "Start AFK"
            btnToggleBot.setBackgroundColor(Color.parseColor("#7C3AED"))
            stopService(serviceIntent)
        }
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }
}
