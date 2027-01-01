const express = require("express");
const Channel = require("../model/channel");
const PageService = require("../model/page-service");
const router = express.Router();
const config = require("config");
const PAGE_SIZE = config.page_size;
const CURATED_SIZE = config.curated_size;
const CURATED_THRESHOLD = config.curated_threshold;
const TOP_CURATED_THRESHOLD = config.top_threshold;
const CACHE_CONTROL = "public, max-age=300";

// クライアントに返すフィールドだけに絞る
const toResponsePage = (page) => {
  let description = page.description;
  if (description && description.length > 300) {
    description = description.substring(0, 300);
  }
  return {
    _id: page._id,
    title: page.title,
    url: page.url,
    description: description,
    thumbnail: page.thumbnail,
    host_name: page.host_name,
    amphtml: page.amphtml,
    curated_at: page.curated_at,
    scores: page.scores.map((score) => {
      return {
        category: score.category,
        score: score.score,
      };
    }),
  };
};

router.get("/channels", (req, res) => {
  Channel.findAll()
    .then((channels) => {
      res.set("Cache-Control", CACHE_CONTROL);
      return res.json({
        channels: channels,
      });
    })
    .catch((err) => {
      console.error(err);
      return res.sendStatus(500);
    });
});

router.get("/channels/:name", (req, res) => {
  const name = req.params.name;
  if (!name) {
    return res.sendStatus(400);
  }
  Channel.findByName(name)
    .then((channel) => {
      if (channel == null) {
        throw "Not found";
      }
      if (channel.name == "all") {
        return PageService.curatedAndLatestNews(
          TOP_CURATED_THRESHOLD,
          CURATED_SIZE,
          PAGE_SIZE,
        );
      }
      return PageService.curatedAndLatestNewsByCategory(
        channel.categories,
        CURATED_THRESHOLD,
        CURATED_SIZE,
        PAGE_SIZE,
      );
    })
    .then(({ curated, latest }) => {
      res.set("Cache-Control", CACHE_CONTROL);
      return res.json({
        curated: curated.map(toResponsePage),
        latest: latest.map(toResponsePage),
      });
    })
    .catch((err) => {
      if (err == "Not found") {
        return res.sendStatus(404);
      }
      console.error(err);
      return res.sendStatus(500);
    });
});

module.exports = router;
