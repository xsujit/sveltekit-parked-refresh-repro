<script>
  import { page } from '$app/state';

  let { children } = $props();
  const id = $derived(page.url.searchParams.get('id') ?? '1');
</script>

<nav>
  <a href="/?id={id}">Home</a>
  <a href="/a?id={id}">Page A</a>
  <a href="/b?id={id}">Page B</a>
</nav>

<svelte:boundary>
  {@render children()}
  {#snippet pending()}<p>Loading…</p>{/snippet}
</svelte:boundary>
