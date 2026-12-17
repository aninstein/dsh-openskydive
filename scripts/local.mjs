import { Bridge } from '../src/bridge.mjs'
import { runLocal } from '../src/local.mjs'
import { ready, withModel } from '../src/ollama.mjs'

if (!ready()) {
  console.error('请先用 npm run setup:local 准备模型。')
  process.exitCode = 1
} else {
  const args = process.argv.slice(2)
  const mode = args[0] === '--control' ? 'control' : 'guide'
  if (mode === 'control') args.shift()
  const bridge = new Bridge()
  const stop = new AbortController()
  const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(600000)])
  bridge.closed.then(() => stop.abort())
  process.once('SIGINT', () => stop.abort())
  try {
    const send = request => bridge.send(request, signal)
    console.log(await withModel(signal, api => runLocal(api, send, { goal: args.join(' '), mode }, signal)))
  } catch (err) {
    if (stop.signal.aborted) console.log('已停止')
    else throw err
  } finally {
    await bridge.stop()
  }
}
