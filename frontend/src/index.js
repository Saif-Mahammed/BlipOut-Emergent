import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@/index.css";
import App from "@/App";

// Keep React stable when Google Translate rewrites text nodes
const rm = Node.prototype.removeChild;
Node.prototype.removeChild = function (c) { return c.parentNode === this ? rm.call(this, c) : c; };
const ins = Node.prototype.insertBefore;
Node.prototype.insertBefore = function (n, r) { return r && r.parentNode !== this ? ins.call(this, n, null) : ins.call(this, n, r); };

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    },
  },
});

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);
