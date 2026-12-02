<script>
	/**
	 * While testing (turned on on the Testing page): a small Note button in
	 * the corner of every page. It opens a box to write what you just noticed;
	 * the note is kept with the page it was written on and the time. What's
	 * being typed keeps a draft, so an iPhone unloading the page doesn't lose it.
	 */
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { testing } from './testing.svelte.js';
	import { clearDraft, readDraft, writeDraft } from '$lib/storage/drafts.js';

	const DRAFT = 'testNote';

	/** @type {HTMLDialogElement | undefined} */
	let dialog = $state();
	let text = $state('');
	let saved = $state(false);

	onMount(() => {
		testing.load();
		text = readDraft(DRAFT)?.value ?? '';
	});

	function open() {
		saved = false;
		dialog?.showModal();
	}

	/** @param {string} value */
	function type(value) {
		text = value;
		if (value) writeDraft(DRAFT, value);
		else clearDraft(DRAFT);
	}

	function save() {
		testing.addQuickNote(text, page.url.pathname);
		type('');
		saved = true;
		dialog?.close();
	}
</script>

{#if testing.notes.noteButton && page.route.id !== '/testing'}
	<button type="button" class="note-button ui-button px-3 py-1.5" onclick={open}>
		{saved ? 'Noted ✓' : 'Note'}
	</button>
{/if}

<dialog bind:this={dialog} class="note-dialog ui-card" aria-label="Write a test note">
	<form method="dialog" onsubmit={save}>
		<p class="where">On {page.url.pathname}: what did you notice?</p>
		<!-- svelte-ignore a11y_autofocus (the box opens to be typed in) -->
		<textarea rows="5" autofocus value={text} oninput={(event) => type(event.currentTarget.value)}
		></textarea>
		<div class="buttons">
			<button type="button" class="ui-button px-3 py-1.5" onclick={() => dialog?.close()}
				>Later</button
			>
			<button type="submit" class="ui-button px-3 py-1.5" disabled={!text.trim()}>Save note</button>
		</div>
	</form>
</dialog>

<style>
	.note-button {
		position: fixed;
		left: 0.75rem;
		bottom: calc(0.75rem + env(safe-area-inset-bottom));
		z-index: 50;
		border: 2px dashed var(--color-accent);
	}

	.note-dialog {
		width: min(32rem, calc(100vw - 2rem));
		padding: 1rem;
	}

	.where {
		font-size: 0.85rem;
		color: var(--color-ink-soft);
		margin-bottom: 0.5rem;
	}

	textarea {
		width: 100%;
		padding: 0.5rem;
		font-size: 16px; /* iPhone zooms the page into anything smaller */
		border-radius: var(--corner-small);
		border: 1px solid var(--color-line);
		background: var(--color-raised);
		color: var(--color-ink);
	}

	.buttons {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		margin-top: 0.5rem;
	}
</style>
