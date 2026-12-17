/**
 * The "what's left" widget for the Android home screen: the one number the Today card leads with, its label,
 * and the same Speak and Type buttons as the quick-entry widget beside it.
 *
 * How it gets its number without running the app: the app writes a small file whenever its numbers change
 * (`src/lib/leftWidget.ts`: the number as text, its label, the day and the period's last day, nothing else),
 * and the widget reads that file. Native code never opens the database. What it will not show:
 *   - anything, while the app lock is on (the file then says only "locked");
 *   - a number whose period is over (it asks to open the app instead);
 *   - a number from an earlier day without saying so ("as of ...").
 *
 * Three small classes, written into the app's own package:
 *   - `LeftWidget`: draws the widget from the file. Not exported: only the system can ask it to draw.
 *   - `LeftWidgetInit`: a provider that serves nothing; Android creates it when the app's process starts,
 *     which is where the watch below begins, with no change to the app's own startup code.
 *   - `LeftWidgetWatch`: watches the one directory while the app is running and redraws on a new file.
 * Between those, Android redraws it every half hour (the shortest it allows), so a new day is noticed.
 *
 * The directory is not the one Android's backup carries (`withBackupRules.js`), so the file never leaves the
 * phone. The buttons and the rounded ground are the quick-entry widget's own (`withQuickEntry.js`, which must
 * be listed in the app config too): its drawables, colours and the two long labels are reused, not copied.
 */
const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const HEAD = '<?xml version="1.0" encoding="utf-8"?>\n';
/** Where the app writes the file, under its own files directory. A test holds these to `src/lib/leftWidget.ts`. */
const DIR = 'widget';
const FILE = 'left.json';
const VERSION = 1;
const MAX_TEXT = 60;

/** The widget's own words, per app language: its name and description in the picker, and its two states without a number. */
const STRINGS = {
  en: { label: 'What’s left', description: 'What is left to spend this period, with Speak and Type beside it.', open: 'Open the app to see what is left', locked: 'Hidden while the app lock is on. Tap to open.' },
  es: { label: 'Lo que queda', description: 'Lo que queda para gastar en este periodo, con Hablar y Escribir al lado.', open: 'Abre la app para ver lo que queda', locked: 'Oculto mientras el bloqueo de la app está activado. Toca para abrir.' },
  fr: { label: 'Ce qu’il reste', description: 'Ce qu’il reste à dépenser sur la période, avec Parler et Écrire à côté.', open: 'Ouvrez l’app pour voir ce qu’il reste', locked: 'Masqué tant que le verrouillage de l’app est activé. Touchez pour ouvrir.' },
  de: { label: 'Was übrig ist', description: 'Was in diesem Zeitraum noch übrig ist, daneben Sprechen und Tippen.', open: 'App öffnen, um zu sehen, was übrig ist', locked: 'Verborgen, solange die App-Sperre an ist. Zum Öffnen tippen.' },
  it: { label: 'Quanto resta', description: 'Quanto resta da spendere nel periodo, con Parla e Scrivi accanto.', open: 'Apri l’app per vedere quanto resta', locked: 'Nascosto finché il blocco dell’app è attivo. Tocca per aprire.' },
  ja: { label: '残り', description: '今の期間に使える残りを表示します。「話す」と「入力」のボタン付き。', open: 'アプリを開くと残りが表示されます', locked: 'アプリのロック中は表示されません。タップして開きます。' },
  ko: { label: '남은 금액', description: '이번 기간에 남은 금액을 보여 줘요. 말하기와 입력 버튼도 함께 있어요.', open: '앱을 열면 남은 금액이 보여요', locked: '앱 잠금이 켜져 있는 동안에는 숨겨져요. 탭해서 여세요.' },
  zh: { label: '还剩多少', description: '显示本期还能花多少，旁边有“说”和“输入”。', open: '打开应用查看还剩多少', locked: '应用锁开启时不显示。点按打开。' },
};

