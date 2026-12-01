/**
 * Is the screen short (a phone on its side, about 390px tall)? Then what
 * usually stays in view gives way to the page: the top bar scrolls away, and
 * a page's sticky control bar keeps to one row that scrolls sideways.
 * `shortScreen.current` follows the screen as it turns.
 */
import { MediaQuery } from 'svelte/reactivity';

/** Under this height a screen counts as short (px). */
const SHORT_HEIGHT = 500;

export const shortScreen = new MediaQuery(`max-height: ${SHORT_HEIGHT - 1}px`);
