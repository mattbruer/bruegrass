/**
 * @param {number} value
 * @param {number} low
 * @param {number} high
 */
export function clamp(value, low, high) {
	return Math.min(high, Math.max(low, value));
}

/**
 * The middle value (the upper middle of an even count; undefined if empty).
 * @param {number[]} values
 */
export function median(values) {
	const sorted = values.toSorted((a, b) => a - b);
	return sorted[Math.floor(sorted.length / 2)];
}
