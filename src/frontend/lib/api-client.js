export function getChannelNews(name) {
  const headers = new Headers({
    "Content-type": "application/json",
  });
  return fetch(`/api/channels/${name}`, {
    method: "GET",
    // 再読み込みで古いニュースが出ないよう、毎回サーバーに確認する
    cache: "no-cache",
    headers: headers,
  });
}

export function getChannelList() {
  const headers = new Headers({
    "Content-type": "application/json",
  });
  return fetch(`/api/channels`, {
    method: "GET",
    headers: headers,
  });
}
