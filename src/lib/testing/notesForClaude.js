/**
 * A tester's notes as one Markdown message, ready to paste to Claude: what
 * failed first, then every other note, the quick notes in the order they
 * were written, and a count of the rest. What the device and app were goes
 * at the top, since the same thing can work on a Mac and fail on an iPad.
 */

/**
 * @typedef {{ device: string, screen: string, version: string, date: Date }} TestContext
 *   device: the browser's user agent; screen: its size; version: the app's commit
 */

/**
 * @param {import('$lib/storage/testNotes.js').TestNotes} notes
 * @param {import('./checklist.js').CheckArea[]} checklist
 * @param {TestContext} context
 */
export function notesForClaude(notes, checklist, context) {
	const items = checklist.flatMap((area) =>
		area.items.map((item) => ({
			area,
			item,
			result: notes.results[`${area.id}/${item.id}`] ?? { status: null, note: '' }
		}))
	);
	const failed = items.filter(({ result }) => result.status === 'fail');
	const otherNotes = items.filter(({ result }) => result.status !== 'fail' && result.note.trim());
	const count = (/** @type {string | null} */ status) =>
		items.filter(({ result }) => result.status === status).length;

	return [
		`# Test notes, ${context.date.toLocaleDateString()}`,
		`App version ${context.version}. Device: ${context.device}. Screen ${context.screen}.`,
		'These are my notes from testing the app by hand. For each one, say what you think causes it and propose a fix; ask before fixing anything I didn’t ask for.',
		section('Failed', failed.map(itemLine)),
		section('Other notes on the checklist', otherNotes.map(itemLine)),
		section('Notes as I went', notes.quickNotes.map(quickNoteLine)),
		section('Anything else', notes.general.trim() ? [notes.general.trim()] : []),
		`Passed ${count('pass')}, failed ${count('fail')}, skipped ${count('skip')}, not tried ${count(null)}, of ${items.length}.`
	]
		.filter(Boolean)
		.join('\n\n');
}

/**
 * @param {string} title
 * @param {string[]} lines
 */
function section(title, lines) {
	return lines.length ? `## ${title}\n\n${lines.join('\n')}` : '';
}

/** @param {{ area: import('./checklist.js').CheckArea, item: import('./checklist.js').CheckItem, result: import('$lib/storage/testNotes.js').CheckResult }} entry */
function itemLine({ area, item, result }) {
	const status = result.status ? ` (${result.status})` : '';
	const note = result.note.trim() ? `\n  My note: ${indented(result.note.trim())}` : '';
	return `- **${area.title}**${status}: ${item.text}${note}`;
}

/** @param {import('$lib/storage/testNotes.js').QuickNote} note */
function quickNoteLine(note) {
	const time = new Date(note.at).toLocaleString([], {
		weekday: 'short',
		hour: 'numeric',
		minute: '2-digit'
	});
	return `- ${time}, on ${note.page}: ${indented(note.text)}`;
}

/** A note's later lines, indented to stay inside its list item. @param {string} text */
function indented(text) {
	return text.replace(/\n/g, '\n  ');
}
