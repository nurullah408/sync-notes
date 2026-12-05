import { MenuOption } from "@lexical/react/LexicalTypeaheadMenuPlugin";

export class SlashMenuOption extends MenuOption {
  // `declare` narrows the inherited property without shadowing it at runtime.
  declare title: string;
  onSelect: (queryString: string) => void;

  constructor(
    title: string,
    options: { onSelect: (queryString: string) => void },
    icon?: React.JSX.Element,
  ) {
    super(title);
    this.title = title;
    if (icon) this.icon = icon;
    this.onSelect = options.onSelect;
  }
}
