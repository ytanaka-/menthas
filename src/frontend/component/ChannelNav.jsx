import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { MenthasContext } from "./App";
import "../css/channel-nav.css";

export const ChannelNav = () => {
  const { state } = useContext(MenthasContext);
  const { channels, currentChannel } = state;
  const { navRef, measureRef, visibleCount } = useVisibleCount(channels);
  const others = channels.slice(visibleCount);
  return (
    <nav className="channel-nav" ref={navRef}>
      <ul className="channel-nav__list">
        {channels.slice(0, visibleCount).map((channel) => (
          <li className="channel-nav__entry" key={channel.name}>
            <ChannelLink
              channel={channel}
              isActive={channel.name === currentChannel}
            />
          </li>
        ))}
        {others.length > 0 && (
          <li className="channel-nav__entry">
            <OtherChannels channels={others} currentChannel={currentChannel} />
          </li>
        )}
      </ul>
      {/* 幅を測るための非表示のリスト。全チャンネルと「その他」を並べる */}
      <div className="channel-nav__measure" aria-hidden="true">
        <ul className="channel-nav__list" ref={measureRef}>
          {channels.map((channel) => (
            <li key={channel.name}>
              <span className="channel-nav__item">
                {getChannelLabel(channel)}
              </span>
            </li>
          ))}
          <li>
            <span className="channel-nav__item">
              その他
              <span className="channel-nav__caret" />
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

// ナビゲーションの項目のクラス名。inMenuは「その他」の中の項目
const getItemClassName = (isActive, inMenu = false) =>
  [
    "channel-nav__item",
    inMenu && "channel-nav__item--menu",
    isActive && "channel-nav__item--active",
  ]
    .filter(Boolean)
    .join(" ");

const ChannelLink = ({ channel, isActive, inMenu, onClick }) => {
  return (
    <Link
      to={getChannelPath(channel.name)}
      className={getItemClassName(isActive, inMenu)}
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
    <div className="channel-nav__dropdown" ref={ref}>
      <button
        type="button"
        className={getItemClassName(isActive)}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        その他
        <span className="channel-nav__caret" aria-hidden="true" />
      </button>
      {isOpen && (
        <ul className="channel-nav__menu">
          {channels.map((channel) => (
            <li key={channel.name}>
              <ChannelLink
                channel={channel}
                isActive={channel.name === currentChannel}
                inMenu
                onClick={() => setIsOpen(false)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
