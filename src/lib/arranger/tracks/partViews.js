/**
 * How the part pane (under Transcribe's grid and the Tracks lanes) shows the picked part.
 * styles: only for songs in these band styles (styles/styles.js); devOnly: only while developing.
 */
const PART_VIEWS = Object.freeze([
	{ id: 'roll', name: 'Piano roll' },
	{ id: 'sheet', name: 'Score' },
	{ id: 'tab', name: 'TAB' },
	{ id: 'whistle', name: 'Whistle', styles: ['celtic'] },
	{ id: 'cornet', name: 'Cornet', devOnly: true }
]);

export const FIRST_PART_VIEW = PART_VIEWS[0].id;

/**
 * The views offered for a song in this style.
 * @param {string} style
 * @param {boolean} developing
 */
export function partViewsFor(style, developing) {
	return PART_VIEWS.filter(
		(view) => (!view.styles || view.styles.includes(style)) && (!view.devOnly || developing)
	);
}
