const parse5 = require("parse5");

// 文書順にノードをたどる。深くネストしたHTMLでも落ちないように再帰は使わない
const walk = function* (root) {
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    yield node;
    // templateの中身はcontentに入っている
    const children = (node.content ?? node).childNodes ?? [];
    for (let i = children.length - 1; i >= 0; i--) {
      stack.push(children[i]);
    }
  }
};

const getAttr = (element, name) =>
  element.attrs.find((attr) => attr.name === name)?.value;

// HTMLから<title>や<meta>などの情報を読み取る
const parseHtml = (html) => {
  const elements = [];
  for (const node of walk(parse5.parse(html))) {
    if (node.tagName) {
      elements.push(node);
    }
  }
  return {
    // すべての<title>のテキストをつなげたもの
    title() {
      let text = "";
      for (const element of elements) {
        if (element.tagName !== "title") {
          continue;
        }
        for (const node of walk(element)) {
          if (node.nodeName === "#text") {
            text += node.value;
          }
        }
      }
      return text;
    },
    // 条件に合う最初の要素の属性値を返す。なければundefined
    attr(tagName, [name, value], target) {
      // relの値は大文字と小文字を区別しない
      const normalize = (v) => (name === "rel" ? v?.toLowerCase() : v);
      const element = elements.find(
        (e) => e.tagName === tagName && normalize(getAttr(e, name)) === value,
      );
      return element && getAttr(element, target);
    },
  };
};

module.exports = parseHtml;
