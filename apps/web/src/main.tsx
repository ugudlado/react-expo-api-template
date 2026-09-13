import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createApiClient } from "@starter/api-client";
import { App } from "./App.js";
import "./styles.css";

const baseUrl = import.meta.env.VITE_API_BASE_URL;

if (!baseUrl) throw new Error("VITE_API_BASE_URL is required");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App client={createApiClient({ baseUrl })} />
  </StrictMode>
);
