import AsyncStorage from "@react-native-async-storage/async-storage";
import Dexie, { Table } from "dexie";

export const storageKeys = {
  workbench: "personal-workbench:v1"
};

interface KeyValueRow {
  key: string;
  value: string;
  updatedAt: string;
}

class WorkbenchDexie extends Dexie {
  keyValue!: Table<KeyValueRow, string>;

  constructor() {
    super("PersonalWorkbenchLocalDB");
    this.version(1).stores({
      keyValue: "key, updatedAt"
    });
  }
}

const canUseIndexedDB = () =>
  typeof window !== "undefined" &&
  typeof window.indexedDB !== "undefined" &&
  typeof navigator !== "undefined";

let webDb: WorkbenchDexie | undefined;

const getWebDb = () => {
  if (!canUseIndexedDB()) return undefined;
  if (!webDb) webDb = new WorkbenchDexie();
  return webDb;
};

export const jsonStorage = {
  getItem: async (name: string) => {
    const db = getWebDb();
    if (db) {
      const row = await db.keyValue.get(name);
      return row?.value ?? null;
    }
    const value = await AsyncStorage.getItem(name);
    return value ?? null;
  },
  setItem: async (name: string, value: string) => {
    const db = getWebDb();
    if (db) {
      await db.keyValue.put({ key: name, value, updatedAt: new Date().toISOString() });
      return;
    }
    await AsyncStorage.setItem(name, value);
  },
  removeItem: async (name: string) => {
    const db = getWebDb();
    if (db) {
      await db.keyValue.delete(name);
      return;
    }
    await AsyncStorage.removeItem(name);
  }
};

export const sqliteSchemaDraft = `
-- Reserved SQLite shape for future migration from JSON/IndexedDB persistence.
CREATE TABLE IF NOT EXISTS records (
  id TEXT PRIMARY KEY NOT NULL,
  collection TEXT NOT NULL,
  payload TEXT NOT NULL,
  is_private INTEGER DEFAULT 0,
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_records_collection ON records(collection);
CREATE INDEX IF NOT EXISTS idx_records_private ON records(is_private);
`;
