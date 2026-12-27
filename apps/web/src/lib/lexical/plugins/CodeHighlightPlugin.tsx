import { registerCodeHighlighting } from "@lexical/code";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
// The grammars register themselves on the global that `prismjs` creates.
import "prismjs";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-json";
import { useEffect } from "react";

export function CodeHighlightPlugin() {
    const [editor] = useLexicalComposerContext();

    useEffect(() => registerCodeHighlighting(editor), [editor]);

    return null;
}
