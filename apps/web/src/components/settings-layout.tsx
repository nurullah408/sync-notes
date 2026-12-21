import type { ReactNode } from "react";
import Layout from "@/components/layout";
import NoteHeader from "@/components/NoteHeader";

/** Page frame for every settings page: the app header (sidebar toggle, search, profile) above scrolling content. */
export function SettingsLayout({ children }: { children: ReactNode }) {
    return (
        <Layout>
            <NoteHeader />
            <div className="flex-1 overflow-y-auto overscroll-contain">
                {children}
            </div>
        </Layout>
    );
}
