import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { applyTheme, getInitialTheme } from "./theme.js";
import "./styles.css";

applyTheme(getInitialTheme()); // set light or dark before the page is drawn, so it does not flash

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);