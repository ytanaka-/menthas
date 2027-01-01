import "../css/footer.css";

const TWITTER_URL = "https://twitter.com/_ytanaka_";
const GITHUB_URL = "https://github.com/ytanaka-/menthas";

export const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer__inner">
        Menthas関連リンク: <a href="/privacy_policy">プライバシーポリシー</a>,{" "}
        <a href={TWITTER_URL}>開発者Twitter</a>, <a href={GITHUB_URL}>Github</a>
      </div>
    </footer>
  );
};
