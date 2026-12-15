/**
 * What Android's own backup, and a move to a new phone, may carry: one directory, and nothing else.
 *
 * The database, the settings, the scheduled reminders and the secure store stay on the phone. The one
 * directory is where the app keeps its automatic backup, a file that exists only while the person has that
 * setting on (`src/lib/phoneBackup.ts`; the path here must match `PHONE_BACKUP_DIR`, which a test checks).
 *
 * - Android 12 and later read the data-extraction rules. Cloud backup is skipped altogether on a phone whose
 *   backup is not encrypted with the screen lock (`disableIfNoEncryptionCapabilities`).
 * - Android 9 to 11 read the full-backup rules in `xml-v28`: the directory goes only into a backup that is
 *   encrypted on the phone, or straight to another phone.
 * - Android 7 and 8 cannot ask for an encrypted backup, so their rules (plain `xml`) carry nothing.
 *
 * Naming an `<include>` means only what is included travels; libraries' own rules are replaced.
 */
const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const NAME = 'onlybudget_backup';
const DIR = 'phone-backup/';
const DOMAINS = ['root', 'file', 'database', 'sharedpref', 'external'];
const HEAD = '<?xml version="1.0" encoding="utf-8"?>\n';
const EXTRACTION = `${HEAD}<data-extraction-rules>
  <cloud-backup disableIfNoEncryptionCapabilities="true">
    <include domain="file" path="${DIR}" />
  </cloud-backup>
  <device-transfer>
    <include domain="file" path="${DIR}" />
  </device-transfer>
</data-extraction-rules>
`;
const FULL_BACKUP_V28 = `${HEAD}<full-backup-content>
  <include domain="file" path="${DIR}" requireFlags="clientSideEncryption" />
  <include domain="file" path="${DIR}" requireFlags="deviceToDeviceTransfer" />
</full-backup-content>
`;
const FULL_BACKUP_NONE = `${HEAD}<full-backup-content>\n${DOMAINS.map((d) => `  <exclude domain="${d}" path="." />`).join('\n')}\n</full-backup-content>\n`;

module.exports = function withBackupRules(config) {
  config = withDangerousMod(config, ['android', async (cfg) => {
    const res = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
    const write = (folder, file, text) => {
      fs.mkdirSync(path.join(res, folder), { recursive: true });
      fs.writeFileSync(path.join(res, folder, file), text);
    };
    write('xml', `${NAME}_extraction.xml`, EXTRACTION);
    write('xml', `${NAME}_full.xml`, FULL_BACKUP_NONE);
    write('xml-v28', `${NAME}_full.xml`, FULL_BACKUP_V28);
    return cfg;
  }]);
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app) {
      app.$['android:dataExtractionRules'] = `@xml/${NAME}_extraction`;
      app.$['android:fullBackupContent'] = `@xml/${NAME}_full`;
      app.$['android:allowBackup'] = 'true';
      // These win over any library's own rules.
      const replace = new Set(String(app.$['tools:replace'] ?? '').split(',').filter(Boolean));
      ['android:dataExtractionRules', 'android:fullBackupContent', 'android:allowBackup'].forEach((a) => replace.add(a));
      app.$['tools:replace'] = [...replace].join(',');
      cfg.modResults.manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    }
    return cfg;
  });
};
module.exports.BACKUP_DIR = DIR;
