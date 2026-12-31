const Page = require("./page");
const dayjs = require("dayjs");
const config = require("config");
const TOP_SELECTION_SIZE = config.top_selection_size;
const SELECTION_SIZE = config.selection_size;
const MMR_REL_WEIGHT = config.mmr_rel_weight;
// 大きいほど古い記事の関連度が下がる
const AGE_DECAY_EXPONENT = config.age_decay_exponent;

class PageService {
  curatedNewsSelect(threshold, size) {
    return new Promise((resolve, reject) => {
      Page.findCuratedNews(threshold, TOP_SELECTION_SIZE)
        .then((pages) => {
          const selectionPages = this._diversifiedSelect(pages, size, ["all"]);
          resolve(selectionPages);
        })
        .catch((err) => {
          reject(err);
        });
    });
  }

  // Note: categoriesとなっているが、channelとcategoryは1対1の関係でほぼ今では同値
  // おそらく当初は複数のcategoryを指定できるようにするつもりだったのかも？
  curatedNewsSelectByCategory(channelName, categories, threshold, size) {
    return new Promise((resolve, reject) => {
      Page.findCuratedNewsByCategory(categories, threshold, SELECTION_SIZE)
        .then((pages) => {
          const selectionPages = this._diversifiedSelect(
            pages,
            size,
            categories,
          );
          resolve(selectionPages);
        })
        .catch((err) => {
          reject(err);
        });
    });
  }

  // API用: MMRで選んだキュレートニュースと、それ以外の新着ニュースを返す
  async curatedAndLatestNews(threshold, curatedSize, latestSize) {
    const pages = await Page.findCuratedNews(threshold, TOP_SELECTION_SIZE);
    return this._splitCuratedAndLatest(pages, curatedSize, latestSize, ["all"]);
  }

  async curatedAndLatestNewsByCategory(
    categories,
    threshold,
    curatedSize,
    latestSize,
  ) {
    const pages = await Page.findCuratedNewsByCategory(
      categories,
      threshold,
      SELECTION_SIZE,
    );
    return this._splitCuratedAndLatest(
      pages,
      curatedSize,
      latestSize,
      categories,
    );
  }

  // pagesは新着順で受け取る
  _splitCuratedAndLatest(pages, curatedSize, latestSize, categories) {
    // _diversifiedSelectは選んだ記事をpagesから取り除くので、残りは新着順のまま重複しない
    const curated = this._diversifiedSelect(pages, curatedSize, categories, {
      // 1件目は画像を大きく表示するので、サムネがある記事に限る
      thumbnailFirst: true,
    });
    return { curated, latest: pages.slice(0, latestSize) };
  }

  // 指定された件数までMMRを使ってindexを登録していく
  _diversifiedSelect(pages, size, categories, { thumbnailFirst = false } = {}) {
    if (pages.length < size) {
      size = pages.length;
    }
    const selectedPages = [];
    const selectedPageUnions = [];
    const now = dayjs();
    // categoriesはmongooseのidの配列なので文字列にする
    const _categories = [];
    categories.forEach((category) => {
      _categories.push(category.toString());
    });
    // 関連度と、類似度の比較に使う要素を先に計算しておく
    const stats = new Map(
      pages.map((page) => [page, this._pageStats(page, _categories, now)]),
    );
    // 関連度は候補内の最大値を1にする。古い記事ばかりのチャンネルでも
    // 類似度との重みの比が変わらないようにするため
    const maxRel = Math.max(...[...stats.values()].map(({ rel }) => rel));
    for (let i = 0; i < size; i++) {
      const max = {};
      // サムネがある記事が1件もない場合は限定しない
      const needsThumbnail =
        thumbnailFirst && i == 0 && pages.some((page) => page.thumbnail);
      pages.forEach((page, index) => {
        if (needsThumbnail && !page.thumbnail) {
          return;
        }
        const { rel, union } = stats.get(page);
        // 類似度を算出
        const sim = this._maxSim(union, selectedPageUnions);
        const mmrScore =
          MMR_REL_WEIGHT * (rel / maxRel) - (1 - MMR_REL_WEIGHT) * sim;
        if (max.index == undefined || mmrScore > max.score) {
          max.index = index;
          max.score = mmrScore;
          max.union = union;
        }
      });
      selectedPages.push(pages[max.index]);
      selectedPageUnions.push(max.union);
      pages.splice(max.index, 1);
    }
    return selectedPages;
  }

  _pageStats(page, categories, now) {
    const category = {};
    page.scores.forEach((score) => {
      if (
        categories == "all" ||
        (categories && categories.includes(score.category._id.toString()))
      ) {
        if (!category.score || score.score > category.score) {
          category.score = score.score;
          category.name = score.category.name;
          category.curator = score.curated_by;
        }
      }
    });
    // 類似度計測用に使う要素
    let union = [page.host_name, category.name].concat(category.curator);
    if (page.features) {
      union = union.concat(page.features);
    }
    // 時間経過からrelを算出
    const hours = Math.max(now.diff(dayjs(page.curated_at), "hours"), 0);
    const rel = category.score / (hours + 2) ** AGE_DECAY_EXPONENT;
    return { rel, union };
  }

  _maxSim(union, selectedUnions) {
    let max = 0;
    selectedUnions.forEach((_union) => {
      let intersection = 0;
      union.forEach((u1) => {
        _union.forEach((u2) => {
          if (u1 == u2) {
            intersection++;
          }
        });
      });
      const sim = intersection / (union.length + _union.length - intersection);
      if (sim > max) {
        max = sim;
      }
    });
    return max;
  }
}

module.exports = new PageService();
