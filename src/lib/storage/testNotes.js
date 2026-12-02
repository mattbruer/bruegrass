/**
 * A tester's results and notes: how each checklist item went and what they
 * noticed (testing/checklist.js). Kept on this device, like a draft: each
 * device is tested on its own, and its notes are copied out for Claude.
 * Async, like the rest of storage/, so a backend can take it over.
 */
import { readStored, writeStored } from './localStore.js';

const TEST_NOTES_KEY = 'bruegrass.testNotes';

/**
 * @typedef {'pass' | 'fail' | 'skip'} CheckStatus
 * @typedef {{ status: CheckStatus | null, note: string }} CheckResult
 * @typedef {{ id: string, text: string, page: string, at: string }} QuickNote
 *   page: where it was written (a path); at: when (ISO)
 * @typedef {{
 *   results: Record<string, CheckResult>,
 *   quickNotes: QuickNote[],
 *   general: string,
 *   noteButton: boolean
 * }} TestNotes
 *   results: by `<area id>/<item id>`; general: anything else; noteButton: the Note button shows on every page
 */

/** @returns {TestNotes} */
export function emptyTestNotes() {
	return { results: {}, quickNotes: [], general: '', noteButton: false };
}

/** @returns {Promise<TestNotes>} */
export async function readTestNotes() {
	const stored = readStored(TEST_NOTES_KEY);
	return { ...emptyTestNotes(), ...(stored && typeof stored === 'object' ? stored : {}) };
}

/** @param {TestNotes} notes */
export async function saveTestNotes(notes) {
	writeStored(TEST_NOTES_KEY, notes);
}
