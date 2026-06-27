export interface AppSettings {
  showCharacter: boolean;
  ttsEnabled: boolean;
  characterVoice: boolean;
  hiEnabled: boolean;
  language: 'zh' | 'en';
  characterSize: 'small' | 'large';
  bgmEnabled: boolean;
}

const STORAGE_KEY = 'elsa_settings';

const defaultSettings: AppSettings = {
  showCharacter: true,
  ttsEnabled: true,
  characterVoice: true,
  hiEnabled: false,
  language: 'zh',
  characterSize: 'large',
  bgmEnabled: false,
};

function loadSettings(): AppSettings {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...defaultSettings, ...parsed };
    }
  } catch {}
  return { ...defaultSettings };
}

function persistSettings(s: AppSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {}
}

let currentSettings: AppSettings = loadSettings();

let listeners: Array<(s: AppSettings) => void> = [];

export function getSettings(): AppSettings {
  return currentSettings;
}

export function updateSettings(partial: Partial<AppSettings>) {
  currentSettings = { ...currentSettings, ...partial };
  persistSettings(currentSettings);
  listeners.forEach(fn => fn(currentSettings));
}

export function subscribeSettings(fn: (s: AppSettings) => void) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter(f => f !== fn);
  };
}

export function resetSettings() {
  currentSettings = { ...defaultSettings };
  persistSettings(currentSettings);
  listeners.forEach(fn => fn(currentSettings));
}
