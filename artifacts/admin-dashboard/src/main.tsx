import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

document.documentElement.lang = "ar";
document.documentElement.dir = "rtl";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("لم يتم العثور على عنصر root");
}

createRoot(rootElement).render(<App />);