const xmlText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, "\\'").replace(/"/g, '\\"');
const stringsXml = (s) => `${HEAD}<resources>
  <string name="widget_left_label">${xmlText(s.label)}</string>
  <string name="widget_left_description">${xmlText(s.description)}</string>
  <string name="widget_left_open">${xmlText(s.open)}</string>
  <string name="widget_left_locked">${xmlText(s.locked)}</string>
</resources>
`;

// The app's own palette (src/theme): text, muted text, the number in the income hue, and the calm warning hue.
const LIGHT = { text: '#1F1F1D', muted: '#5F5E5A', number: '#3D6B5E', warn: '#8C6D3F' };
const DARK = { text: '#EDEBE6', muted: '#B5B3AA', number: '#7FB3A2', warn: '#C9A46B' };
const colorsXml = (c) => `${HEAD}<resources>
  <color name="widget_left_text">${c.text}</color>
  <color name="widget_left_muted">${c.muted}</color>
  <color name="widget_left_number">${c.number}</color>
  <color name="widget_left_warn">${c.warn}</color>
</resources>
`;

// Two views for the number, one per colour, and the widget shows one of them: a colour set from code would
// be fixed when it was drawn, while a colour named in the layout follows light and dark by itself.
const number = (id, color) => `    <TextView
      android:id="@+id/${id}"
      android:layout_width="match_parent"
      android:layout_height="wrap_content"
      android:ellipsize="end"
      android:maxLines="1"
      android:textColor="@color/${color}"
      android:textSize="28sp"
      android:textStyle="bold"
      android:visibility="gone" />
`;
const iconButton = (id, long, bg, fg, icon) => `  <ImageView
    android:id="@+id/${id}"
    android:layout_width="44dp"
    android:layout_height="44dp"
    android:layout_marginStart="8dp"
    android:background="@drawable/${bg}"
    android:contentDescription="@string/${long}"
    android:padding="12dp"
    android:src="@drawable/${icon}"
    android:tint="@color/${fg}" />
`;
const LAYOUT = `${HEAD}<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:id="@+id/widget_left_root"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:background="@drawable/widget_quick_bg"
  android:baselineAligned="false"
  android:gravity="center_vertical"
  android:orientation="horizontal"
  android:padding="12dp">
  <LinearLayout
    android:layout_width="0dp"
    android:layout_height="wrap_content"
    android:layout_weight="1"
    android:orientation="vertical">
${number('widget_left_amount', 'widget_left_number')}${number('widget_left_amount_short', 'widget_left_warn')}    <TextView
      android:id="@+id/widget_left_text"
      android:layout_width="match_parent"
      android:layout_height="wrap_content"
      android:ellipsize="end"
      android:maxLines="2"
      android:text="@string/widget_left_open"
      android:textColor="@color/widget_left_text"
      android:textSize="13sp" />
    <TextView
      android:id="@+id/widget_left_as_of"
      android:layout_width="match_parent"
      android:layout_height="wrap_content"
      android:ellipsize="end"
      android:maxLines="1"
      android:textColor="@color/widget_left_muted"
      android:textSize="11sp"
      android:visibility="gone" />
  </LinearLayout>
${iconButton('widget_left_speak', 'widget_quick_speak_long', 'widget_quick_button', 'widget_quick_on_accent', 'widget_quick_ic_mic')}${iconButton('widget_left_type', 'widget_quick_type_long', 'widget_quick_button_soft', 'widget_quick_on_soft', 'widget_quick_ic_pencil')}</LinearLayout>
`;
const INFO = `${HEAD}<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
  android:description="@string/widget_left_description"
  android:initialLayout="@layout/widget_left"
  android:minWidth="250dp"
  android:minHeight="110dp"
  android:minResizeWidth="180dp"
  android:minResizeHeight="80dp"
  android:previewLayout="@layout/widget_left"
  android:resizeMode="horizontal|vertical"
  android:targetCellWidth="4"
  android:targetCellHeight="2"
  android:updatePeriodMillis="1800000"
  android:widgetCategory="home_screen" />
`;

const kotlin = (pkg, scheme) => `package ${pkg}

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.database.Cursor
import android.net.Uri
import android.os.FileObserver
import android.view.View
import android.widget.RemoteViews
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import org.json.JSONObject

/**
 * What is left, on the home screen. Draws from the one small file the app writes; opens nothing but this app.
 * It never reads the database, and shows no number while the app lock is on or once the period is over.
 */
class LeftWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val views = render(context)
    for (id in ids) manager.updateAppWidget(id, views)
  }

  companion object {
    private const val MAX_BYTES = 4096L
    private const val MAX_TEXT = ${MAX_TEXT}

    /** Redraws every copy of the widget on the home screen; does nothing when there is none. */
    fun refresh(context: Context) {
      try {
        val manager = AppWidgetManager.getInstance(context) ?: return
        val ids = manager.getAppWidgetIds(ComponentName(context, LeftWidget::class.java))
        if (ids.isEmpty()) return
        val views = render(context)
        for (id in ids) manager.updateAppWidget(id, views)
      } catch (e: Exception) {
        // A launcher that is not there yet: the next half-hour update draws it.
      }
    }

    private fun read(context: Context): JSONObject? = try {
      val file = File(File(context.filesDir, "${DIR}"), "${FILE}")
      if (!file.isFile || file.length() > MAX_BYTES) null else JSONObject(file.readText(Charsets.UTF_8))
    } catch (e: Exception) {
      null
    }

    private fun text(o: JSONObject, key: String): String = o.optString(key, "").take(MAX_TEXT)

    private fun render(context: Context): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.widget_left)
      val today = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
      val data = read(context)?.takeIf { it.optInt("v") == ${VERSION} }
      val until = data?.let { text(it, "until") } ?: ""
      val amount = data?.let { text(it, "amount") } ?: ""
      val day = data?.let { text(it, "day") } ?: ""
      var number = ""
      var short = false
      var asOf = ""
      val words: String
      if (data != null && data.optBoolean("locked")) {
        words = context.getString(R.string.widget_left_locked)
      } else if (data == null || amount.isEmpty() || until.length != 10 || today > until) {
        // No file yet, or the period the number belonged to is over: no number rather than an old one.
        words = context.getString(R.string.widget_left_open)
      } else {
        number = amount
        short = data.optBoolean("short")
        words = text(data, "label")
        if (day != today) asOf = text(data, "asOf")
      }
      views.setTextViewText(R.id.widget_left_amount, number)
      views.setTextViewText(R.id.widget_left_amount_short, number)
      views.setViewVisibility(R.id.widget_left_amount, if (number.isNotEmpty() && !short) View.VISIBLE else View.GONE)
      views.setViewVisibility(R.id.widget_left_amount_short, if (number.isNotEmpty() && short) View.VISIBLE else View.GONE)
      views.setTextViewText(R.id.widget_left_text, words)
      views.setTextViewText(R.id.widget_left_as_of, asOf)
      views.setViewVisibility(R.id.widget_left_as_of, if (asOf.isNotEmpty()) View.VISIBLE else View.GONE)
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
      if (launch != null) {
        views.setOnClickPendingIntent(R.id.widget_left_root, PendingIntent.getActivity(context, 10, launch.setPackage(context.packageName), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
      }
      views.setOnClickPendingIntent(R.id.widget_left_speak, open(context, "${scheme}://speak", 11))
      views.setOnClickPendingIntent(R.id.widget_left_type, open(context, "${scheme}://add", 12))
      return views
    }

    private fun open(context: Context, link: String, code: Int): PendingIntent {
      // The link goes to this app only, whatever else on the phone claims the same scheme.
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(link)).setPackage(context.packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      return PendingIntent.getActivity(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }
  }
}

/** Redraws the widget when the app writes or removes its file. Lives only as long as the app's process. */
object LeftWidgetWatch {
  private var observer: FileObserver? = null

  @Suppress("DEPRECATION")
  fun start(context: Context) {
    if (observer != null) return
    try {
      val dir = File(context.filesDir, "${DIR}")
      dir.mkdirs()
      val watch = object : FileObserver(dir.path, CLOSE_WRITE or MOVED_TO or DELETE) {
        override fun onEvent(event: Int, name: String?) {
          if (name == "${FILE}") LeftWidget.refresh(context)
        }
      }
      watch.startWatching()
      observer = watch
    } catch (e: Exception) {
      // Without the watch the widget still follows the half-hour update.
    }
  }
}

/**
 * Serves nothing. Android creates every provider of an app when its process starts, before anything else
 * of the app runs: that moment is used to start the watch. Not exported, so no other app can reach it.
 */
class LeftWidgetInit : ContentProvider() {
  override fun onCreate(): Boolean {
    context?.applicationContext?.let { LeftWidgetWatch.start(it) }
    return true
  }

  override fun query(uri: Uri, projection: Array<out String>?, selection: String?, selectionArgs: Array<out String>?, sortOrder: String?): Cursor? = null

  override fun getType(uri: Uri): String? = null

  override fun insert(uri: Uri, values: ContentValues?): Uri? = null

  override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int = 0

  override fun update(uri: Uri, values: ContentValues?, selection: String?, selectionArgs: Array<out String>?): Int = 0
}
`;

module.exports = function withLeftWidget(config) {
  const pkg = config.android?.package;
  const scheme = Array.isArray(config.scheme) ? config.scheme[0] : config.scheme;
  if (!pkg || !scheme) throw new Error('withLeftWidget needs android.package and scheme in the app config');
  if (!/^[a-z][a-z0-9+.-]*$/.test(scheme) || !/^[a-zA-Z][\w.]*$/.test(pkg)) throw new Error('withLeftWidget: unexpected package or scheme');

  config = withDangerousMod(config, ['android', async (cfg) => {
    const main = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main');
    const write = (rel, text) => {
      const file = path.join(main, rel);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
    };
    write(path.join('java', ...pkg.split('.'), 'LeftWidget.kt'), kotlin(pkg, scheme));
    write('res/layout/widget_left.xml', LAYOUT);
    write('res/xml/widget_left_info.xml', INFO);
    write('res/values/widget_left_colors.xml', colorsXml(LIGHT));
    write('res/values-night/widget_left_colors.xml', colorsXml(DARK));
    for (const [lang, s] of Object.entries(STRINGS)) write(`res/${lang === 'en' ? 'values' : `values-b+${lang}`}/widget_left_strings.xml`, stringsXml(s));
    return cfg;
  }]);

  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (!app) return cfg;
    const name = '.LeftWidget';
    app.receiver = (app.receiver ?? []).filter((r) => r.$?.['android:name'] !== name);
    app.receiver.push({
      $: { 'android:name': name, 'android:exported': 'false', 'android:label': '@string/widget_left_label' },
      'intent-filter': [{ action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] }],
      'meta-data': [{ $: { 'android:name': 'android.appwidget.provider', 'android:resource': '@xml/widget_left_info' } }],
    });
    const init = '.LeftWidgetInit';
    app.provider = (app.provider ?? []).filter((p) => p.$?.['android:name'] !== init);
    app.provider.push({ $: { 'android:name': init, 'android:authorities': `${pkg}.leftwidget`, 'android:exported': 'false' } });
    return cfg;
  });
};
module.exports.LEFT_WIDGET_STRINGS = STRINGS;
module.exports.LEFT_WIDGET_DIR = DIR;
module.exports.LEFT_WIDGET_FILE = FILE;
module.exports.LEFT_WIDGET_VERSION = VERSION;
module.exports.LEFT_WIDGET_MAX_TEXT = MAX_TEXT;
