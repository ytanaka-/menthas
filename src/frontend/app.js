import { createRoot } from "react-dom/client";
// 土台のCSSは、各コンポーネントのCSSより先に読み込む
import "./css/base.css";
import { App } from "./component/App";

const container = document.getElementById("app");
const root = createRoot(container);
root.render(<App />);
