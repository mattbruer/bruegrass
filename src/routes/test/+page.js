import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';

/** The chord-scale test page exists only on the dev server, until the function is tuned. */
export function load() {
	if (!dev) error(404, 'Not found');
}
