<script>
  import { page } from '$app/state';
  import { rename, touch } from '#lib/data.remote.js';

  const id = $derived(page.url.searchParams.get('id') ?? '1');
</script>

<h1>Page B</h1>

<form {...touch}>
  <button>Save something</button>
</form>
{#if touch.result?.touched}<p>Touched.</p>{/if}

<form {...rename}>
  <input {...rename.fields.id.as('hidden', id)} />
  <input {...rename.fields.name.as('text')} aria-label="Name" />
  <button>Rename</button>
</form>
{#if rename.result?.renamed}<p>Renamed.</p>{/if}
