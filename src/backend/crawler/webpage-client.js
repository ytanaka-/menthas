const Encoding = require("encoding-japanese");
const util = require("node:util");
const fetch = require("node-fetch");
const validator = require("validator");
const parseHtml = require("./html-meta");
// 最大受信量を2MBに制限
const maxDataSize = 1024 * 1024 * 2;

class WebPageClient {
  constructor() {
    this.utf8Decoder = new util.TextDecoder();
    this.sjisDecoder = new util.TextDecoder("sjis");
    this.eucjpDecoder = new util.TextDecoder("euc-jp");
  }

  async decode(res) {
    const arrayBuffer = await res.arrayBuffer();
    const view = new Uint8Array(arrayBuffer);
    const detectedEncoding = Encoding.detect(view);
    // enのサイトだとASCIIで判定されるので、utf-8でdecodeを試す
    if (detectedEncoding === "UTF8" || detectedEncoding === "ASCII") {
      return this.utf8Decoder.decode(view);
    } else if (detectedEncoding === "SJIS") {
      return this.sjisDecoder.decode(view);
    } else if (detectedEncoding === "EUCJP") {
      return this.eucjpDecoder.decode(view);
    } else {
      throw Error("Unsupported characters.");
    }
  }
  // urlからpageのmetaデータを取得
  async fetch(url) {
    const _url = new URL(url);
    const res = await fetch(_url, { size: maxDataSize });
    // statusCodeが200でない場合はエラーを飛ばす
    if (res.status !== 200) {
      throw new Error("URL StatusCode is not 200.");
    }
    const text = await this.decode(res);
    const html = parseHtml(text);
    // redirect後のurlを取得するためにres.urlを使う
    // 短縮URLやリダイレクトされていると同じエントリが重複して生成されてしまう
    let page = {
      url: res.url,
      title: html.title(),
    };
    // canonical属性がある場合はそのURLを優先して二重登録を防ぐ
    const canonial = html.attr("link", ["rel", "canonical"], "href");
    if (canonial) {
      page.url = canonial;
    }
    if (!validator.isURL(page.url, { protocols: ["http", "https"] })) {
      throw new Error("Failed to validate URL.");
    }

    // og:titleがある場合はそちらを優先
    const ogTitle = html.attr("meta", ["property", "og:title"], "content");
    if (typeof ogTitle !== "undefined" && ogTitle !== "") {
      page.title = ogTitle;
    }
    if (typeof page.title === "undefined" || page.title === "") {
      throw new Error("Page title is empty.");
    }

    page.thumbnail = html.attr("meta", ["property", "og:image"], "content");
    // urlが/hogeのようなlocalを前提にしたものの場合は削除
    if (/^\//.test(page.thumbnail)) {
      page.thumbnail = "";
    }

    page.host_name = html.attr("meta", ["property", "og:site_name"], "content");
    if (typeof page.host_name === "undefined" || page.host_name === "") {
      page.host_name = _url.host;
    }

    const description =
      html.attr("meta", ["property", "og:description"], "content") ||
      html.attr("meta", ["name", "description"], "content");
    page.description = description;

    // AMP対応していれば対象URLを取得
    page.amphtml = html.attr("link", ["rel", "amphtml"], "href");

    return page;
  }
}

module.exports = new WebPageClient();
