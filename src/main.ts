import "./style.css";
import { Game } from "./game";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("#app");
new Game(root).mount();
