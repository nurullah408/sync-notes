import type { ReactNode } from "react";

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <div className="[view-transition-name:main-content] w-full h-full flex flex-col overflow-hidden bg-background px-2">
            {children}
        </div>
    );
}
