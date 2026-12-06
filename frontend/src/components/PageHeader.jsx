import { Link, NavLink, useLocation } from "react-router-dom";
import UiIcon from "./UiIcon.jsx";

export default function PageHeader({ eyebrow, title, description, showBack = true, backToList }) {
  const { pathname } = useLocation();
  const studyPaths = [["/puzzles", "Puzzles"], ["/lessons", "Lessons"], ["/opening", "Openings"], ["/examples", "Examples"]];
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
      {studyPaths.map(([path, label]) => <NavLink key={path} to={path} className={({ isActive }) => isActive ? "is-active" : ""}>{label}</NavLink>)}
    </nav>}
  </header>;
}
