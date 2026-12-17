import test from 'node:test'
import assert from 'node:assert/strict'
import { runLocal } from '../src/local.mjs'
import { lines } from '../src/ollama.mjs'
import { batches } from '../src/flow.mjs'

const signal=AbortSignal.timeout(10000)
const api = step => async () => new Response(JSON.stringify({message:{content:JSON.stringify(step)},done:true}))
const state = {mode:'guide',frame:'frame',jpeg:'secret-image',ocr:[{text:'private',at:[42,58]}]}
test('local model keeps screen data out of results and resolves labels on-device',async()=>{
  const commands=[]
  const res=await runLocal(api({kind:'mark',target:'private',x:0,y:1}),async req=>{
    commands.push(req)
    return {...state,completed:1}
  },{goal:'mark',mode:'guide'},signal)
  assert.equal(res.status,'marked')
  assert.deepEqual(commands[1].actions,[{kind:'mark',x:42,y:58}])
  assert.doesNotMatch(JSON.stringify(res),/private|secret-image/)
})
test('an ambiguous or invalid model action never dispatches in guide mode',async()=>{
  let calls=0
  const res=await runLocal(api({kind:'click',target:'private'}),async()=>{calls++;return state},{mode:'guide'},signal)
  assert.equal(calls,1)
  assert.equal(res.completed,0)
})
test('duplicate model input is blocked before replay',async()=>{
  const res=await runLocal(api({kind:'click',target:'private'}),async()=>({...state,mode:'control',completed:1}),{mode:'control'},signal)
  assert.equal(res.status,'repeat-blocked')
  assert.equal(res.completed,1)
})
test('until checks actual returned screen text',async()=>{
  let calls=0
  const res=await runLocal(api({kind:'click',target:'private'}),async()=>({...state,mode:'control',completed:1,
    controls:++calls===2?[{text:'已完成'}]:[]}),{mode:'control',until:'已完成'},signal)
  assert.equal(res.status,'matched')
})
test('streaming UTF-8 response tolerates split Chinese characters',async()=>{
  const bytes=new TextEncoder().encode('{"a":"你好"}\n{"b":1}')
  const stream=new ReadableStream({start(c){for(const b of bytes)c.enqueue(Uint8Array.of(b));c.close()}})
  assert.deepEqual(await Array.fromAsync(lines(new Response(stream))),[{a:'你好'},{b:1}])
})
test('streamed text without a clean finish cannot dispatch a partial line',async()=>{
  await assert.rejects(Array.fromAsync(batches([{type:'text-delta',text:'[{"kind":"key","key":"a"}]'}],signal)))
  await assert.rejects(Array.fromAsync(batches([{type:'text-delta',text:'[{"kind":"click","x":10,"y":10}]\n'}],signal)))
})
