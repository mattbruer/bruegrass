/**
 * Keep a tune kept by section with the chart as it's edited: a section
 * renamed in the chart keeps its tune and bass line (melody/sections/renamedParts.js),
 * and bars added to or removed from a section are added to or removed from
 * its tune (melody/sections/barsFollowChart.js), and bars whose chords
 * changed get the chart's chords as the tune's chord symbols
 * (melody/chordsFollowChart.js), and the harmony parts are written again
 * in those bars (melody/harmonyFollowsChords.js). A tune kept whole is
 * cut into sections when a section starts playing another again (`as`),
 * against the chart it was written for, so the copy plays its tune. Cutting, copying and
 * reordering need nothing here: the tune is made from the chart's sections
 * each time. Call once from the arranger's layout,
 * which owns the effect.
 */
import { untrack } from 'svelte';
import { sectionInstances } from '../melody/sections/tuneBySection.js';
import { sectionBarKeys } from '../melody/sections/barsFollowChart.js';
import { barChordKeys } from '../melody/chordsFollowChart.js';
import { concertChordAt } from '../chart/concertChords.js';

/** @param {import('./Arranger.svelte.js').Arranger} arranger */
export function keepTuneWithChart(arranger) {
	let before = sectionInstances(untrack(() => arranger.arrangement.text));
	let barsBefore = untrack(() => barKeys(arranger));
	let song = untrack(() => arranger.songsLoaded);
	let chordsBefore = untrack(() => chordKeys(arranger));
	let layoutBefore = untrack(() => layoutOf(arranger));
	$effect(() => {
		const after = sectionInstances(arranger.arrangement.text);
		const barsAfter = barKeys(arranger);
		const chordsAfter = chordKeys(arranger);
		const sameSong = arranger.songsLoaded === song;
		song = arranger.songsLoaded;
		untrack(() => {
			if (sameSong) arranger.followRenames(before);
			const layoutAfter = layoutOf(arranger);
			if (sameSong && layoutBefore && playsAgain(after) > playsAgain(layoutBefore.instances))
				arranger.splitTuneIntoSections(layoutBefore);
			if (layoutAfter) layoutBefore = layoutAfter;
			if (barsAfter) {
				if (barsBefore && sameSong) arranger.followBars(barsBefore);
				barsBefore = barsAfter;
			}
			if (!sameSong) chordsBefore = chordsAfter;
			// While the chart can't be read, the last chords it could be read with stay
			else if (chordsAfter) {
				if (chordsBefore && chordsBefore.keys.join() !== chordsAfter.keys.join()) {
					arranger.followChords();
					arranger.harmonyFollowsChords(chordsBefore.chordAt);
				}
				chordsBefore = chordsAfter;
			}
		});
		before = after;
	});
}

/**
 * The chart's sections as it is now (null while it can't be read).
 * @param {import('./Arranger.svelte.js').Arranger} arranger
 */
function layoutOf(arranger) {
	return arranger.arrangement.readError ? null : arranger.chartLayout();
}

/**
 * How many sections play one that came before (`as`, or a second line of the same name).
 * @param {import('../melody/sections/tuneBySection.js').SectionInstance[]} instances
 */
function playsAgain(instances) {
	return instances.length - new Set(instances.map((instance) => instance.source)).size;
}

/**
 * Each section's bars as the chart is now (null while it can't be read).
 * @param {import('./Arranger.svelte.js').Arranger} arranger
 */
function barKeys(arranger) {
	const { arrangement } = arranger;
	if (arrangement.readError) return null;
	return sectionBarKeys(arrangement.sections, sectionInstances(arrangement.text));
}

/**
 * Each bar's chords (null while the chart can't be read).
 * @param {import('./Arranger.svelte.js').Arranger} arranger
 */
function chordKeys(arranger) {
	const { arrangement } = arranger;
	if (arrangement.readError) return null;
	return {
		keys: barChordKeys(arrangement.sections),
		chordAt: concertChordAt(arrangement.sections)
	};
}
