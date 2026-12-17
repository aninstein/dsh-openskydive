import { prepare } from '../src/ollama.mjs'
let last = ''
console.log('正在准备本地 Ollama 和 Qwen3-VL，首次下载约 3.5 GB…')
console.log(await prepare(AbortSignal.timeout(3600000), update => {
  const percent = update.total ? Math.floor(100 * update.completed / update.total) + '%' : ''
  const status = update.status + ' ' + percent
  if (status !== last) console.log(status)
  last = status
}))
