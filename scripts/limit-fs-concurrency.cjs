// Caps concurrent fs.promises file I/O during the Next.js production build.
//
// Next's build tracer (@vercel/nft) opens up to 1024 files at once. CI
// containers with a low file-descriptor limit (e.g. AWS Amplify) then fail
// with `EMFILE: too many open files`. Wrapping the promise-based fs calls
// with a small semaphore keeps the build under that limit.
//
// Loaded via: node --require ./scripts/limit-fs-concurrency.cjs <next bin>
// Tune with PREPTIO_FS_CONCURRENCY (default 128).

const fs = require('fs')

const fsp = fs.promises
const limit = Math.max(1, Number(process.env.PREPTIO_FS_CONCURRENCY || 128))

if (limit < 1024) {
  let active = 0
  const queue = []

  const drain = () => {
    while (active < limit && queue.length > 0) {
      const job = queue.shift()
      active += 1
      Promise.resolve()
        .then(job.fn)
        .then(job.resolve, job.reject)
        .finally(() => {
          active -= 1
          drain()
        })
    }
  }

  const schedule = (fn) =>
    new Promise((resolve, reject) => {
      queue.push({ fn, resolve, reject })
      drain()
    })

  // Only wrap read-only calls used by the tracer; avoid wrapping open() so a
  // wrapped readFile can never deadlock waiting on a wrapped open().
  for (const name of ['readFile', 'stat', 'lstat', 'realpath']) {
    const original = fsp[name]
    if (typeof original !== 'function') continue
    fsp[name] = (...args) => schedule(() => original.apply(fsp, args))
  }
}
