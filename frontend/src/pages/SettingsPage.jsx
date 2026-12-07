import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { SegmentedControl, Switch } from "../components/Controls.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import "./LessonsPage.css";

const TEXT_SIZE_OPTIONS = [["default", "Default"], ["large", "Large"], ["xlarge", "Extra large"]];
const THEME_OPTIONS = [["light", "Light"], ["dark", "Dark"]];

export default function SettingsPage({ theme, onThemeChange }) {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const settings = useSettings();
  return <section className="study-page settings-shell">
    <PageHeader eyebrow="Preferences" title="Settings" description="Adjust learning aids and the display." />
    <section className="panel settings-page settings-learning" aria-labelledby="settings-learning-title">
      <h2 id="settings-learning-title">Learning and accessibility</h2>
      <div className="settings-grid">
        <Switch label="Coach tips" description="Short advice during games and lessons" checked={settings.coachTips}
          onChange={(value) => settings.setPreference("coachTips", value)} />
        <Switch label="Show legal moves" description="Dots on squares the selected piece can reach" checked={settings.showLegalMoves}
          onChange={(value) => settings.setPreference("showLegalMoves", value)} />
        <Switch label="Confirm moves on touch" description="Tap a square, then confirm" checked={settings.confirmMoves}
          onChange={(value) => settings.setPreference("confirmMoves", value)} />
        <Switch label="Show the start guide" description="The first-steps card on Play overview" checked={!settings.startGuideHidden}
          onChange={(value) => settings.setPreference("startGuideHidden", !value)} />
        <div className="setting-row">
          <div className="setting-copy"><strong id="settings-text-size">Text size</strong><span>Applies to the whole application</span></div>
          <SegmentedControl label="Text size" value={settings.textSize} options={TEXT_SIZE_OPTIONS} onChange={(value) => settings.setPreference("textSize", value)} />
        </div>
        <div className="setting-row">
          <div className="setting-copy"><strong>Colour scheme</strong><span>Existing setting</span></div>
          <SegmentedControl label="Colour scheme" value={theme} options={THEME_OPTIONS} onChange={onThemeChange} />
        </div>
      </div>
      <p className="muted settings-storage-note">{token ? "Saved in this browser for your account." : "Saved in this browser."}</p>
    </section>
    {token && <section className="panel settings-account" aria-label="Account">
      <div><h2>Account</h2><p>{user?.username ?? "Signed in"}</p></div>
      <button type="button" className="secondary-button" onClick={() => { logout(); navigate("/login"); }}>Log out</button>
    </section>}
  </section>;
}
