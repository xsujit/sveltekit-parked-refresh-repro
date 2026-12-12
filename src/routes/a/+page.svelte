<script>
  import { page } from '$app/state';
  import { getCourse } from '#lib/data.remote.js';
  import { keep } from '#lib/keep.js';

  const id = $derived(page.url.searchParams.get('id') ?? '1');
</script>

<h1>Page A</h1>
<p>Instructor: <span data-testid="instructor">{(await keep(getCourse(id))).instructor}</span></p>
