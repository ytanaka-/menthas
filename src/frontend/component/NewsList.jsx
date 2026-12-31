import { useEffect, useState, useContext } from "react";
import { MenthasContext } from "./App";
import { CuratedNews } from "./CuratedNews";
import { LatestNews } from "./LatestNews";
import { getChannelNews } from "../lib/api-client";
import { arrangeNews } from "../lib/news";
import "../css/news-list.css";

export const NewsList = ({ category, isActive }) => {
  const { state, dispatch } = useContext(MenthasContext);
  const { news } = state;
  const [loading, setLoading] = useState(true);
  const [contents, setContents] = useState({
    curated: { lead: null, pair: [], side: [] },
    latest: [],
  });

  useEffect(() => {
    if (news.has(category)) {
      setContents(arrangeNews(news.get(category)));
      setLoading(false);
    } else if (isActive) {
      (async () => {
        const result = await getChannelNews(category);
        const status = result.status;
        if (status === 200) {
          const data = await result.json();
          setContents(arrangeNews(data));
          dispatch({
            type: "setNews",
            payload: {
              channel: category,
              news: data,
            },
          });
        }
        setLoading(false);
      })();
    }
  }, [category, isActive]);

  if (loading) {
    return (
      <div className="news-list">
        <div className="news-list__loading">
          <span className="news-list__spinner" />
        </div>
      </div>
    );
  }
  return (
    <div className="news-list">
      <div className="news-list__inner">
        <CuratedNews {...contents.curated} />
        {contents.latest.length > 0 && <LatestNews pages={contents.latest} />}
      </div>
    </div>
  );
};
