import { NewsCard } from "./NewsCard";
import "../css/curated-news.css";

export const CuratedNews = ({ lead, pair, side }) => {
  return (
    <div className="curated-news">
      {lead !== null && (
        <>
          <div className="curated-news__primary">
            <NewsCard page={lead} variant="lead" />
            <div className="curated-news__pair">
              {pair.map((page) => (
                <NewsCard key={page._id} page={page} variant="half" />
              ))}
            </div>
          </div>
          <div className="curated-news__secondary">
            {side.map((page) => (
              <NewsCard key={page._id} page={page} variant="side" />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
