/**
 * Two ways onto the entry bar from the Android home screen: a widget with two buttons, and the same two
 * choices on a long press of the app icon. Speak an entry, or type one.
 *
 * Neither holds a number or reads anything from the app: each opens the app through its own link
 * (`<scheme>://speak`, `<scheme>://add`), where the app lock, if on, still asks first. Written natively
 * (a few lines of Kotlin and XML), so nothing of the app runs in the background for them.
 * The package and the link scheme come from the app config, so renaming the app renames these too.
 */
const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const HEAD = '<?xml version="1.0" encoding="utf-8"?>\n';

/** The widget's words, per app language. English is the default; a test checks all eight are here. */
const STRINGS = {
  en: { label: 'Quick entry', description: 'Speak or type an entry without opening the app first.', speak: 'Speak', type: 'Type', speakLong: 'Speak an entry', typeLong: 'Type an entry' },
  es: { label: 'Apunte rápido', description: 'Di o escribe un movimiento sin abrir antes la app.', speak: 'Hablar', type: 'Escribir', speakLong: 'Decir un movimiento', typeLong: 'Escribir un movimiento' },
  fr: { label: 'Saisie rapide', description: 'Dictez ou saisissez une opération sans ouvrir l’app d’abord.', speak: 'Parler', type: 'Écrire', speakLong: 'Dicter une opération', typeLong: 'Saisir une opération' },
  de: { label: 'Schnell eintragen', description: 'Einen Eintrag sprechen oder tippen, ohne erst die App zu öffnen.', speak: 'Sprechen', type: 'Tippen', speakLong: 'Einen Eintrag sprechen', typeLong: 'Einen Eintrag tippen' },
  it: { label: 'Voce rapida', description: 'Detta o scrivi una voce senza aprire prima l’app.', speak: 'Parla', type: 'Scrivi', speakLong: 'Detta una voce', typeLong: 'Scrivi una voce' },
  ja: { label: 'すばやく記録', description: 'アプリを開かずに、話すか入力して記録します。', speak: '話す', type: '入力', speakLong: '話して記録する', typeLong: '入力して記録する' },
  ko: { label: '빠른 기록', description: '앱을 먼저 열지 않고 말하거나 입력해서 기록해요.', speak: '말하기', type: '입력', speakLong: '말로 기록하기', typeLong: '입력해서 기록하기' },
  zh: { label: '快速记录', description: '不用先打开应用，说一句或输入一笔。', speak: '说', type: '输入', speakLong: '说一笔记录', typeLong: '输入一笔记录' },
};

