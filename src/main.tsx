import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

import WebXRPolyfill from 'webxr-polyfill';

if (!navigator.xr) {
  new WebXRPolyfill();
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
