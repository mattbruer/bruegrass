/**
 * The best way to hang a sequence's items on one another, as a tree: every
 * item depends on exactly one other, except the one at the top, and no two
 * dependencies cross (a II–V–I can sit inside a bigger cadence, but not
 * half in and half out). "Best" is the highest total of `score(head, dependent)`.
 *
 * This is Eisner's algorithm (1996), the standard way to find the best
 * non-crossing tree; it tries every split once, so a 60-chord tune is instant.
 */

/**
 * @param {number} count how many items
 * @param {number} top the item at the top of the tree (a tune's last chord, its goal)
 * @param {(head: number, dependent: number) => number} score
 * @returns {(number | null)[]} for each item, the item it depends on (null for the top)
 */
export function bestTree(count, top, score) {
	// Item 0 is an extra one above everything; the real items are 1…count.
	const n = count + 1;
	const arc = (/** @type {number} */ head, /** @type {number} */ dependent) => {
		if (head === 0) return dependent - 1 === top ? 0 : -Infinity;
		if (dependent === 0) return -Infinity;
		return score(head - 1, dependent - 1);
	};
	const table = () => Array.from({ length: n }, () => new Array(n).fill(-Infinity));
	const splits = () => Array.from({ length: n }, () => new Array(n).fill(0));
	// complete / incomplete spans, headed at their left (R) or right (L) end
	const completeR = table();
	const completeL = table();
	const incompleteR = table();
	const incompleteL = table();
	const [splitCR, splitCL, splitIR, splitIL] = [splits(), splits(), splits(), splits()];
	for (let i = 0; i < n; i++) completeR[i][i] = completeL[i][i] = 0;

	for (let width = 1; width < n; width++) {
		for (let s = 0; s + width < n; s++) {
			const t = s + width;
			for (let r = s; r < t; r++) {
				const joined = completeR[s][r] + completeL[r + 1][t];
				if (joined + arc(t, s) > incompleteL[s][t]) {
					incompleteL[s][t] = joined + arc(t, s);
					splitIL[s][t] = r;
				}
				if (joined + arc(s, t) > incompleteR[s][t]) {
					incompleteR[s][t] = joined + arc(s, t);
					splitIR[s][t] = r;
				}
			}
			for (let r = s; r < t; r++) {
				const value = completeL[s][r] + incompleteL[r][t];
				if (value > completeL[s][t]) {
					completeL[s][t] = value;
					splitCL[s][t] = r;
				}
			}
			for (let r = s + 1; r <= t; r++) {
				const value = incompleteR[s][r] + completeR[r][t];
				if (value > completeR[s][t]) {
					completeR[s][t] = value;
					splitCR[s][t] = r;
				}
			}
		}
	}

	/** @type {(number | null)[]} */
	const heads = new Array(count).fill(null);
	/**
	 * @param {number} s
	 * @param {number} t
	 * @param {'CR' | 'CL' | 'IR' | 'IL'} part
	 */
	const walk = (s, t, part) => {
		if (s === t) return;
		if (part === 'IR' || part === 'IL') {
			const [head, dependent] = part === 'IR' ? [s, t] : [t, s];
			if (head > 0) heads[dependent - 1] = head - 1;
			const r = (part === 'IR' ? splitIR : splitIL)[s][t];
			walk(s, r, 'CR');
			walk(r + 1, t, 'CL');
		} else if (part === 'CL') {
			const r = splitCL[s][t];
			walk(s, r, 'CL');
			walk(r, t, 'IL');
		} else {
			const r = splitCR[s][t];
			walk(s, r, 'IR');
			walk(r, t, 'CR');
		}
	};
	walk(0, count, 'CR');
	return heads;
}
