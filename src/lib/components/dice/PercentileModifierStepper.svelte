<script lang="ts">
	type Props = {
		value: number;
		onChange: (value: number) => void;
		disabled?: boolean;
	};

	let { value, onChange, disabled = false }: Props = $props();

	const OPTIONS: ReadonlyArray<{ value: number; label: string }> = [
		{ value: -2, label: 'P2' },
		{ value: -1, label: 'P1' },
		{ value: 0, label: '0' },
		{ value: 1, label: 'B1' },
		{ value: 2, label: 'B2' }
	];
</script>

<div class="flex items-center gap-2">
	<span class="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">
		Next roll
	</span>
	<div
		role="group"
		aria-label="Bonus or penalty dice for the next roll"
		class="inline-flex overflow-hidden rounded-[var(--radius)] border border-[var(--color-border)]"
	>
		{#each OPTIONS as opt (opt.value)}
			<button
				type="button"
				{disabled}
				aria-pressed={value === opt.value}
				onclick={() => onChange(opt.value)}
				class="border-l border-[var(--color-border)] px-2.5 py-1 text-xs font-medium first:border-l-0 disabled:cursor-not-allowed disabled:opacity-50
					{value === opt.value
						? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
						: 'hover:bg-[var(--color-accent)]'}"
			>
				{opt.label}
			</button>
		{/each}
	</div>
</div>
