package com.musgaum.romulti

import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.SharedPreferences
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import org.mozilla.geckoview.GeckoRuntime
import org.mozilla.geckoview.GeckoSession
import org.mozilla.geckoview.GeckoSessionSettings
import org.mozilla.geckoview.GeckoView

class MainActivity : AppCompatActivity() {

    companion object {
        private const val DEFAULT_URL = "https://play.roclassicidle.com.br/"
        private const val PIX_CODE =
            "00020126400014BR.GOV.BCB.PIX0118pix@dofabio.com.br5204000053039865802BR5901N6001C62110507ROMulti63040445"
        private const val PREFS_NAME = "ro_multi_prefs"
    }

    private data class PaneHolder(
        val id: Int,
        val session: GeckoSession,
        val geckoView: GeckoView,
        val card: LinearLayout,
        val header: LinearLayout,
        val headerTitle: TextView,
        val maxBtn: TextView
    )

    private lateinit var prefs: SharedPreferences
    private lateinit var runtime: GeckoRuntime
    private lateinit var gridContainer: LinearLayout
    private lateinit var row1: LinearLayout
    private lateinit var row2: LinearLayout
    private lateinit var btnLandscape: TextView
    private lateinit var btnPortrait: TextView
    private val paneMaxButtons = mutableListOf<TextView>()
    private val panes = mutableListOf<PaneHolder>()

    private val handler = Handler(Looper.getMainLooper())
    private val reconnectRunnables = mutableMapOf<Int, Runnable>()

    private var currentLanguage = "pt-BR"
    private var currentLayout = "landscape"
    private var maximizedPaneId: Int? = null
    private var hidePaneBars = false
    private var keepScreenOn = true

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        runtime = GeckoRuntime.getDefault(this)

        currentLanguage = prefs.getString("language", "") ?: ""
        currentLayout = prefs.getString("layout", "landscape") ?: "landscape"
        val savedMax = prefs.getInt("maximizedPaneId", 0)
        maximizedPaneId = if (savedMax in 1..4) savedMax else null
        hidePaneBars = prefs.getBoolean("hidePaneBars", false)
        keepScreenOn = prefs.getBoolean("keepScreenOn", true)

        applyKeepScreenOn()
        buildUi()
        initPanes()
        applyLayoutAndButtons()
        syncAllReconnectTimers()

        if (currentLanguage.isEmpty()) {
            currentLanguage = "pt-BR"
            showLanguagePickerDialog(isFirstRun = true)
        } else {
            showDonationDialog()
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        reconnectRunnables.values.forEach { handler.removeCallbacks(it) }
        reconnectRunnables.clear()
        panes.forEach { it.session.close() }
    }

    private fun dp(value: Int): Int =
        (value * resources.displayMetrics.density).toInt()

    private fun tr(key: String): String =
        I18n.t(if (currentLanguage.isEmpty()) "pt-BR" else currentLanguage, key)

    private fun applyKeepScreenOn() {
        if (keepScreenOn) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }

    private fun makePillButton(label: String, onClick: () -> Unit): TextView {
        return TextView(this).apply {
            text = label
            textSize = 12f
            setTextColor(Color.parseColor("#94a3b8"))
            gravity = Gravity.CENTER
            setPadding(dp(9), dp(5), dp(9), dp(5))
            setOnClickListener { onClick() }
        }
    }

    private fun stylePill(btn: TextView, active: Boolean) {
        val bg = GradientDrawable().apply {
            cornerRadius = dp(6).toFloat()
            if (active) {
                setColor(Color.parseColor("#3b82f6"))
                setStroke(dp(1), Color.parseColor("#3b82f6"))
            } else {
                setColor(Color.TRANSPARENT)
                setStroke(dp(1), Color.parseColor("#2b384d"))
            }
        }
        btn.background = bg
        btn.setTextColor(if (active) Color.WHITE else Color.parseColor("#94a3b8"))
        btn.setTypeface(null, if (active) Typeface.BOLD else Typeface.NORMAL)
    }

