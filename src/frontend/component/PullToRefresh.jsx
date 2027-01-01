import { useEffect, useState } from "react";
import "../css/pull-to-refresh.css";

// 指の移動量に対して、ページが下がる量の割合
const RESISTANCE = 0.5;
// ページが下がる一番下の位置。ここまで引いて離すと再読み込みする
const MAX_DISTANCE = 70;
// 縦と横のどちらの操作かを決めるまでの移動量
const SLOP = 10;
// 離した領域が閉じきってから再読み込みする。pull-to-refresh.cssの戻る時間に合わせる
const CLOSE_DURATION = 300;
// 標準の跳ね返りと二重に下がらないように、引っ張る間は止める
const ROOT_CLASS = "has-pull-to-refresh";

// ホーム画面に追加して開いたiPhoneには標準のpull to refreshがないので、代わりに用意する。
// Safariのタブでは標準の機能があるので何もしない
export const PullToRefresh = () => {
  const [distance, setDistance] = useState(0);
  const [isReloading, setIsReloading] = useState(false);

  useEffect(() => {
    if (window.navigator.standalone !== true) {
      return;
    }
    let start = null;
    let pulled = 0;
    let reloadTimer = null;
    const reset = () => {
      start = null;
      pulled = 0;
      setDistance(0);
    };
    const onTouchStart = (ev) => {
      // 「その他」のメニューの中は、メニュー自体のスクロールを優先する
      if (
        reloadTimer !== null ||
        ev.touches.length !== 1 ||
        window.scrollY > 0 ||
        ev.target.closest(".channel-nav__menu")
      ) {
        reset();
        return;
      }
      const { clientX, clientY } = ev.touches[0];
      start = { x: clientX, y: clientY, isPulling: false };
    };
    const onTouchMove = (ev) => {
      if (start === null) {
        return;
      }
      const dx = ev.touches[0].clientX - start.x;
      const dy = ev.touches[0].clientY - start.y;
      if (!start.isPulling) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP) {
          return;
        }
        // 横のスワイプ（チャンネルの切り替え）と上方向のスクロールは対象外
        if (dy <= Math.abs(dx)) {
          reset();
          return;
        }
        start.isPulling = true;
      }
      pulled = Math.min(Math.max(dy * RESISTANCE, 0), MAX_DISTANCE);
      setDistance(pulled);
    };
    const onTouchEnd = () => {
      // オフラインで再読み込みするとエラー画面になるので、そのまま残す
      if (pulled >= MAX_DISTANCE && window.navigator.onLine) {
        setIsReloading(true);
        // 開いたまま再読み込みすると、画面が切り替わる瞬間に領域が消えて見える
        reloadTimer = setTimeout(
          () => window.location.reload(),
          CLOSE_DURATION,
        );
      }
      reset();
    };

    document.documentElement.classList.add(ROOT_CLASS);
    const listeners = {
      touchstart: onTouchStart,
      touchmove: onTouchMove,
      touchend: onTouchEnd,
      touchcancel: reset,
    };
    Object.entries(listeners).forEach(([name, listener]) =>
      window.addEventListener(name, listener, { passive: true }),
    );
    return () => {
      clearTimeout(reloadTimer);
      document.documentElement.classList.remove(ROOT_CLASS);
      Object.entries(listeners).forEach(([name, listener]) =>
        window.removeEventListener(name, listener),
      );
    };
  }, []);

  const className = [
    "pull-to-refresh",
    // 指に追従している間は動きを付けず、離して戻るときだけ付ける
    distance > 0 && "pull-to-refresh--pulling",
    distance >= MAX_DISTANCE && "pull-to-refresh--ready",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div
      className={className}
      style={{ height: distance }}
      role="status"
      aria-label={isReloading ? "再読み込み中" : undefined}
    >
      <span
        className="pull-to-refresh__button"
        style={{ opacity: distance / MAX_DISTANCE }}
      >
        <ReloadIcon />
      </span>
    </div>
  );
};

// Material Icons "refresh" by Google, Apache License 2.0
const ReloadIcon = () => (
  <svg
    className="pull-to-refresh__icon"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
  </svg>
);
