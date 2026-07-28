import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import { App } from "./App";
import { Toaster, toast } from "./components/Toast";
import "./index.css";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: { errorTitle?: string };
  }
}

const queryClient = new QueryClient({
  // One place where every failed mutation becomes visible. Without it a
  // rejected save is completely silent — the promise rejects, the navigate or
  // modal-close that followed it never runs, and the user is left staring at a
  // screen that looks frozen with no idea anything went wrong.
  mutationCache: new MutationCache({
    onError: (error, variables, _onMutateResult, mutation) => {
      toast({
        tone: "error",
        title: mutation.meta?.errorTitle ?? "Something went wrong",
        description: error instanceof Error ? error.message : String(error),
        action: {
          label: "Retry",
          // A second failure re-enters this handler and toasts again, so the
          // rejection is already reported; swallow it to avoid an unhandled one.
          onClick: () => void mutation.execute(variables).catch(() => {}),
        },
      });
    },
  }),
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
      retry: 1,
      staleTime: 5_000,
    },
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <App />
        <Toaster />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
