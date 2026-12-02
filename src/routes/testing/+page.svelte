<script>
	/**
	 * Testing by hand: the checklist (testing/checklist.js) with Pass / Fail /
	 * Skip and a note on each item, the quick notes written with the Note
	 * button as you went, and anything else. Copy for Claude turns them into
	 * one message to paste in. Everything saves as you type, on this device.
	 * A tool for testers, not part of the app: plainly laid out.
	 */
	import { onMount } from 'svelte';
	import { CHECKLIST } from '$lib/testing/checklist.js';
	import { notesForClaude } from '$lib/testing/notesForClaude.js';
	import { testing } from '$lib/testing/testing.svelte.js';
	import { downloadFile } from '$lib/utils/downloadFile.js';

	const STATUSES = /** @type {const} */ (['pass', 'fail', 'skip']);
	const LABELS = { pass: 'Pass', fail: 'Fail', skip: 'Skip' };

	let copied = $state('');
	const canShare = typeof navigator !== 'undefined' && 'share' in navigator;

	onMount(() => {
		testing.load();
	});

	const results = $derived(testing.notes.results);
	const total = CHECKLIST.reduce((sum, area) => sum + area.items.length, 0);
	const tried = $derived(Object.values(results).filter((result) => result.status).length);
	const failed = $derived(
		Object.values(results).filter((result) => result.status === 'fail').length
	);

	function message() {
		return notesForClaude($state.snapshot(testing.notes), CHECKLIST, {
			device: navigator.userAgent,
			screen: `${screen.width}×${screen.height}`,
			version: import.meta.env.VITE_COMMIT ?? 'unknown',
			date: new Date()
		});
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(message());
			copied = 'Copied. Paste it to Claude.';
		} catch {
			copied = 'Couldn’t copy here: use Download instead.';
		}
	}

	function share() {
		navigator.share({ title: 'Test notes', text: message() }).catch(() => {});
	}

	function download() {
		const day = new Date().toISOString().slice(0, 10);
		downloadFile(message(), `test-notes-${day}.md`, 'text/markdown');
	}

	function startOver() {
		if (confirm('Clear every result and note on this device? Copy them for Claude first.'))
			testing.clear();
	}

	/** @param {string} key @param {'pass' | 'fail' | 'skip'} status */
	function toggle(key, status) {
		testing.setStatus(key, results[key]?.status === status ? null : status);
	}
</script>

<svelte:head>
	<title>Testing · Bruegrass</title>
</svelte:head>

<main class="testing">
	<h1>Testing</h1>
	<p class="soft">
		Try each thing on this device and mark it. Write what went wrong in its box, as you would tell
		Claude. Everything saves as you type, on this device only. When you’re done, copy it all for
		Claude.
	</p>

	<div class="bar">
		<button type="button" class="ui-button px-3 py-1.5" onclick={copy}>Copy for Claude</button>
		{#if canShare}
			<button type="button" class="ui-button px-3 py-1.5" onclick={share}>Share…</button>
		{/if}
		<button type="button" class="ui-button px-3 py-1.5" onclick={download}>Download</button>
		<span class="soft">{tried} of {total} tried, {failed} failed</span>
	</div>
	{#if copied}<p class="soft">{copied}</p>{/if}

	<label class="switch">
		<input
			type="checkbox"
			checked={testing.notes.noteButton}
			onchange={(event) => testing.showNoteButton(event.currentTarget.checked)}
		/>
		A Note button on every page, to write down what you notice right where it happens
	</label>

	{#each CHECKLIST as area (area.id)}
		<section>
			<h2>{area.title}</h2>
			{#if area.about}<p class="soft">{area.about}</p>{/if}
			<ol>
				{#each area.items as item (item.id)}
					{@const key = `${area.id}/${item.id}`}
					{@const result = results[key]}
					<li class:fail={result?.status === 'fail'} class:pass={result?.status === 'pass'}>
						<p>
							{#if item.fresh}<span class="fresh">never tried on a device</span>{/if}
							{item.text}
						</p>
						<div class="marks" role="group" aria-label="How it went">
							{#each STATUSES as status (status)}
								<button
									type="button"
									class="ui-button px-3 py-1"
									class:ui-button-on={result?.status === status}
									aria-pressed={result?.status === status}
									onclick={() => toggle(key, status)}>{LABELS[status]}</button
								>
							{/each}
						</div>
						<textarea
							rows="1"
							placeholder="What happened?"
							value={result?.note ?? ''}
							oninput={(event) => testing.setNote(key, event.currentTarget.value)}></textarea>
					</li>
				{/each}
			</ol>
		</section>
	{/each}

	<section>
		<h2>Notes as you went</h2>
		{#each testing.notes.quickNotes as note (note.id)}
			<div class="quick">
				<p>
					<span class="soft">{new Date(note.at).toLocaleString()} · {note.page}</span><br />
					{note.text}
				</p>
				<button
					type="button"
					class="ui-button px-2 py-1"
					onclick={() => testing.removeQuickNote(note.id)}>Delete</button
				>
			</div>
		{:else}
			<p class="soft">None yet. Turn on the Note button above to write them on any page.</p>
		{/each}
	</section>

	<section>
		<h2>Anything else</h2>
		<textarea
			rows="5"
			placeholder="Ideas, annoyances, things not on the list…"
			value={testing.notes.general}
			oninput={(event) => testing.setGeneral(event.currentTarget.value)}></textarea>
	</section>

	<p><button type="button" class="ui-button px-3 py-1.5" onclick={startOver}>Start over</button></p>
</main>

<style>
	.testing {
		max-width: 48rem;
		margin: 0 auto;
		padding: 1.5rem 1rem 4rem;
		display: grid;
		gap: 1rem;
	}

	h1 {
		font-size: 1.8rem;
		font-weight: 800;
	}

	h2 {
		font-size: 1.15rem;
		font-weight: 700;
		margin-bottom: 0.25rem;
	}

	.soft {
		color: var(--color-ink-soft);
		font-size: 0.85rem;
	}

	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.switch {
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}

	ol {
		display: grid;
		gap: 0.75rem;
		margin-top: 0.5rem;
	}

	li {
		display: grid;
		gap: 0.4rem;
		padding: 0.75rem;
		border-radius: var(--corner-small);
		border: 1px solid var(--color-line);
		border-left-width: 4px;
	}

	li.pass {
		border-left-color: var(--meter-safe);
	}

	li.fail {
		border-left-color: var(--color-danger);
	}

	.fresh {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		color: var(--color-accent);
		margin-right: 0.3rem;
	}

	.marks {
		display: flex;
		gap: 0.4rem;
	}

	textarea {
		width: 100%;
		field-sizing: content;
		min-height: 2.2rem;
		padding: 0.4rem 0.5rem;
		font-size: 16px; /* iPhone zooms the page into anything smaller */
		border-radius: var(--corner-small);
		border: 1px solid var(--color-line);
		background: var(--color-raised);
		color: var(--color-ink);
	}

	.quick {
		display: flex;
		justify-content: space-between;
		align-items: start;
		gap: 0.5rem;
		padding: 0.5rem 0;
		border-bottom: 1px solid var(--color-line);
		white-space: pre-wrap;
	}
</style>
