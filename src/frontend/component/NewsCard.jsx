import { SourceIcon } from "./SourceIcon";
import { formatElapsed } from "../lib/news";
import "../css/news-card.css";

const onImageError = (ev) => {
  ev.target.src = "/images/no-image.png";
};

// キュレートニュースの1件。variantは "lead" | "half" | "side"
export const NewsCard = ({ page, variant }) => {
  const isSide = variant === "side";
  return (
    <article className={`news-card news-card--${variant}`}>
      <a
        className="news-card__link"
        href={page.url}
        target="_blank"
        rel="noopener"
      >
        {/* sideの画像はスマホだけで表示する。PCでは読み込まないようlazyにする */}
        <img
          className="news-card__thumbnail"
          loading={isSide ? "lazy" : undefined}
          src={page.thumbnail}
          onError={onImageError}
          alt=""
        />
        <div className="news-card__body">
          <div className="news-card__title">{page.title}</div>
          <Meta page={page} />
          {isSide && (
            <div className="news-card__description">{page.description}</div>
          )}
        </div>
      </a>
    </article>
  );
};

const Meta = ({ page }) => {
  return (
    <div className="news-card__meta">
      <span className="news-card__source">
        <SourceIcon />
        {page.host_name}
      </span>
      {page.categoriesStr && (
        <span className="news-card__chip">{page.categoriesStr}</span>
      )}
      {page.isInfluential && (
        <span className="news-card__chip news-card__chip--influential">
          Highly Influential
        </span>
      )}
      {/* 新着(3時間以内)は、ラベルを足さずに時間の色で示す */}
      <time
        className={
          page.isNew
            ? "news-card__time news-card__time--new"
            : "news-card__time"
        }
        dateTime={page.curated_at}
      >
        {formatElapsed(page.curated_at)}
      </time>
    </div>
  );
};
