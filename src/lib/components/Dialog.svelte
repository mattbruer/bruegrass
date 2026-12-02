<script>
	/**
	 * A panel over the page, with a title and a close button. Every dialog
	 * in the app (Settings, Save, Open) uses this, so they look and behave
	 * the same.
	 *
	 * It's a native <dialog>: Esc closes it, keyboard focus stays inside
	 * while it's open, and tapping the dimmed backdrop closes it too.
	 *
	 * With modal={false} it's a floating window instead (like a plugin
	 * window): the page stays usable behind it, with no backdrop.
	 *
	 * With full it fills the window, and its content can grow to fill it.
	 * With wide it's a roomier panel for content in columns.
	 *
	 * Usage:
	 *   <Dialog bind:open title="Settings">...content...</Dialog>
	 */

	/**
	 * @type {{
	 *   open: boolean,
	 *   title: string,
	 *   modal?: boolean,
	 *   full?: boolean,
	 *   wide?: boolean,
	 *   children: import('svelte').Snippet
	 * }}
	 */
	let {
		open = $bindable(false),
		title,
		modal = true,
		full = false,
		wide = false,
		children
	} = $props();

	/** @type {HTMLDialogElement | undefined} */
	let dialog = $state();

	const titleId = `dialog-title-${Math.random().toString(36).slice(2, 8)}`;

	// Keep the dialog in step with `open`
	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			if (modal) dialog.showModal();
			else dialog.show();
		}
		if (!open && dialog.open) dialog.close();
	});

	/** A click on the backdrop (outside the panel itself) closes it. */
	function closeIfBackdropClicked(/** @type {MouseEvent} */ event) {
		if (event.target === dialog) open = false;
	}

	/** A floating window doesn't get Esc from the browser, so handle it here. */
	function closeOnEscape(/** @type {KeyboardEvent} */ event) {
		if (!modal && open && event.key === 'Escape') open = false;
	}
</script>

<svelte:window onkeydown={closeOnEscape} />

<dialog
	bind:this={dialog}
	class="panel"
	class:floating={!modal}
	class:full
	class:wide
	aria-labelledby={titleId}
	onclose={() => (open = false)}
	onclick={closeIfBackdropClicked}
>
	<header class="flex items-center justify-between px-6 pt-6">
		<h2 id={titleId} class="text-xl font-bold">{title}</h2>
		<button
			type="button"
			class="h-9 w-9 ui-button rounded-full"
			aria-label="Close"
			onclick={() => (open = false)}
		>
			✕
		</button>
	</header>

	{@render children()}
</dialog>

<style>
	.panel {
		margin: auto;
		width: min(30rem, calc(100% - 2rem));
		max-height: calc(100% - 2rem);
		overflow-y: auto;
		border: 1px solid var(--color-line);
		border-radius: var(--corner-panel);
		background: var(--color-surface);
		color: var(--color-ink);
		background-image: var(--face-3d);
		box-shadow: var(--shadow-raised), var(--shadow-bevel), var(--shadow-drop-floating);
		padding: 0;
	}

	.panel.wide {
		width: min(46rem, calc(100% - 2rem));
	}

	/* A floating window sits near the top, over the page, which stays usable */
	.panel.floating {
		position: fixed;
		inset: 5rem 0 auto;
		z-index: 40;
		/* Fit between its top and the bottom of the screen, scrolling inside if taller */
		max-height: calc(100dvh - 6rem);
	}

	/* Fills the window, inside the iPhone's notch and home bar */
	.panel.full {
		width: calc(100% - 1rem - env(safe-area-inset-left) - env(safe-area-inset-right));
		height: calc(100% - 1rem - env(safe-area-inset-top) - env(safe-area-inset-bottom));
		max-width: none;
		max-height: none;
		overflow: hidden;
	}
	.panel.full[open] {
		display: flex;
		flex-direction: column;
	}
	@media (max-width: 640px) {
		.panel.full header {
			padding-top: 1rem;
		}
	}

	/* Short screens (phones): start just under the top bar, to use the height */
	@media (max-height: 900px) {
		.panel.floating {
			inset: 3.75rem 0 auto;
			max-height: calc(100dvh - 4.25rem);
		}
	}

	/* The page behind is dimmed (in the text colour, so it suits any theme) and blurred */
	.panel::backdrop {
		background: color-mix(in oklab, var(--color-ink) 35%, transparent);
		backdrop-filter: blur(3px);
	}
</style>
