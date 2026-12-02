/**
 * Choices that belong to this device, not to you or your songs: which
 * listening setup this phone or laptop uses, which audio input it records
 * from and at what gain, and which song it had open.
 *
 * Kept apart from everything else on purpose. When songs and setups sync
 * between devices through a database, this must not: the iPhone should keep
 * using "iPhone speaker" while the MacBook uses "MacBook speakers".
 */
import { readStored, writeStored } from './localStore.js';

const THIS_DEVICE_KEY = 'bruegrass.thisDevice';

/**
 * @typedef {{
 *   listeningSetupId: string | null, recordingInput: string | null, songId: string | null,
 *   inputGains: Record<string, number>
 * }} DeviceChoices
 */

/** @returns {DeviceChoices} */
function readChoices() {
	const stored = readStored(THIS_DEVICE_KEY);
	/** @param {string} key */
	const text = (key) => (typeof stored?.[key] === 'string' ? stored[key] : null);
	return {
		listeningSetupId: text('listeningSetupId'),
		recordingInput: text('recordingInput'),
		songId: text('songId'),
		inputGains: stored?.inputGains && typeof stored.inputGains === 'object' ? stored.inputGains : {}
	};
}

/** The listening setup this device uses, or null for none. */
export function thisDevicesListeningSetupId() {
	return readChoices().listeningSetupId;
}

/** @param {string | null} id the setup to use on this device, or null for none */
export function rememberThisDevicesListeningSetup(id) {
	writeStored(THIS_DEVICE_KEY, { ...readChoices(), listeningSetupId: id });
}

/**
 * The audio input this computer records from, by its name (e.g.
 * "UMC404HD 192k"): names survive a reboot and replugging better than the
 * browser's ids do. Null: the computer's default.
 */
export function thisDevicesRecordingInput() {
	return readChoices().recordingInput;
}

/** @param {string | null} label */
export function rememberThisDevicesRecordingInput(label) {
	writeStored(THIS_DEVICE_KEY, { ...readChoices(), recordingInput: label });
}

/** The song this device had open last, to open again (null: the starter song). */
export function thisDevicesSong() {
	return readChoices().songId;
}

/** @param {string | null} id */
export function rememberThisDevicesSong(id) {
	if (readChoices().songId !== id) writeStored(THIS_DEVICE_KEY, { ...readChoices(), songId: id });
}

/**
 * The gain (dB) this device records an input at, by the input's name (an
 * iPad's own mic needs a lot; an interface, none: its knob does it). 0 until set.
 * @param {string} inputName
 */
export function thisDevicesInputGain(inputName) {
	const gain = readChoices().inputGains[inputName];
	return typeof gain === 'number' && Number.isFinite(gain) ? gain : 0;
}

/** @param {string} inputName @param {number} gainDb */
export function rememberThisDevicesInputGain(inputName, gainDb) {
	const choices = readChoices();
	writeStored(THIS_DEVICE_KEY, {
		...choices,
		inputGains: { ...choices.inputGains, [inputName]: gainDb }
	});
}
