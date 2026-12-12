import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Monitor, Moon, Sun } from 'lucide-react';
import { useAppearance } from '../context/AppearanceContext.jsx';

const options = [
  { value: 'dark', label: 'Dark mode', Icon: Moon },
  { value: 'light', label: 'Light mode', Icon: Sun },
  { value: 'system', label: 'System mode', Icon: Monitor },
];

export default function ThemeSwitcher() {
  const { preferences, setTheme } = useAppearance();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const selected = options.find(option => option.value === preferences.theme) || options[0];

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = event => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    const closeEscape = event => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeEscape);
    };
  }, [open]);

  return <div className="theme-switcher" ref={rootRef}>
    <button className="theme-trigger" type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <selected.Icon size={16} aria-hidden="true"/><span>{selected.label}</span><ChevronDown size={14} aria-hidden="true"/>
    </button>
    {open && <div className="theme-menu" role="menu" aria-label="Choose appearance theme">
      {options.map(({ value, label, Icon }) => <button key={value} role="menuitemradio" aria-checked={preferences.theme === value} className={`theme-menu-option ${preferences.theme === value ? 'selected' : ''}`} type="button" onClick={() => { setTheme(value); setOpen(false); }}>
        <Icon size={16} aria-hidden="true"/><span>{label}</span>{preferences.theme === value && <Check size={15} aria-hidden="true"/>}
      </button>)}
      <div className="theme-menu-note">System mode follows your device setting</div>
    </div>}
  </div>;
}
