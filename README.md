# SvelteKit: a refresh answer for an evicted query is reused without fetching

A minimal reproduction. If a query's cache entry is evicted while one of its refreshes is in
flight, kit parks the answer in `query_responses`. The next call of that query takes the parked
answer as its value and makes no request, even after later mutations and refreshes. So the page
shows data from before the mutation until a full reload.

## Run

```sh
pnpm install
pnpm exec playwright install chromium
pnpm test
```

`pnpm test` builds the app, starts `vite preview` on port 4173, and runs two tests in Chromium:

| Test | Result |
| --- | --- |
| `page A shows the new name when its cache entry was evicted during a refresh` | **fails**: page A shows "Old name" and makes no `getCourse` request |
| `control: page A shows the new name when its cache entry outlives the refresh` | passes |

With `--repeat-each=20`, the first fails 20 of 20 and the control passes 20 of 20.

## The app

- `src/lib/data.remote.js`: `getCourse(id)` (a `query`), `touch` (a `form` that does nothing) and
  `rename` (a `form` that changes the instructor's name). Both forms use the default behaviour,
  so after success the client calls `refreshAll()`.
- `/a`: renders `await getCourse(id)`.
- `/b`: the two forms.

## What the test does

1. Opens `/`, then goes to page A by client-side navigation (shows "Old name"), then to page B.
2. Submits `touch`. Its `refreshAll()` refreshes the still-cached `getCourse(id)`. The test holds
   that response with `page.route`. Meanwhile, page A's proxy is let go and garbage is collected
   (`HeapProfiler.collectGarbage` over CDP), so the entry is evicted. Then the response is released.
3. Submits `rename` ("New name").
4. Goes back to page A. **Expected:** "New name". **Actual:** "Old name", with no request.

The control test does the same but doesn't let go of the proxy, so the entry outlives the refresh.
The rename's `refreshAll()` then refreshes it, and page A shows "New name".

### About `src/lib/keep.js`

In a real app, a page's query proxy stays reachable for a while after the user leaves the page,
until the browser happens to collect it. In an app this small, it's collected almost at once,
before the next form is submitted. `keep()` stands in for that delay: page A's proxy stays on
`window` until the test calls `window.letGo()`. Then the forced garbage collection evicts the
entry at a known moment. Kit's behaviour isn't changed: this only decides *when* the proxy
becomes unreachable.

In our production app the same thing happens without any of this scaffolding: about 1 run in 30
of an end-to-end test, with no request for the query when the stale page is shown.

## Where in kit (at 7fc7ee1)

1. `refreshAll()` refreshes every entry in `query_map`
   ([client.js#L587](https://github.com/sveltejs/kit/blob/7fc7ee18c372d10488760a63f760c02a056da574/packages/kit/src/runtime/client/client.js#L587)).
2. The proxy is collected; the FinalizationRegistry evicts the entry
   ([cache.svelte.js#L44](https://github.com/sveltejs/kit/blob/7fc7ee18c372d10488760a63f760c02a056da574/packages/kit/src/runtime/client/remote-functions/cache.svelte.js#L44)).
3. The answer arrives for a key with no entry and is parked: `query_responses[key] = result`
   ([shared.svelte.js#L158](https://github.com/sveltejs/kit/blob/7fc7ee18c372d10488760a63f760c02a056da574/packages/kit/src/runtime/client/remote-functions/shared.svelte.js#L158)).
4. Later refreshes only iterate `query_map`, so they don't touch it.
5. A new `Query` for the key takes the parked node in its constructor and never fetches
   ([query/instance.svelte.js#L78](https://github.com/sveltejs/kit/blob/7fc7ee18c372d10488760a63f760c02a056da574/packages/kit/src/runtime/client/remote-functions/query/instance.svelte.js#L78)).

## Versions

`@sveltejs/kit` 3.5.2, `svelte` 5.60.2, `vite` 8.4.2, `@playwright/test` 1.65.1, Node 26.13.1,
Windows 11.
