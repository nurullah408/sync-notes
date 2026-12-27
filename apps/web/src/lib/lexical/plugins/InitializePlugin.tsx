import { useEffect, useRef } from "react";
import { $isCodeHighlightNode } from "@lexical/code";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { HISTORY_MERGE_TAG } from "lexical";
import { INITIALIZE_EDITOR_TAG } from "@/lib/constants";
import { $findCodeNodes } from "../code";

export function InitializePlugin({ json }: { json: string | null }) {
    const [editor] = useLexicalComposerContext();
    const lastJsonRef = useRef<string | null>(null);

    useEffect(() => {
        if (!json || json === lastJsonRef.current) return;

        // Check if the editor already has this content (e.g. after a
        // debounced db.notes.update() → useLiveQuery re-render loop).
        // If so, skip setEditorState to avoid resetting the cursor.
        const editorJSON = JSON.stringify(editor.getEditorState().toJSON());
        if (editorJSON === json) {
            lastJsonRef.current = json;
            return;
        }

        // Genuinely new content (navigation, sync) — push it into the editor
        queueMicrotask(() => {
            // This is done in a microtask to avoid getting flushSync warnings from react
            const editorState = editor.parseEditorState(json);

            editor.setEditorState(editorState, {
                tag: INITIALIZE_EDITOR_TAG,
            });

            // Loading a state skips node transforms, so saved code stays
            // uncoloured until marked dirty. The tags keep that from being
            // saved or becoming an undo step.
            editor.update(
                () => {
                    for (const node of $findCodeNodes()) {
                        if (!node.getChildren().some($isCodeHighlightNode)) {
                            node.markDirty();
                        }
                    }
                },
                { tag: [INITIALIZE_EDITOR_TAG, HISTORY_MERGE_TAG] },
            );

            editor.focus(undefined, {
                defaultSelection: "rootEnd",
            });
        });
        lastJsonRef.current = json;
    }, [json, editor]);

    return null;
}
