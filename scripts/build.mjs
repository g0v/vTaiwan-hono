import { spawnSync } from 'node:child_process'

const result = spawnSync('vp run build:css && vp build -c vite.client.config.mts && vp build', {
  env: { ...process.env, VITE_BUILD_ID: String(Math.floor(Date.now() / 1000)) },
  shell: true,
  stdio: 'inherit',
})

if (result.error) console.error(result.error)
process.exitCode = result.status ?? 1
