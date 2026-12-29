import { AnswerValue, TestMode } from './scoring';

const ANSWERS_KEY = 'pnp_answers_v2';
const INDEX_KEY = 'pnp_current_index_v2';
const MODE_KEY = 'pnp_mode_v2';
const ORDER_KEY = 'pnp_order_v2';
const THEME_KEY = 'pnp_theme_v1';

export type ThemeMode = 'light' | 'dark';

export function loadAnswers(): Record<string, AnswerValue> {
  try {
    const raw = localStorage.getItem(ANSWERS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, AnswerValue>;
  } catch {
    return {};
  }
}

export function saveAnswers(answers: Record<string, AnswerValue>): void {
  try {
    localStorage.setItem(ANSWERS_KEY, JSON.stringify(answers));
  } catch {
    // Ignore
  }
}

export function loadCurrentIndex(): number {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
  } catch {
    return 0;
  }
}

export function saveCurrentIndex(index: number): void {
  try {
    localStorage.setItem(INDEX_KEY, String(index));
  } catch {
    // Ignore
  }
}

export function loadTestMode(): TestMode {
  try {
    const raw = localStorage.getItem(MODE_KEY);
    return raw === 'quick' || raw === 'deep' ? raw : 'quick';
  } catch {
    return 'quick';
  }
}

export function saveTestMode(mode: TestMode): void {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // Ignore
  }
}

export function loadStatementOrder(): string[] {
  try {
    const raw = localStorage.getItem(ORDER_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

export function saveStatementOrder(order: string[]): void {
  try {
    localStorage.setItem(ORDER_KEY, JSON.stringify(order));
  } catch {
    // Ignore
  }
}

export function clearTestProgress(): void {
  try {
    localStorage.removeItem(ANSWERS_KEY);
    localStorage.removeItem(INDEX_KEY);
    localStorage.removeItem(ORDER_KEY);
  } catch {
    // Ignore
  }
}

export function loadTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Ignore
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}
