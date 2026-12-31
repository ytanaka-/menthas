import { Chips } from "./Chips";
import { SourceIcon } from "./SourceIcon";
import { formatElapsed } from "../lib/news";
import "../css/latest-news.css";

const onImageError = (ev) => {
  ev.target.src = "/images/no-image-big.png";
};

export const LatestNews = ({ pages }) => {
  return (
    <section className="latest-news">
      <h2 className="latest-news__heading">新着ニュース</h2>
      <ul className="latest-news__list">
        {pages.map((page) => (
          <LatestItem key={page._id} page={page} />
        ))}
      </ul>
    </section>
  );
};

const LatestItem = ({ page }) => {
  return (
    <li>
      <a
        className="latest-news__row"
        href={page.url}
        target="_blank"
        rel="noopener"
      >
        <time className="latest-news__time" dateTime={page.curated_at}>
          {formatElapsed(page.curated_at)}
        </time>
        <img
          className="latest-news__thumbnail"
          src={page.thumbnail}
          onError={onImageError}
          alt=""
        />
        <span className="latest-news__title">{page.title}</span>
        <span className="latest-news__description">{page.description}</span>
        <span className="latest-news__meta">
          <span className="latest-news__source">
            <SourceIcon />
            {page.host_name}
          </span>
          <Chips page={page} />
        </span>
      </a>
    </li>
  );
};
