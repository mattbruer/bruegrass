/**
 * A link that opens one of the examples as a new song, on any arranger page:
 * /arranger/tracks?example=silverSpear. The ids are in exampleSongs.js.
 */
import { findExample } from '../exampleSongs.js';

const PARAM = 'example';

/** @param {URL} url */
export function exampleInLink(url) {
	return findExample(url.searchParams.get(PARAM));
}

/** The same address without the example, so a reload doesn't start it again. @param {URL} url */
export function withoutExample(url) {
	const left = new URL(url);
	left.searchParams.delete(PARAM);
	return left.pathname + left.search + left.hash;
}
