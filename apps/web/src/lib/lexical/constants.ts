export const TABLE_MENU_GAP = 4; // space between the table and the button
export const TABLE_BUTTON_THICKNESS = 20;

// Slack added outside the strips so they do not flicker on their outer edge.
const TABLE_HOVER_SLACK = 4;

/**
 * How far outside the table the pointer may go before the strips hide. Larger
 * than the strips themselves (gap + thickness) so the pointer can travel from
 * the table onto a strip without the strip unmounting underneath it.
 *
 * This is the single source of truth for "is the pointer near the table": it
 * drives both the hover hit-test and the keep-visible check.
 */
export const TABLE_HOVER_ZONE = {
    right: TABLE_MENU_GAP + TABLE_BUTTON_THICKNESS + TABLE_HOVER_SLACK,
    bottom: TABLE_MENU_GAP + TABLE_BUTTON_THICKNESS + TABLE_HOVER_SLACK,
};

// Code blocks: gap between the language button and the block's corner.
export const CODE_CONTROL_INSET = 6;
