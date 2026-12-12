import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'safebharat.appearance.v1';
export const DEFAULT_APPEARANCE = Object.freeze({ theme: 'dark', accent: 'purple', fontSize: 'medium', familyMode: false });
export const ACCENTS = Object.freeze({
  purple: { label: 'Purple', value: '#a78bfa' },
  blue: { label: 'Blue', value: '#6f8cff' },
  cyan: { label: 'Cyan', value: '#25bed4' },
  green: { label: 'Green', value: '#35c48a' },
  orange: { label: 'Orange', value: '#f2a44a' },
  red: { label: 'Red', value: '#f06475' },
  pink: { label: 'Pink', value: '#e77bb8' },
});
const FONT_SCALES = { small: '0.94', medium: '1', large: '1.08' };
const AppearanceContext = createContext(null);

function readSavedAppearance() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      theme: ['dark', 'light', 'system'].includes(saved.theme) ? saved.theme : DEFAULT_APPEARANCE.theme,
      accent: Object.hasOwn(ACCENTS, saved.accent) ? saved.accent : DEFAULT_APPEARANCE.accent,
      fontSize: Object.hasOwn(FONT_SCALES, saved.fontSize) ? saved.fontSize : DEFAULT_APPEARANCE.fontSize,
      familyMode: saved.familyMode === true,
    };
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

export function AppearanceProvider({ children }) {
  const [preferences, setPreferences] = useState(readSavedAppearance);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true);
  const resolvedTheme = preferences.theme === 'system' ? (systemDark ? 'dark' : 'light') : preferences.theme;

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return undefined;
    const update = event => setSystemDark(event.matches);
    setSystemDark(media.matches);
    media.addEventListener?.('change', update);
    if (!media.addEventListener) media.addListener(update);
    return () => {
      media.removeEventListener?.('change', update);
      if (!media.removeEventListener) media.removeListener(update);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.style.colorScheme = resolvedTheme;
    root.style.setProperty('--accent-color', ACCENTS[preferences.accent].value);
    root.style.setProperty('--font-scale', FONT_SCALES[preferences.fontSize]);
  }, [preferences, resolvedTheme]);

  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences)); } catch { /* Storage can be unavailable in private browsing. */ }
  }, [preferences]);

  const setTheme = useCallback(theme => setPreferences(current => ({ ...current, theme })), []);
  const setAccent = useCallback(accent => setPreferences(current => ({ ...current, accent })), []);
  const setFontSize = useCallback(fontSize => setPreferences(current => ({ ...current, fontSize })), []);
  const setFamilyMode = useCallback(familyMode => setPreferences(current => ({ ...current, familyMode })), []);
  const reset = useCallback(() => setPreferences({ ...DEFAULT_APPEARANCE }), []);
  const value = useMemo(() => ({ preferences, resolvedTheme, setTheme, setAccent, setFontSize, setFamilyMode, reset }), [preferences, resolvedTheme, setTheme, setAccent, setFontSize, setFamilyMode, reset]);

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance() {
  const context = useContext(AppearanceContext);
  if (!context) throw new Error('useAppearance must be used inside AppearanceProvider');
  return context;
}
