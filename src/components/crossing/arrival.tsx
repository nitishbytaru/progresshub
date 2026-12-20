import "./crossing.css";
import { Scene, type App } from "./scene";

/**
 * First thing in an app's <body>. When the other app sent the visitor here (the link ends in #crossing,
 * which survives the sign-in redirects), the page is covered before its first paint and then clears.
 * Inline because waiting for React would show the page first. Put suppressHydrationWarning on <html>.
 */
export function Arrival({ app }: { app: App }) {
  const script = `(function(){if(location.hash!=="#crossing")return;history.replaceState(history.state,"",location.pathname+location.search);var d=document.documentElement;d.dataset.arriving="";document.addEventListener("animationend",function(e){if(e.animationName==="cross-done")delete d.dataset.arriving})})()`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: script }} />
      <Scene to={app} className="cross-arrival" />
    </>
  );
}
