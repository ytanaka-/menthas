import dayjs from "dayjs";

export function formatElapsed(date) {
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
export function arrangeNews({ curated, latest }) {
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
  return {
    curated: {
      lead: curated[0] ?? null,
      pair: curated.slice(1, 3),
      side: curated.slice(3),
    },
    latest,
  };
}
