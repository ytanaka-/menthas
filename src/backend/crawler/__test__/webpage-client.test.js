const nock = require("nock");
const webpageClient = require("../webpage-client");
const BASE_URL = "http://test.menthas.com/";

describe("unit test", () => {
  const mock =
    '<!DOCTYPE html><html><head><meta charset="utf-8"><meta property="og:title" content="test"><meta property="og:image" content="http://test.menthas.com/thumbnail.png"><meta property="og:description" content="test"><title>notitle</title></head><body></body></html>';
  const noTitle =
    '<!DOCTYPE html><html><head><meta charset="utf-8"><meta property="og:title" content="notitle"><meta property="og:description" content="test"></head><body></body></html>';
  const canonicalMock =
    '<!DOCTYPE html><html><head><meta charset="utf-8"><meta property="og:title" content="canonical"><title>canonical</title><link rel="canonical" href="http://canonical.url"></head><body></body></html>';

  beforeAll(() => {
    nock(`${BASE_URL}`).get("/").reply(200, mock);
    nock(`${BASE_URL}`).get("/notitle").reply(200, noTitle);
    nock(`${BASE_URL}`).get("/canonical").reply(200, canonicalMock);
  });

  it("titleとog:imageをmetaタグから抽出できる", async () => {
    const result = await webpageClient.fetch(BASE_URL);
    expect(result.url).toBe(BASE_URL);
    expect(result.title).toBe("test");
    expect(result.description).toBe("test");
    expect(result.thumbnail).toBe("http://test.menthas.com/thumbnail.png");
  });

  it("og:titleとog:imageをmetaタグから抽出できる", async () => {
    const result = await webpageClient.fetch(BASE_URL + "notitle");
    expect(result.title).toBe("notitle");
  });

  it("canonicalがある場合にurlを置き換える", async () => {
    const result = await webpageClient.fetch(BASE_URL + "canonical");
    expect(result.title).toBe("canonical");
    expect(result.url).toBe("http://canonical.url");
  });

  it("属性値やタイトルの文字参照と絵文字を復元できる", async () => {
    nock(BASE_URL)
      .get("/entities")
      .reply(
        200,
        '<html><head><title>A &amp; B &#x1F600; 😀</title><meta name="description" content="&lt;tag&gt; &copy;"></head></html>',
      );
    const result = await webpageClient.fetch(BASE_URL + "entities");
    expect(result.title).toBe("A & B 😀 😀");
    expect(result.description).toBe("<tag> ©");
  });

  it("壊れたHTMLからもmetaタグを抽出できる", async () => {
    nock(BASE_URL)
      .get("/broken")
      .reply(
        200,
        '<title>broken</title><div><p><meta property="og:site_name" content="site"><link rel="amphtml" href="http://amp.url"></span>',
      );
    const result = await webpageClient.fetch(BASE_URL + "broken");
    expect(result.title).toBe("broken");
    expect(result.host_name).toBe("site");
    expect(result.amphtml).toBe("http://amp.url");
  });

  it("深くネストしたHTMLでも解析できる", async () => {
    nock(BASE_URL)
      .get("/deep")
      .reply(200, "<title>deep</title>" + "<div>".repeat(20000));
    const result = await webpageClient.fetch(BASE_URL + "deep");
    expect(result.title).toBe("deep");
  });

  it("2MBを超えるレスポンスはエラーにする", async () => {
    nock(BASE_URL)
      .get("/large")
      .reply(200, "<title>large</title>" + "a".repeat(1024 * 1024 * 2));
    await expect(webpageClient.fetch(BASE_URL + "large")).rejects.toThrow(
      "over limit",
    );
  });
});
