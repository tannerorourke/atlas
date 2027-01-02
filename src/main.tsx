/**
 * The page's entry: the sample trip at '?demo', and a line leading to it elsewhere.
 *
 * Run: npm run dev
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Landing } from "./app/Landing.tsx";
import { Sample } from "./app/Sample.tsx";
import "./theme/global.css.ts";

const isDemo = new URLSearchParams(location.search).has("demo");

// -- 'index.html' holds the element
createRoot(document.getElementById("root")!).render(<StrictMode>{isDemo ? <Sample /> : <Landing />}</StrictMode>);
