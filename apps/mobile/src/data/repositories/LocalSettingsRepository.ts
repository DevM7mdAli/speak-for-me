import { getDatabase } from '../database';
import { firstRunSettings } from '../firstRunSettings';
import type { AppSettings } from '../models';
import { migrateSettings } from '../settingsMigration';
import type { SettingsRepository } from './SettingsRepository';

const SETTINGS_KEY = 'app_settings';

export class LocalSettingsRepository implements SettingsRepository {
  async get(): Promise<AppSettings> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM settings WHERE key = ?',
      [SETTINGS_KEY],
    );
    if (!row) {
      return firstRunSettings();
    }
    try {
      return migrateSettings(JSON.parse(row.value));
    } catch {
      return firstRunSettings();
    }
  }

  async save(settings: AppSettings): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [SETTINGS_KEY, JSON.stringify(settings)],
    );
  }

  async reset(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM settings WHERE key = ?', [SETTINGS_KEY]);
  }
}
