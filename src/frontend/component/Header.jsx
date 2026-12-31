import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { MenthasContext } from "./App";
import logo from "../image/menthas-logo.svg";

export const Header = () => {
  const headerRef = useRef();
  const isCompact = useIsCompact(headerRef);
  const isAnimated = useIsUserActive();
  const className = [
    "header",
    isCompact && "is-compact",
    isAnimated && "is-animated",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <header className={className} ref={headerRef}>
      <div className="header-container">
        <a className="logo" href="/">
          <img className="logo-img" src={logo} alt="Menthas" />
        </a>
        <HeaderNav />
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
      // 値はapp.cssの高さの指定で決まる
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

const HeaderNav = () => {
  const { state } = useContext(MenthasContext);
  const { channels, currentChannel } = state;
  const { navRef, measureRef, visibleCount } = useVisibleCount(channels);
  const others = channels.slice(visibleCount);
  return (
    <nav className="header-nav" ref={navRef}>
      <ul className="header-nav-list">
        {channels.slice(0, visibleCount).map((channel) => (
          <li key={channel.name}>
            <ChannelLink
              channel={channel}
              isActive={channel.name === currentChannel}
            />
          </li>
        ))}
        {others.length > 0 && (
          <li>
            <OtherChannels channels={others} currentChannel={currentChannel} />
          </li>
        )}
      </ul>
      {/* 幅を測るための非表示のリスト。全チャンネルと「その他」を並べる */}
      <div className="header-nav-measure" aria-hidden="true">
        <ul className="header-nav-list" ref={measureRef}>
          {channels.map((channel) => (
            <li key={channel.name}>
              <span className="nav-item">{getChannelLabel(channel)}</span>
            </li>
          ))}
          <li>
            <span className="nav-item">
              その他
              <span className="dropdown-caret" />
            </span>
          </li>
        </ul>
      </div>
    </nav>
  );
};

// ヘッダーの幅に収まるチャンネル数を返す。残りは「その他」に入れる
const useVisibleCount = (channels) => {
  const navRef = useRef();
  const measureRef = useRef();
  const [visibleCount, setVisibleCount] = useState(0);
  useLayoutEffect(() => {
    const update = () => {
      const list = measureRef.current;
      const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
      const widths = Array.from(
        list.children,
        (el) => el.getBoundingClientRect().width,
      );
      const otherWidth = widths.pop();
      const available = navRef.current.clientWidth;
      const total = widths.reduce((sum, w) => sum + w + gap, -gap);
      if (total <= available) {
        setVisibleCount(widths.length);
        return;
      }
      let used = otherWidth;
      let count = 0;
      while (count < widths.length && used + widths[count] + gap <= available) {
        used += widths[count] + gap;
        count++;
      }
      setVisibleCount(count);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(navRef.current);
    observer.observe(measureRef.current);
    return () => observer.disconnect();
  }, [channels]);
  return { navRef, measureRef, visibleCount };
};

const getChannelPath = (name) => (name === "all" ? "/" : `/${name}`);

const getChannelLabel = (channel) =>
  channel.name === "all" ? "What's News" : channel.title;

const ChannelLink = ({ channel, isActive, onClick }) => {
  return (
    <Link
      to={getChannelPath(channel.name)}
      className={isActive ? "nav-item is-active" : "nav-item"}
      aria-current={isActive ? "page" : undefined}
      onClick={onClick}
    >
      {getChannelLabel(channel)}
    </Link>
  );
};

const OtherChannels = ({ channels, currentChannel }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef();
  const isActive = channels.some((channel) => channel.name === currentChannel);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onPointerDown = (ev) => {
      if (!ref.current.contains(ev.target)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        setIsOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="dropdown" ref={ref}>
      <button
        type="button"
        className={isActive ? "nav-item is-active" : "nav-item"}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        その他
        <span className="dropdown-caret" aria-hidden="true" />
      </button>
      {isOpen && (
        <ul className="dropdown-menu">
          {channels.map((channel) => (
            <li key={channel.name}>
              <ChannelLink
                channel={channel}
                isActive={channel.name === currentChannel}
                onClick={() => setIsOpen(false)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
