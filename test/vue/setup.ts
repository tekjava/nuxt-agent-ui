import '../setup'

// `@iconify/vue` fetches icon data from the Iconify API. Under happy-dom the request never
// settles and is aborted at teardown, which Vitest reports as an unhandled error
globalThis.fetch = () => Promise.resolve(
  new Response(JSON.stringify({ icons: {} }), {
    status: 200,
    headers: { 'content-type': 'application/json' }
  })
)