    private fun buildUi() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0b1120"))
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }

        val topbar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#111827"))
            setPadding(dp(6), dp(4), dp(6), dp(4))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }

        val leftGroup = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }

        btnLandscape = makePillButton("2×2") {
            maximizedPaneId = null
            currentLayout = "landscape"
            saveLayoutState()
            applyLayoutAndButtons()
        }
        btnPortrait = makePillButton("1×4") {
            maximizedPaneId = null
            currentLayout = "portrait"
            saveLayoutState()
            applyLayoutAndButtons()
        }

        leftGroup.addView(btnLandscape)
        addSpacer(leftGroup, 4)
        leftGroup.addView(btnPortrait)

        paneMaxButtons.clear()
        for (id in 1..4) {
            addSpacer(leftGroup, 4)
            val numBtn = makePillButton(id.toString()) {
                toggleMaximizePane(id)
            }
            paneMaxButtons.add(numBtn)
            leftGroup.addView(numBtn)
        }

        val rightGroup = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val btnReloadAll = makePillButton("↻") {
            panes.forEach { it.session.reload() }
        }
        val btnSettings = makePillButton("⚙") {
            showSettingsDialog()
        }
        rightGroup.addView(btnReloadAll)
        addSpacer(rightGroup, 4)
        rightGroup.addView(btnSettings)

        topbar.addView(leftGroup)
        topbar.addView(rightGroup)
        root.addView(topbar)

        gridContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(2), dp(2), dp(2), dp(2))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        }

        row1 = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        }
        row2 = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        }

        gridContainer.addView(row1)
        gridContainer.addView(row2)
        root.addView(gridContainer)

        setContentView(root)
    }

    private fun addSpacer(parent: LinearLayout, widthDp: Int) {
        parent.addView(View(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(widthDp), 1)
        })
    }

    private fun initPanes() {
        panes.clear()
        for (id in 1..4) {
            val sessionSettings = GeckoSessionSettings.Builder()
                .contextId("pane-$id")
                .usePrivateMode(false)
                .build()
            val session = GeckoSession(sessionSettings)
            session.open(runtime)

            val geckoView = GeckoView(this).apply {
                setSession(session)
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    0,
                    1f
                )
            }

            val card = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setBackgroundColor(Color.BLACK)
                background = GradientDrawable().apply {
                    setColor(Color.BLACK)
                    setStroke(dp(1), Color.parseColor("#2b384d"))
                    cornerRadius = dp(4).toFloat()
                }
                setPadding(dp(1), dp(1), dp(1), dp(1))
            }

            val header = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setBackgroundColor(Color.parseColor("#111827"))
                setPadding(dp(6), dp(2), dp(6), dp(2))
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                )
            }

            val headerTitle = TextView(this).apply {
                text = "${tr("pane")} $id"
                textSize = 11f
                setTextColor(Color.parseColor("#94a3b8"))
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            }

            val reloadBtn = makePillButton("↻") { session.reload() }.apply {
                setPadding(dp(6), dp(1), dp(6), dp(1))
                textSize = 11f
            }
            val maxBtn = makePillButton("⛶") { toggleMaximizePane(id) }.apply {
                setPadding(dp(6), dp(1), dp(6), dp(1))
                textSize = 11f
            }

            header.addView(headerTitle)
            header.addView(reloadBtn)
            addSpacer(header, 4)
            header.addView(maxBtn)

            card.addView(header)
            card.addView(geckoView)

            panes.add(PaneHolder(id, session, geckoView, card, header, headerTitle, maxBtn))
            session.loadUri(DEFAULT_URL)
        }
    }

    private fun toggleMaximizePane(paneId: Int) {
        maximizedPaneId = if (maximizedPaneId == paneId) null else paneId
        saveLayoutState()
        applyLayoutAndButtons()
    }

    private fun saveLayoutState() {
        prefs.edit()
            .putString("layout", currentLayout)
            .putInt("maximizedPaneId", maximizedPaneId ?: 0)
            .apply()
    }

    private fun applyLayoutAndButtons() {
        stylePill(btnLandscape, maximizedPaneId == null && currentLayout == "landscape")
        stylePill(btnPortrait, maximizedPaneId == null && currentLayout == "portrait")
        paneMaxButtons.forEachIndexed { index, btn ->
            stylePill(btn, maximizedPaneId == index + 1)
        }

        row1.removeAllViews()
        row2.removeAllViews()

        panes.forEach { pane ->
            pane.header.visibility = if (hidePaneBars) View.GONE else View.VISIBLE
            pane.headerTitle.text = "${tr("pane")} ${pane.id}"
            pane.maxBtn.text = if (maximizedPaneId == pane.id) "🗗" else "⛶"
        }

        val maxId = maximizedPaneId
        if (maxId != null && maxId in 1..4) {
            gridContainer.orientation = LinearLayout.VERTICAL
            row1.orientation = LinearLayout.HORIZONTAL
            row1.visibility = View.VISIBLE
            row2.visibility = View.GONE

            val target = panes[maxId - 1]
            target.card.layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.MATCH_PARENT
            )
            row1.addView(target.card)
            return
        }

        if (currentLayout == "portrait") {
            gridContainer.orientation = LinearLayout.VERTICAL
            row1.orientation = LinearLayout.VERTICAL
            row1.visibility = View.VISIBLE
            row2.visibility = View.GONE

            panes.forEach { pane ->
                pane.card.layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    0,
                    1f
                ).apply { setMargins(0, dp(1), 0, dp(1)) }
                row1.addView(pane.card)
            }
        } else {
            gridContainer.orientation = LinearLayout.VERTICAL
            row1.orientation = LinearLayout.HORIZONTAL
            row2.orientation = LinearLayout.HORIZONTAL
            row1.visibility = View.VISIBLE
            row2.visibility = View.VISIBLE

            panes.forEachIndexed { idx, pane ->
                pane.card.layoutParams = LinearLayout.LayoutParams(
                    0,
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    1f
                ).apply { setMargins(dp(1), dp(1), dp(1), dp(1)) }
                if (idx < 2) row1.addView(pane.card) else row2.addView(pane.card)
            }
        }
    }

    private fun syncAllReconnectTimers() {
        for (id in 1..4) {
            reconnectRunnables.remove(id)?.let { handler.removeCallbacks(it) }
            val enabled = prefs.getBoolean("reconnect_enabled_$id", false)
            val minutes = prefs.getInt("reconnect_minutes_$id", 30).coerceIn(1, 1440)
            if (enabled) {
                val intervalMs = minutes * 60_000L
                val runnable = object : Runnable {
                    override fun run() {
                        panes.getOrNull(id - 1)?.session?.reload()
                        handler.postDelayed(this, intervalMs)
                    }
                }
                reconnectRunnables[id] = runnable
                handler.postDelayed(runnable, intervalMs)
            }
        }
    }

    private fun showLanguagePickerDialog(isFirstRun: Boolean) {
        val options = arrayOf(
            "🇧🇷  Português (Brasil)",
            "🇺🇸  English",
            "🇪🇸  Español"
        )
        AlertDialog.Builder(this)
            .setTitle("Idioma · Language")
            .setCancelable(!isFirstRun)
            .setItems(options) { _, which ->
                currentLanguage = I18n.supportedLanguages[which]
                prefs.edit().putString("language", currentLanguage).apply()
                applyLayoutAndButtons()
                if (isFirstRun) {
                    showDonationDialog()
                }
            }
            .show()
    }

    private fun showDonationDialog() {
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(dp(20), dp(16), dp(20), dp(8))
        }

        val msg = TextView(this).apply {
            text = tr("donationMessage")
            textSize = 14f
            gravity = Gravity.CENTER
            setTextColor(Color.parseColor("#f1f5f9"))
        }

        val qrWrap = FrameLayout(this).apply {
            setBackgroundColor(Color.WHITE)
            setPadding(dp(8), dp(8), dp(8), dp(8))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                topMargin = dp(12)
                bottomMargin = dp(12)
            }
        }
        val qrImg = ImageView(this).apply {
            setImageResource(R.drawable.pix_qr)
            layoutParams = FrameLayout.LayoutParams(dp(180), dp(180))
        }
        qrWrap.addView(qrImg)

        val pixBox = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0b1120"))
            setPadding(dp(10), dp(10), dp(10), dp(10))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }
        val pixLabel = TextView(this).apply {
            text = tr("pixCopyLabel")
            textSize = 12f
            setTextColor(Color.parseColor("#94a3b8"))
        }
        val pixCodeView = TextView(this).apply {
            text = PIX_CODE
            textSize = 11f
            setTextColor(Color.parseColor("#f1f5f9"))
        }
        pixBox.addView(pixLabel)
        pixBox.addView(pixCodeView)
        pixBox.setOnClickListener {
            val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            clipboard.setPrimaryClip(ClipData.newPlainText("PIX", PIX_CODE))
            Toast.makeText(this, tr("pixCopied"), Toast.LENGTH_LONG).show()
        }

        box.addView(msg)
        box.addView(qrWrap)
        box.addView(pixBox)

        AlertDialog.Builder(this)
            .setTitle(tr("donationTitle"))
            .setView(box)
            .setPositiveButton(tr("close"), null)
            .show()
    }

    private fun showSettingsDialog() {
        val scroll = ScrollView(this)
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(12), dp(20), dp(12))
        }

        val langBtn = Button(this).apply {
            text = "${tr("language")}: $currentLanguage"
            setOnClickListener {
                showLanguagePickerDialog(isFirstRun = false)
            }
        }
        container.addView(langBtn)

        val chkHideBars = CheckBox(this).apply {
            text = tr("hidePaneBars")
            isChecked = hidePaneBars
        }
        container.addView(chkHideBars)

        val chkKeepScreen = CheckBox(this).apply {
            text = tr("keepScreenOn")
            isChecked = keepScreenOn
        }
        container.addView(chkKeepScreen)

        val reconnectTitle = TextView(this).apply {
            text = tr("autoReconnect")
            textSize = 13f
            setPadding(0, dp(10), 0, dp(4))
        }
        container.addView(reconnectTitle)

        val reconnectChecks = mutableListOf<CheckBox>()
        val reconnectInputs = mutableListOf<EditText>()
        for (id in 1..4) {
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
            }
            val chk = CheckBox(this).apply {
                text = "${tr("pane")} $id"
                isChecked = prefs.getBoolean("reconnect_enabled_$id", false)
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            }
            val input = EditText(this).apply {
                inputType = InputType.TYPE_CLASS_NUMBER
                setText(prefs.getInt("reconnect_minutes_$id", 30).toString())
                layoutParams = LinearLayout.LayoutParams(dp(72), LinearLayout.LayoutParams.WRAP_CONTENT)
            }
            reconnectChecks.add(chk)
            reconnectInputs.add(input)
            row.addView(chk)
            row.addView(input)
            container.addView(row)
        }

        val resetBtn = Button(this).apply {
            text = tr("resetUrls")
            setOnClickListener {
                panes.forEach { it.session.loadUri(DEFAULT_URL) }
            }
        }
        container.addView(resetBtn)

        scroll.addView(container)

        AlertDialog.Builder(this)
            .setTitle(tr("settings"))
            .setView(scroll)
            .setNegativeButton(tr("close"), null)
            .setPositiveButton(tr("save")) { _, _ ->
                hidePaneBars = chkHideBars.isChecked
                keepScreenOn = chkKeepScreen.isChecked
                val editor = prefs.edit()
                    .putBoolean("hidePaneBars", hidePaneBars)
                    .putBoolean("keepScreenOn", keepScreenOn)
                for (id in 1..4) {
                    val mins = reconnectInputs[id - 1].text.toString().toIntOrNull()?.coerceIn(1, 1440) ?: 30
                    editor.putBoolean("reconnect_enabled_$id", reconnectChecks[id - 1].isChecked)
                    editor.putInt("reconnect_minutes_$id", mins)
                }
                editor.apply()
                applyKeepScreenOn()
                applyLayoutAndButtons()
                syncAllReconnectTimers()
            }
            .show()
    }
}
