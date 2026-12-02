/**
 * The tester's results and notes, shared by the Testing page and the Note
 * button on every page. Every change saves at once (storage/testNotes.js),
 * so nothing typed is lost when an iPhone unloads the page.
 */
import { emptyTestNotes, readTestNotes, saveTestNotes } from '$lib/storage/testNotes.js';
import { newId } from '$lib/storage/newId.js';

class TestingState {
	notes = $state(emptyTestNotes());
	loaded = $state(false);

	/** Read the saved notes (once; call from the browser). */
	async load() {
		if (this.loaded) return;
		this.notes = await readTestNotes();
		this.loaded = true;
	}

	/**
	 * @param {string} key `<area id>/<item id>`
	 * @param {import('$lib/storage/testNotes.js').CheckStatus | null} status null: not tried
	 */
	setStatus(key, status) {
		this.#result(key).status = status;
		this.#save();
	}

	/** @param {string} key @param {string} note */
	setNote(key, note) {
		this.#result(key).note = note;
		this.#save();
	}

	/** @param {string} text @param {string} page the path it was written on */
	addQuickNote(text, page) {
		if (!text.trim()) return;
		this.notes.quickNotes.push({
			id: newId(),
			text: text.trim(),
			page,
			at: new Date().toISOString()
		});
		this.#save();
	}

	/** @param {string} id */
	removeQuickNote(id) {
		this.notes.quickNotes = this.notes.quickNotes.filter((note) => note.id !== id);
		this.#save();
	}

	/** @param {string} text */
	setGeneral(text) {
		this.notes.general = text;
		this.#save();
	}

	/** @param {boolean} on */
	showNoteButton(on) {
		this.notes.noteButton = on;
		this.#save();
	}

	/** Start a new round: every result and note gone (the Note button stays as it is). */
	clear() {
		this.notes = { ...emptyTestNotes(), noteButton: this.notes.noteButton };
		this.#save();
	}

	/** @param {string} key */
	#result(key) {
		this.notes.results[key] ??= { status: null, note: '' };
		return this.notes.results[key];
	}

	#save() {
		if (!this.loaded) return; // never write over saved notes with the empty ones before they're read
		saveTestNotes($state.snapshot(this.notes));
	}
}

export const testing = new TestingState();