const xmlText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, "\\'").replace(/"/g, '\\"');
const stringsXml = (s) => `${HEAD}<resources>
  <string name="widget_quick_label">${xmlText(s.label)}</string>
  <string name="widget_quick_description">${xmlText(s.description)}</string>
  <string name="widget_quick_speak">${xmlText(s.speak)}</string>
  <string name="widget_quick_type">${xmlText(s.type)}</string>
  <string name="widget_quick_speak_long">${xmlText(s.speakLong)}</string>
  <string name="widget_quick_type_long">${xmlText(s.typeLong)}</string>
</resources>
`;

const colorsXml = (c) => `${HEAD}<resources>
  <color name="widget_quick_bg">${c.bg}</color>
  <color name="widget_quick_accent">${c.accent}</color>
  <color name="widget_quick_on_accent">${c.onAccent}</color>
  <color name="widget_quick_soft">${c.soft}</color>
  <color name="widget_quick_on_soft">${c.onSoft}</color>
</resources>
`;
// The app's own palette (src/theme): card, accent, text on accent, soft accent and the accent as text on it.
const LIGHT = { bg: '#FFFFFF', accent: '#3D6B5E', onAccent: '#FFFFFF', soft: '#E3EEEA', onSoft: '#3D6B5E' };
const DARK = { bg: '#1F1F1C', accent: '#7FB3A2', onAccent: '#101512', soft: '#23342E', onSoft: '#7FB3A2' };

const shape = (color, radius) => `${HEAD}<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <solid android:color="@color/${color}" />
  <corners android:radius="${radius}dp" />
</shape>
`;
const vector = (pathData) => `${HEAD}<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="20dp" android:height="20dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#FF000000" android:pathData="${pathData}" />
</vector>
`;
const MIC = 'M12,14c1.66,0 2.99,-1.34 2.99,-3L15,5c0,-1.66 -1.34,-3 -3,-3S9,3.34 9,5v6c0,1.66 1.34,3 3,3zM17.3,11c0,3 -2.54,5.1 -5.3,5.1S6.7,14 6.7,11L5,11c0,3.41 2.72,6.23 6,6.72L11,21h2v-3.28c3.28,-0.48 6,-3.3 6,-6.72h-1.7z';
const PENCIL = 'M3,17.25V21h3.75L17.81,9.94l-3.75,-3.75L3,17.25zM20.71,7.04c0.39,-0.39 0.39,-1.02 0,-1.41l-2.34,-2.34c-0.39,-0.39 -1.02,-0.39 -1.41,0l-1.83,1.83 3.75,3.75 1.83,-1.83z';

const button = (id, text, long, bg, fg, icon, marginStart) => `  <TextView
    android:id="@+id/${id}"
    android:layout_width="0dp"
    android:layout_height="match_parent"
    android:layout_weight="1"${marginStart ? '\n    android:layout_marginStart="8dp"' : ''}
    android:background="@drawable/${bg}"
    android:contentDescription="@string/${long}"
    android:drawableStart="@drawable/${icon}"
    android:drawablePadding="6dp"
    android:drawableTint="@color/${fg}"
    android:gravity="center_vertical"
    android:maxLines="1"
    android:paddingStart="14dp"
    android:paddingEnd="14dp"
    android:text="@string/${text}"
    android:textColor="@color/${fg}"
    android:textSize="15sp"
    android:textStyle="bold" />
`;
const LAYOUT = `${HEAD}<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:background="@drawable/widget_quick_bg"
  android:baselineAligned="false"
  android:orientation="horizontal"
  android:padding="8dp">
${button('widget_quick_speak_button', 'widget_quick_speak', 'widget_quick_speak_long', 'widget_quick_button', 'widget_quick_on_accent', 'widget_quick_ic_mic', false)}${button('widget_quick_type_button', 'widget_quick_type', 'widget_quick_type_long', 'widget_quick_button_soft', 'widget_quick_on_soft', 'widget_quick_ic_pencil', true)}</LinearLayout>
`;
const INFO = `${HEAD}<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
  android:description="@string/widget_quick_description"
  android:initialLayout="@layout/widget_quick_entry"
  android:minWidth="180dp"
  android:minHeight="48dp"
  android:previewLayout="@layout/widget_quick_entry"
  android:resizeMode="horizontal"
  android:targetCellWidth="3"
  android:targetCellHeight="1"
  android:updatePeriodMillis="0"
  android:widgetCategory="home_screen" />
`;
// The same glyphs on a soft round ground, for the long-press menu of the app icon.
const shortcutIcon = (pathData) => `${HEAD}<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="48dp" android:height="48dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#FFE3EEEA" android:pathData="M12,12m-12,0a12,12 0,1 0,24 0a12,12 0,1 0,-24 0" />
  <group android:pivotX="12" android:pivotY="12" android:scaleX="0.5" android:scaleY="0.5">
    <path android:fillColor="#FF3D6B5E" android:pathData="${pathData}" />
  </group>
</vector>
`;
const shortcut = (id, pkg, link, icon, short, long) => `  <shortcut android:shortcutId="${id}" android:enabled="true" android:icon="@drawable/${icon}" android:shortcutShortLabel="@string/${short}" android:shortcutLongLabel="@string/${long}">
    <intent android:action="android.intent.action.VIEW" android:targetPackage="${pkg}" android:targetClass="${pkg}.MainActivity" android:data="${link}" />
  </shortcut>
`;
const shortcuts = (pkg, scheme) => `${HEAD}<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
${shortcut('quick_speak', pkg, `${scheme}://speak`, 'quick_entry_shortcut_mic', 'widget_quick_speak', 'widget_quick_speak_long')}${shortcut('quick_type', pkg, `${scheme}://add`, 'quick_entry_shortcut_pencil', 'widget_quick_type', 'widget_quick_type_long')}</shortcuts>
`;

const kotlin = (pkg, scheme) => `package ${pkg}

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews

/** Two buttons on the home screen. Each opens the app on its entry bar; the widget itself holds and reads nothing. */
class QuickEntryWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    for (id in ids) {
      val views = RemoteViews(context.packageName, R.layout.widget_quick_entry)
      views.setOnClickPendingIntent(R.id.widget_quick_speak_button, open(context, "${scheme}://speak", 1))
      views.setOnClickPendingIntent(R.id.widget_quick_type_button, open(context, "${scheme}://add", 2))
      manager.updateAppWidget(id, views)
    }
  }

  private fun open(context: Context, link: String, code: Int): PendingIntent {
    // The link goes to this app only, whatever else on the phone claims the same scheme.
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(link)).setPackage(context.packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return PendingIntent.getActivity(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }
}
`;

module.exports = function withQuickEntry(config) {
  const pkg = config.android?.package;
  const scheme = Array.isArray(config.scheme) ? config.scheme[0] : config.scheme;
  if (!pkg || !scheme) throw new Error('withQuickEntry needs android.package and scheme in the app config');
  if (!/^[a-z][a-z0-9+.-]*$/.test(scheme) || !/^[a-zA-Z][\w.]*$/.test(pkg)) throw new Error('withQuickEntry: unexpected package or scheme');

  config = withDangerousMod(config, ['android', async (cfg) => {
    const main = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main');
    const write = (rel, text) => {
      const file = path.join(main, rel);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
    };
    write(path.join('java', ...pkg.split('.'), 'QuickEntryWidget.kt'), kotlin(pkg, scheme));
    write('res/layout/widget_quick_entry.xml', LAYOUT);
    write('res/xml/widget_quick_entry_info.xml', INFO);
    write('res/drawable/widget_quick_bg.xml', shape('widget_quick_bg', 22));
    write('res/drawable/widget_quick_button.xml', shape('widget_quick_accent', 16));
    write('res/drawable/widget_quick_button_soft.xml', shape('widget_quick_soft', 16));
    write('res/drawable/widget_quick_ic_mic.xml', vector(MIC));
    write('res/drawable/widget_quick_ic_pencil.xml', vector(PENCIL));
    write('res/drawable/quick_entry_shortcut_mic.xml', shortcutIcon(MIC));
    write('res/drawable/quick_entry_shortcut_pencil.xml', shortcutIcon(PENCIL));
    write('res/xml/quick_entry_shortcuts.xml', shortcuts(pkg, scheme));
    write('res/values/widget_quick_colors.xml', colorsXml(LIGHT));
    write('res/values-night/widget_quick_colors.xml', colorsXml(DARK));
    for (const [lang, s] of Object.entries(STRINGS)) write(`res/${lang === 'en' ? 'values' : `values-b+${lang}`}/widget_quick_strings.xml`, stringsXml(s));
    return cfg;
  }]);

  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (!app) return cfg;
    const name = '.QuickEntryWidget';
    app.receiver = (app.receiver ?? []).filter((r) => r.$?.['android:name'] !== name);
    app.receiver.push({
      $: { 'android:name': name, 'android:exported': 'false', 'android:label': '@string/widget_quick_label' },
      'intent-filter': [{ action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] }],
      'meta-data': [{ $: { 'android:name': 'android.appwidget.provider', 'android:resource': '@xml/widget_quick_entry_info' } }],
    });
    // The long-press menu belongs to the activity the launcher starts.
    const launcher = (app.activity ?? []).find((a) => (a['intent-filter'] ?? []).some((f) => (f.category ?? []).some((c) => c.$?.['android:name'] === 'android.intent.category.LAUNCHER')));
    if (launcher) {
      launcher['meta-data'] = (launcher['meta-data'] ?? []).filter((m) => m.$?.['android:name'] !== 'android.app.shortcuts');
      launcher['meta-data'].push({ $: { 'android:name': 'android.app.shortcuts', 'android:resource': '@xml/quick_entry_shortcuts' } });
    }
    return cfg;
  });
};
module.exports.WIDGET_STRINGS = STRINGS;
