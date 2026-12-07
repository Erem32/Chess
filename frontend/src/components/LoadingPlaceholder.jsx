// Keep the loading surface visible and in the same frame as the eventual content.
export default function LoadingPlaceholder({ label, variant = "rows", count = 3 }) {
  if (variant === "board") {
    return <div className="loading-board" role="status" aria-label={label} />;
  }
  if (variant === "catalog") {
    return <div className="featured-catalog-layout loading-catalog" role="status" aria-label={label}>
      <aside className="catalog-featured" aria-hidden="true"><span className="loading-block loading-line-short" /><span className="loading-block loading-line-long" /><div className="loading-board" /><span className="loading-block loading-catalog-action" /></aside>
      <div className="featured-catalog-list" aria-hidden="true"><span className="loading-block loading-line-short" /><div className="loading-catalog-rows">
        {Array.from({ length: count }, (_, index) => <div key={index} className="study-card loading-card"><span className="loading-block loading-line-long" /></div>)}
      </div></div>
    </div>;
  }
  return <div className={variant === "cards" ? "study-cards" : "loading-rows"} role="status" aria-label={label}>
    {Array.from({ length: count }, (_, index) => <div key={index} className={variant === "cards" ? "study-card loading-card" : "loading-row"} aria-hidden="true">
      {variant === "cards" && <span className="loading-block loading-card-icon" />}
      <span className="loading-lines"><span className="loading-block loading-line-short" /><span className="loading-block loading-line-long" /></span>
    </div>)}
  </div>;
}
