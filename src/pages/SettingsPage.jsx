import React from 'react';
import { Check, RotateCcw, SunMoon } from 'lucide-react';
import { ACCENTS, useAppearance } from '../context/AppearanceContext.jsx';
import PageHeading from './PageHeading.jsx';

const fontOptions = [
  { value: 'small', label: 'Small', description: 'Compact interface' },
  { value: 'medium', label: 'Medium', description: 'Comfortable reading' },
  { value: 'large', label: 'Large', description: 'Extra readability' },
];

function SettingsPage() {
  const { preferences, setTheme, setAccent, setFontSize, setFamilyMode, reset } = useAppearance();
  const resetAppearance = () => {
    if (window.confirm('Reset theme, accent color, and font size to SafeBharat defaults?')) reset();
  };
  return <div className="page-content settings-page">
    <PageHeading eyebrow="PERSONALIZE YOUR WORKSPACE" title="Settings" description="Tune SafeBharat’s appearance to suit your workspace." action={<button className="button button-outline reset-button" type="button" onClick={resetAppearance}><RotateCcw size={15}/> Reset defaults</button>}/>
    <div className="settings-layout">
      <section className="panel settings-panel">
        <div className="settings-section-heading"><div className="settings-heading-icon"><SunMoon size={18}/></div><div><h2>Appearance</h2><p>Choose how SafeBharat looks on this device.</p></div></div>
        <div className="setting-block"><div className="setting-label"><b>Theme</b><span>System mode updates automatically when your device theme changes.</span></div>
          <div className="theme-choice-grid" role="radiogroup" aria-label="Theme">
            {[['dark','Dark'],['light','Light'],['system','System']].map(([value,label])=><button type="button" role="radio" aria-checked={preferences.theme===value} key={value} className={`theme-choice ${preferences.theme===value?'is-selected':''}`} onClick={()=>setTheme(value)}><span className={`theme-choice-art ${value}`}><i/><i/><i/></span><span className="theme-choice-label">{label}</span>{preferences.theme===value&&<Check className="choice-check" size={15}/>}</button>)}
          </div>
        </div>
        <div className="setting-divider"/>
        <div className="setting-block"><div className="setting-label"><b>Accent color</b><span>Apply a highlight color across buttons, active navigation, and controls.</span></div>
          <div className="accent-options" role="radiogroup" aria-label="Accent color">{Object.entries(ACCENTS).map(([key,color])=><button type="button" key={key} className={`accent-option ${preferences.accent===key?'is-selected':''}`} role="radio" aria-checked={preferences.accent===key} aria-label={color.label} title={color.label} onClick={()=>setAccent(key)} style={{'--swatch':color.value}}><span>{preferences.accent===key&&<Check size={15}/>}</span><small>{color.label}</small></button>)}</div>
        </div>
        <div className="setting-divider"/>
        <div className="setting-block"><div className="setting-label"><b>Interface text size</b><span>Adjust the text across navigation, cards, forms, and analysis results.</span></div>
          <div className="font-size-options" role="radiogroup" aria-label="Interface text size">{fontOptions.map(({value,label,description})=><button type="button" role="radio" aria-checked={preferences.fontSize===value} key={value} className={`font-choice ${preferences.fontSize===value?'is-selected':''}`} onClick={()=>setFontSize(value)}><span className={`font-sample ${value}`}>Aa</span><span><b>{label}</b><small>{description}</small></span>{preferences.fontSize===value&&<Check size={15}/>}</button>)}</div>
        </div>
        <div className="setting-divider"/>
        <div className="setting-block family-mode-setting">
          <div className="setting-label"><b>Family safety mode</b><span>Use simpler explanations and extra scam-safety guidance in scan results.</span></div>
          <label className="appearance-switch"><input type="checkbox" checked={preferences.familyMode} onChange={event => setFamilyMode(event.target.checked)} aria-label="Enable Family safety mode"/><span className="appearance-switch-track"/><span className="appearance-switch-state">{preferences.familyMode ? 'On' : 'Off'}</span></label>
        </div>      </section>
      <aside className="panel appearance-preview-panel"><div className="preview-heading"><div><span className="preview-kicker">LIVE PREVIEW</span><h2>Your appearance</h2></div><span className="preview-live-dot"/></div>
        <div className="appearance-preview" style={{'--preview-accent':ACCENTS[preferences.accent].value}}>
          <div className="preview-card-top"><span className="preview-shield"><span>✓</span></span><span className="preview-status">PROTECTED</span></div>
          <h3>Stay safer online</h3><p>Your security overview is ready. Review a message or link whenever something feels suspicious.</p>
          <button className="preview-action" type="button">Start an analysis <span>→</span></button>
          <div className="preview-footer"><span className="preview-footer-dot"/> Preferences update instantly</div>
        </div>
        <div className="preview-summary"><div><span>THEME</span><b>{preferences.theme==='system'?'System':preferences.theme==='dark'?'Dark':'Light'}</b></div><div><span>ACCENT</span><b><i style={{background:ACCENTS[preferences.accent].value}}/>{ACCENTS[preferences.accent].label}</b></div><div><span>TEXT</span><b>{preferences.fontSize[0].toUpperCase()+preferences.fontSize.slice(1)}</b></div></div>
      </aside>
    </div>
    <div className="settings-note"><span className="settings-note-mark">i</span><span>Your appearance preferences are saved in this browser and apply across all SafeBharat pages.</span></div>
  </div>;
}

export default SettingsPage;
