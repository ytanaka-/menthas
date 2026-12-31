import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChannelNav } from "./ChannelNav";
import logo from "../image/menthas-logo.svg";
import "../css/header.css";

export const Header = () => {
  const headerRef = useRef();
  const isCompact = useIsCompact(headerRef);
  const isAnimated = useIsUserActive();
  const className = [
    "header",
    isCompact && "header--compact",
    isAnimated && "header--animated",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <header className={className} ref={headerRef}>
      <div className="header__inner">
        <a className="header__logo" href="/">
          <img className="header__logo-image" src={logo} alt="Menthas" />
        </a>
        <ChannelNav />
      </div>
    </header>
  );
};

// ヘッダーが上に張り付いたらtrueを返す
const useIsCompact = (headerRef) => {
  const [isCompact, setIsCompact] = useState(false);
  // 再読み込みでスクロール途中から表示するときに備えて、最初の描画の前に判定する
  useLayoutEffect(() => {
    const update = () => {
      // stickyのtop（負の値）の分だけスクロールすると張り付く。
      // 値はheader.cssの高さの指定で決まる
      const { top } = getComputedStyle(headerRef.current);
      setIsCompact(window.scrollY >= -parseFloat(top));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return isCompact;
};

// ユーザーが操作を始めたらtrueを返す。それまではヘッダーの切り替えに動きを付けない
// （再読み込みでスクロール位置が戻るときに、ロゴが消えていく様子を見せないため）
const useIsUserActive = () => {
  const [isActive, setIsActive] = useState(false);
  useEffect(() => {
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    const stop = () =>
      events.forEach((name) => window.removeEventListener(name, activate));
    const activate = () => {
      setIsActive(true);
      stop();
    };
    events.forEach((name) =>
      window.addEventListener(name, activate, { passive: true }),
    );
    return stop;
  }, []);
  return isActive;
};
