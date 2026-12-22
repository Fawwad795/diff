import "@fontsource-variable/inter";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, useMatch } from "react-router-dom";

import App from "./App.tsx";
import { Provider } from "./provider.tsx";
import "@/styles/globals.css";

const Presentation = React.lazy(async () => {
  // Avoid laying out a projector slide in a fallback font and reflowing it
  // after the bundled variable font arrives on a cold load.
  const [deck] = await Promise.all([
    import("./present/Presentation"),
    document.fonts.load('500 24px "Inter Variable"').catch(() => []),
  ]);

  return deck;
});

function Routes() {
  const presenting = useMatch("/present");

  return (
    <>
      <React.Activity mode={presenting ? "hidden" : "visible"}>
        <App />
      </React.Activity>
      {presenting && (
        <React.Suspense fallback={null}>
          <Presentation />
        </React.Suspense>
      )}
    </>
  );
}
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Provider>
        <Routes />
      </Provider>
    </BrowserRouter>
  </React.StrictMode>,
);
