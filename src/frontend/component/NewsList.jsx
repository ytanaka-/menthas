import { useEffect, useState, useContext } from "react";
import dayjs from "dayjs";
import { MenthasContext } from "./App";
import { getChannelNews } from "../lib/api-client";
import "../css/news-list.css";

export const NewsList = ({ category, isActive }) => {
  const { state, dispatch } = useContext(MenthasContext);
  const { news } = state;
  const [loading, setLoading] = useState(true);
  const [contents, setContents] = useState({
    top: {
      main: null,
      sub: [],
      sections: [],
    },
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

  const imageLoadError = (el) => {
    el.target.src = "/images/no-image.png";
  };

  const listImageLoadError = (el) => {
    el.target.src = "/images/no-image-big.png";
  };

  if (loading) {
    return (
      <div className="news-list">
        <div className="loading">
          <span className="loading-spinner" />
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="news-list">
        <div className="news-container">
          <div className="top-container-wrap">
            {contents.top.main !== null && (
              <>
                <div className="top-left-container">
                  <div className="top-main-container">
                    <div className="top-box">
                      <NewsLink page={contents.top.main}>
                        <Thumbnail
                          page={contents.top.main}
                          onLoadError={imageLoadError}
                        />
                        <MetaInfo
                          page={contents.top.main}
                          isDescription={false}
                        />
                      </NewsLink>
                    </div>
                  </div>
                  <div className="top-sub-container-wrap">
                    {contents.top.sub.map((page) => {
                      return (
                        <div className="top-sub-container" key={page._id}>
                          <NewsLink page={page}>
                            <Thumbnail
                              page={page}
                              onLoadError={imageLoadError}
                            />
                            <MetaInfo page={page} isDescription={false} />
                          </NewsLink>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="top-section-container-wrap">
                  {contents.top.sections.map((page) => {
                    return (
                      <div className="top-section-container" key={page._id}>
                        <NewsLink page={page}>
                          {/* スマホだけで表示する。PCでは読み込まないようlazyにする */}
                          <Thumbnail
                            page={page}
                            onLoadError={imageLoadError}
                            lazy
                          />
                          <MetaInfo page={page} />
                        </NewsLink>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
          {contents.latest.length > 0 && (
            <section className="latest-section">
              <h2 className="section-title">新着ニュース</h2>
              <ul className="latest-list">
                {contents.latest.map((page) => {
                  return (
                    <LatestItem
                      key={page._id}
                      page={page}
                      onLoadError={listImageLoadError}
                    />
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
};

const NewsLink = ({ page, children }) => {
  return (
    <div className="news-link-box">
      <a
        className="news-link-wrap"
        href={page.url}
        target="_blank"
        rel="noopener"
      >
        {children}
      </a>
    </div>
  );
};

const LatestItem = ({ page, onLoadError }) => {
  return (
    <li>
      <a className="latest-row" href={page.url} target="_blank" rel="noopener">
        <time className="latest-time" dateTime={page.curated_at}>
          {formatElapsed(page.curated_at)}
        </time>
        <img
          className="latest-thumb"
          src={page.thumbnail}
          onError={onLoadError}
          alt=""
        />
        <span className="latest-title">{page.title}</span>
        <span className="latest-desc">{page.description}</span>
        <span className="latest-source">
          <SourceIcon />
          {page.host_name}
        </span>
      </a>
    </li>
  );
};

const Thumbnail = ({ page, onLoadError, lazy = false }) => {
  return (
    <div className="thumbnail-box">
      <img
        loading={lazy ? "lazy" : undefined}
        src={page.thumbnail}
        onError={onLoadError}
      />
    </div>
  );
};

// 配信元を示す地球のアイコン
const SourceIcon = () => {
  return <img className="meta-icon" src="/images/site-icon.svg" alt="" />;
};

const MetaInfo = ({ page, isDescription = true }) => {
  return (
    <div className="text-box">
      <div className="title">{page.title}</div>
      <div className="meta-info">
        <span className="meta-source">
          <SourceIcon />
          {page.host_name}
        </span>
        {page.categoriesStr && (
          <span className="meta-chip">{page.categoriesStr}</span>
        )}
        {page.isInfluential && (
          <span className="meta-chip is-influential">Highly Influential</span>
        )}
        {/* 新着(3時間以内)は、ラベルを足さずに時間の色で示す */}
        <time
          className={page.isNew ? "meta-time is-new" : "meta-time"}
          dateTime={page.curated_at}
        >
          {formatElapsed(page.curated_at)}
        </time>
      </div>
      {isDescription && (
        <div className="description">
          <div className="description-text">{page.description}</div>
        </div>
      )}
    </div>
  );
};

function formatElapsed(date) {
  const minutes = Math.max(dayjs().diff(date, "minute"), 0);
  if (minutes < 60) {
    return `${minutes}分前`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}時間前`;
  }
  return `${Math.floor(hours / 24)}日前`;
}

// APIの { curated, latest } を画面の枠に合わせて整える
function arrangeNews({ curated, latest }) {
  const now = dayjs();
  [...curated, ...latest].forEach((page) => {
    const curatedTime = dayjs(page.curated_at);
    const diff = now.diff(curatedTime, "hours");
    if (diff < 3) {
      page.isNew = true;
    }
    const scores = page.scores;
    scores.forEach((score) => {
      if (score.score > 6) {
        page.isInfluential = true;
      }
      if (score.score >= 3) {
        if (!page.categoriesStr) {
          page.categoriesStr = score.category.title;
        } else if (!page.categoriesStr.includes(page.categoriesStr)) {
          page.categoriesStr = page.categoriesStr + ", " + score.category.title;
        }
      }
    });
  });
  // サムネイルが設定されていない場合はここで代替
  curated.forEach((page) => {
    page.thumbnail ||= "/images/no-image.png";
  });
  latest.forEach((page) => {
    page.thumbnail ||= "/images/no-image-big.png";
  });
  // キュレートニュースはグリッドの枠ごとに振り分ける
  const top = {
    main: curated[0] ?? null,
    sub: curated.slice(1, 3),
    sections: curated.slice(3),
  };
  return { top, latest };
}
