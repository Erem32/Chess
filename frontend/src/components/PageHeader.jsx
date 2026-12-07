import { Link, NavLink, useLocation } from "react-router-dom";
import UiIcon from "./UiIcon.jsx";

export default function PageHeader({ eyebrow, title, description, showBack = true, backToList }) {
  const { pathname } = useLocation();
  const studyPaths = [["/puzzles", "Puzzles", "Find the best move"], ["/lessons", "Lessons", "Learn the rules"],
    ["/opening", "Openings", "First moves to know"], ["/examples", "Examples", "Watch a move explained"]];
  const showStudyTabs = !backToList && studyPaths.some(([path]) => path === pathname);
  return <header className="study-header">
    {(showBack || backToList) && <nav className="study-navigation" aria-label="Page navigation">
      {showBack && <Link className="study-back" to="/dashboard"><UiIcon name="back" /> Dashboard</Link>}
      {backToList && <button type="button" className="study-inline-back" onClick={backToList.onClick}><UiIcon name="back" /> {backToList.label}</button>}
    </nav>}
    <p className="study-eyebrow">{eyebrow}</p>
    <h1>{showStudyTabs ? "Study room" : title}</h1>
    {description && !showStudyTabs && <p className="study-description">{description}</p>}
    {showStudyTabs && <nav className="study-section-tabs" aria-label="Study sections">
      {studyPaths.map(([path, label, subtitle]) => {
        const id = `study-tab-${path.slice(1)}`;
        return <NavLink key={path} to={path} className={({ isActive }) => isActive ? "is-active" : ""} aria-labelledby={`${id}-label`} aria-describedby={`${id}-subtitle`}>
          <span id={`${id}-label`} className="study-tab-label">{label}</span><span id={`${id}-subtitle`} className="study-tab-subtitle">{subtitle}</span>
        </NavLink>;
      })}
    </nav>}
  </header>;
}
