import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppThemeProvider } from "./components/AppThemeProvider";
import "./index.css";
import { App } from "./App";
import { queryClient } from "./lib/query-client";

const rootElement = document.getElementById("root")!;

if (!rootElement.innerHTML) {
    const root = ReactDOM.createRoot(rootElement);
    root.render(
        <StrictMode>
            <QueryClientProvider client={queryClient}>
                <AppThemeProvider>
                    <App />
                </AppThemeProvider>
            </QueryClientProvider>
        </StrictMode>,
    );
}
