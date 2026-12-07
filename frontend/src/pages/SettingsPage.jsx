import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import "./LessonsPage.css";

export default function SettingsPage({ theme, onThemeChange }) {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const { textSize, moveGuidance, setTextSize, setMoveGuidance } = useSettings();
  return <section className="study-page settings-shell">
    <PageHeader eyebrow="Preferences" title="Settings" description="Adjust the display for this browser." />
    <div className="panel settings-page">
      <h2>Appearance</h2>
      <strong className="settings-colour-label">Colour scheme</strong>
      <p className="muted">Choose the colours used across the application.</p>
      <div className="settings-theme" role="group" aria-label="Colour scheme">
        {[['light', 'Light'], ['dark', 'Dark']].map(([value, label]) => <button key={value} type="button" className="secondary-button" aria-pressed={theme === value} onClick={() => onThemeChange(value)}>{label}</button>)}
      </div>
      <div className="settings-options">
        <label>Text size
          <select value={textSize} onChange={(event) => setTextSize(event.target.value)}>
            <option value="normal">Normal</option>
            <option value="large">Large</option>
            <option value="larger">Larger</option>
          </select>
        </label>
        <label className="settings-checkbox">
          <input type="checkbox" checked={moveGuidance} onChange={(event) => setMoveGuidance(event.target.checked)} />
          Show legal-move markers
        </label>
      </div>
      <p className="muted">Settings are saved in this browser.</p>
    </div>
    {token && <section className="panel settings-account" aria-label="Account">
      <div><h2>Account</h2><p>{user?.username ?? "Signed in"}</p></div>
      <button type="button" className="secondary-button" onClick={() => { logout(); navigate("/login"); }}>Log out</button>
    </section>}
  </section>;
}
