import React,{useState,useEffect,useRef} from 'react'
import {PetStateMachine} from '../src/pet/PetStateMachine'
import {verbs} from '../src/vision.mjs'
import {version as clientVersion} from '../package.json'
import {direct,intent,outcomes,shortcuts} from '../src/intent.mjs'
import {request} from './api'
import {Icon} from './icons'
import {Settings} from './Settings'
import {Permissions,usePermissions} from './Permissions'
import css from './panel.css'

const names={running:'执行中',queued:'等待中',done:'已完成',review:'待核对',cancelled:'已取消',interrupted:'已中断'}
const states={WORKING:'执行中',WAITING_FOR_USER:'队列暂停',SUCCESS:'已完成',ERROR:'请核对',THINKING:'等待中'}
const active=j=>j.state==='running'||j.state==='queued'
const launches=new EventTarget()
// The plugin manager unmounts the conversation. Keep one draft in memory only.
let returning,expiry
function remember(draft){
  clearTimeout(expiry)
  returning=draft
  if(draft)expiry=setTimeout(()=>{returning=undefined},300000)
}
const controls={hold:'暂停队列',cancel:'停止当前任务'}
const empty={jobs:[],models:[],held:false}
const examples=['打开计算器并计算 25 × 16','找到当前窗口的搜索框']

function Receipt({job}){
  const q=job.quote
  if(job.result==='quote'&&q)return <small className="os-result">创业板指 399006 · {q.price} 点（{q.change}%） · 腾讯行情 {q.day} {q.time} 北京时间</small>
  if(job.result==='doc-created'&&job.url)return <small className="os-result"><a href={job.url} target="_blank" rel="noreferrer">查看新建的飞书文档 ↗</a></small>
  if(job.result==='draft')return <small>{outcomes.draft} {intent(job.goal)?.message}</small>
  return outcomes[job.result]?<small>{outcomes[job.result]}</small>:null
}

function Draft({plan}){
  const [copied,mark]=useState('')
  async function copy(){
    try{await navigator.clipboard.writeText(plan.message);mark('已复制')}
    catch{mark('请选中文字复制')}
  }
  return <div className="os-callout os-access-line">
    <div>{plan.message||'请在微信里手动操作。'}<small>只提供文字，插件不会操作微信或发送消息。</small></div>
    {plan.message&&<button onClick={copy}>{copied||'复制草稿'}</button>}
  </div>
}

function useCompanion(data) {
  const [state,change]=useState('IDLE')
  const ref=useRef()
  useEffect(()=>{
    const pet=new PetStateMachine({onChange:change})
    ref.current=pet
    return ()=>pet.dispose()
  },[])
  const last=useRef(new Map())
  useEffect(()=>{
    const pet=ref.current
    const next=new Map()
    const signal=(taskId,type)=>{
      next.set(taskId,type)
      if(last.current.get(taskId)!==type) pet.onEvent({taskId,type,timestamp:Date.now()})
    }
    if(data.held) signal('queue','user_input.required')
    for(const j of data.jobs) {
      if(active(j)) signal(j.id,j.state==='running'?'tool.started':'agent.thinking')
      else if(last.current.has(j.id) && j.state!=='cancelled') signal(j.id,j.state==='done'?'task.completed':'task.failed')
    }
    for(const id of last.current.keys()) if(!next.has(id))pet.removeTask(id)
    last.current=next
  },[data])
  return state
}

function Jobs({data,run,busy}) {
  const [tab,filter]=useState(0)
  const [search,find]=useState('')
  const jobs=[...data.jobs].reverse().filter(j=>(!tab || (tab===1 ? j.kind==='short':tab===2 ? j.kind==='long':!active(j))) &&
    j.goal.toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>Number(active(b))-Number(active(a)))
  return <section className="os-jobs">
    <div className="os-nav">
      {['全部','短任务','长任务','历史'].map((label,i)=><button key={i} aria-pressed={tab===i} onClick={()=>filter(i)}>{label}</button>)}
      <label><Icon name="search" size={15}/><input aria-label="搜索任务" placeholder="搜索任务" value={search} onChange={e=>find(e.target.value)}/></label>
    </div>
    <div className="os-rows">
      {!jobs.length && <div className="os-empty"><Icon name="list" size={25}/>{data.jobs.length?'没有匹配的任务':'还没有任务，试试上面的语音指令或示例。'}</div>}
      {jobs.map(j=><div className="os-job" key={j.id}>
        <Icon name={j.kind==='short'?'bolt':'list'}/>
        <div><strong>{j.goal}</strong><small>{j.kind==='short'?'短任务':'长任务'} · {j.mode==='guide'?'仅指引':'允许操作'} · {j.routine?'本机快捷操作':j.remote?.model || data.models.find(m=>m.id===j.model)?.name} · {j.completed}/{j.limit} 步{j.result?.startsWith('API ') && ' · '+j.result}</small>{j.actions?.length>0&&<small>已执行 · {j.actions.map(a=>verbs[a]).join(' → ')}</small>}<Receipt job={j}/></div>
        <span data-state={j.state}>{names[j.state]}</span>
        {active(j)?<button disabled={busy} onClick={()=>run('cancel',{id:j.id})}>取消</button>:
          <><button disabled={busy} aria-label="重试" title="按原配置重试" onClick={()=>run('retry',{id:j.id})}><Icon name="retry"/></button>
          <button disabled={busy} aria-label="移除记录" onClick={()=>run('remove',{id:j.id})}><Icon name="trash"/></button></>}
      </div>)}
    </div>
  </section>
}

function Launcher({sessionId,navigate}) {
  const [visible,show]=useState(false)
  const [permissions,inspect]=useState(false),[voiceError,voiceWarn]=useState('')
  const accessInfo=usePermissions(visible)
  const os=accessInfo.status
  const [data,refresh]=useState(empty)
  const [goal,setGoal]=useState(''), [until,receipt]=useState('')
  const [kind,length]=useState('long'), [mode,access]=useState('control')
  const [shortcut,choose]=useState()
  const [remote,online]=useState(null), [settings,configure]=useState(false)
  const [busy,wait]=useState(false), [error,warn]=useState('')
  const [listening,record]=useState(false)
  const dialog=useRef(), editor=useRef(), revision=useRef(0), voice=useRef(0)
  const model=data.models.find(m=>m.id===data.model)
  const suggestion=intent(goal)
  const manual=['draft','manual'].includes(suggestion?.routine)
  const plan=direct({goal,mode,until,shortcut})
  const mismatched=data.model && data.version!==clientVersion
  const ready=!!(remote||model?.ready||plan)
  const pet=useCompanion(data)
  const blocked=data.blocked && mode==='control'
  const needsAccess=!plan && os && os.accessibility!=='allowed' && (mode==='control'||os.screen!=='allowed')
  const detail=settings||permissions
  const working=data.jobs.some(active)
  function open(){
    if(returning && returning.sessionId===sessionId){
      setGoal(returning.goal);receipt(returning.until);access(returning.mode)
      length(returning.kind);online(returning.remote);choose(returning.shortcut)
      remember()
    }
    show(true);warn('')
  }
  function stopVoice(){
    voice.current++
    record(false)
    request('silence',{},true).catch(()=>{})
  }
  function close(){
    if(listening)stopVoice()
    back()
    show(false)
  }
  function back(){
    configure(false);inspect(false);voiceWarn('')
  }
  function openDSH(){
    remember({sessionId,goal,until,mode,kind,remote,shortcut})
    try { if(navigate()){close();return} } catch {}
    remember()
    inspect(true)
  }
  useEffect(()=>{
    const launch=e=>{if(!e.detail || e.detail===sessionId)open()}
    launches.addEventListener('open',launch)
    return ()=>launches.removeEventListener('open',launch)
  },[sessionId])
  useEffect(()=>{
    if(visible)dialog.current.showModal()
    else dialog.current?.close()
  },[visible])
  useEffect(()=>{
    if(!visible)return
    dialog.current.scrollTop=0
    if(detail)dialog.current.querySelector('header button')?.focus()
    else editor.current?.focus()
  },[visible,detail])
  useEffect(()=>{
    if(!listening)return
    const cancel=()=>{if(document.hidden)stopVoice()}
    document.addEventListener('visibilitychange',cancel)
    return ()=>{document.removeEventListener('visibilitychange',cancel);if(voice.current%2===1)stopVoice()}
  },[listening])
  useEffect(()=>{
    let live=true,timer
    async function tick(){
      const generation=revision.current
      try {
        if(visible||working || data.preparing) {
          const next=await request('state')
          if(live && generation===revision.current)refresh(next)
        }else if(!document.hidden){
          const reply=await request('ping',{sessionId})
          if(live && reply.open)open()
          if(live && reply.active)refresh(await request('state'))
        }
      }catch(e){if(live&&visible)warn(e.message)}
      if(live)timer=setTimeout(tick,listening?240:working||data.preparing?950:3500)
    }
    tick()
    return ()=>{live=false;clearTimeout(timer)}
  },[visible,working,listening,sessionId,!!data.preparing])
  async function run(op,fields={}) {
    if(busy)return false
    wait(true);warn('');revision.current++
    try{
      const next=await request(op,fields)
      revision.current++
      refresh(next)
      return true
    }catch(e){warn(e.message);return false}finally{wait(false)}
  }
  async function add(text=goal,type=kind){
    if(!text.trim()||blocked||manual||mismatched||!ready)return
    if(await run('add',{goal:text,kind:type,mode,shortcut,until:mode==='control'?until:'',model:data.model,remote})){
      setGoal('');receipt('');choose(undefined)
      if(!data.held&&!working)close()
    }
  }
  async function listen(){
    if(listening){stopVoice();return}
    const id=++voice.current
    warn('');record(true)
    try{
      const heard=await request('listen')
      if(id!==voice.current)return
      if(heard.problem){
        if(heard.problem.includes('隐私与安全性')){
          voiceWarn(heard.problem);inspect(true);accessInfo.check()
        }else warn(heard.problem)
        return
      }
      if(heard.action==='pause'||heard.action==='resume')await run('hold',{held:heard.action==='pause'})
      if(heard.action==='stop'){
        const job=data.jobs.find(j=>j.state==='running')
        if(job)await run('cancel',{id:job.id})
      }
      if(heard.action==='add'){
        if(heard.kind)length(heard.kind)
        choose(undefined)
        setGoal([goal,heard.goal].filter(Boolean).join(' '))
        const spoken=intent(heard.goal)
        if(!goal&&!until&&!blocked&&!spoken&&ready){
          await add(heard.goal,heard.kind||kind)
        }
      }
    }catch(e){if(id===voice.current)warn(e.message)}
    finally{if(id===voice.current){voice.current++;record(false)}}
  }
  const label='OpenSkydive · '+(states[pet]||'任务管理')
  return <>
    <button type="button" title={label+' (/sky)'} aria-label={label} aria-haspopup="dialog" aria-expanded={visible}
      className="os-launch" data-status={pet} onClick={open}><Icon name="paperPlane" size={22}/></button>
    <dialog ref={dialog} className="os-panel" aria-label="OpenSkydive 任务管理" onCancel={e=>{e.preventDefault();close()}}
      onKeyDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();if(e.target===dialog.current)close()}}>
      {visible && <div className="os-body">
        <header>
          {detail?<button aria-label="返回任务管理" onClick={back}><Icon name="back"/></button>:<span className="os-brand"><Icon name="paperPlane" size={23}/></span>}
          <h2>{permissions?'权限检查':settings?'在线模型':<>OpenSkydive <small className="os-version">v{data.version||clientVersion}</small></>}</h2>
          {!detail && <button className="os-hold" disabled={busy||listening} onClick={()=>run('hold',{held:!data.held})}>
            <Icon name={data.held?'play':'pause'} size={15}/>{data.held?'继续队列':controls.hold}</button>}
          <button aria-label="关闭面板" onClick={close}><Icon name="close" size={20}/></button>
        </header>
        {permissions ? <Permissions access={accessInfo} blocked={data.blocked} openDSH={navigate?openDSH:null} voiceError={voiceError}/>:
         settings ? <Settings current={remote} select={value=>{online(value);configure(false)}}/>:<>
          {mismatched&&<p role="alert">界面和运行中的插件版本不一致，请完全退出并重启 DSH。</p>}
          <section className="os-compose">
            <textarea ref={editor} maxLength={1500} value={listening?data.partial||'请说话，停顿后提交…':goal} readOnly={listening||busy}
              aria-label="任务目标" placeholder="输入任务，或点语音说出你想完成的事" onChange={e=>{choose(undefined);setGoal(e.target.value)}}/>
            {!shortcut&&mode==='control'&&<input className="os-until" aria-label="预期回执" placeholder="可选回执 · 完成后才会出现的文字" maxLength={160} value={until} onChange={e=>receipt(e.target.value)}/>}
            <footer>
              <select aria-label="任务长度" disabled={listening} value={kind} onChange={e=>length(e.target.value)}>
                <option value="short">短任务 · 4 步</option><option value="long">长任务 · 24 步</option>
              </select>
              <select aria-label="操作权限" disabled={listening||!!shortcut} value={mode} onChange={e=>access(e.target.value)}>
                <option value="guide">仅指引</option><option value="control">允许操作</option>
              </select>
              <span style={{flex:1}}/>
              <button disabled={busy||!!shortcut} className={listening?'os-danger':''} onClick={listen} title="本机普通话识别，停顿约 1.6 秒后提交"><Icon name="wave"/>{listening?'取消收音':'语音'}</button>
              {manual?null:!ready&&model?<button className="os-primary" disabled={!!data.preparing||busy||listening} onClick={()=>run('prepare',{id:model.id})}>{data.preparing||'下载 '+model.size}</button>:
                <button className="os-primary" disabled={!goal.trim()||busy||!ready||blocked||listening||!!mismatched} onClick={()=>add()}>
                  <Icon name={data.held||working?'plus':'play'}/>{data.held||working?'加入队列':'直接执行'}</button>}
            </footer>
          </section>
          <div className="os-model">
            {remote?<><span>{remote.provider} · {remote.model}</span><button disabled={listening} onClick={()=>online(null)}>切回本机</button></>:
              <label>本机模型<select aria-label="本机模型" value={data.model||''} disabled={busy||!!data.preparing||listening} onChange={e=>run('select',{id:e.target.value})}>
                {data.models.map(m=><option key={m.id} value={m.id}>{m.name}{m.ready?'  ✓':''}</option>)}
              </select></label>}
            <button className="os-permissions" disabled={busy||listening} onClick={()=>inspect(true)}>权限检查</button>
            <button disabled={busy||listening} onClick={()=>configure(true)}><Icon name="gear"/>配置在线 API</button>
          </div>
          {manual&&<Draft key={goal} plan={suggestion}/>}
          {shortcut&&<p>快捷工具 · {shortcut==='document'?'使用飞书 CLI 当前账号创建空白文档':'打开东方财富并查询腾讯行情'}。不会调用模型。<button onClick={()=>{choose(undefined);setGoal('')}}>返回视觉规划</button></p>}
          {!manual&&(blocked||needsAccess)&&<div className="os-callout os-access-line" role="status">
            <div>{blocked?'DSH 尚未允许请求键鼠控制':mode==='control'?'点击和输入需要 Mac 辅助功能权限':'请允许屏幕录制或辅助功能，才能定位控件'}
              {blocked&&<small>请在「自动电脑操作」的偏好设置中开启键鼠请求。</small>}</div>
            {blocked&&navigate&&<button disabled={listening} onClick={openDSH}>打开 DSH 设置</button>}
            <button className="os-primary" disabled={listening} onClick={()=>inspect(true)}>{blocked?'看演示':'去授权'}</button>
          </div>}
          {data.held&&<p className="os-note">队列已暂停。准备好后点右上角「继续队列」。</p>}
          {(error||data.problem)&&<p role="alert">{error||data.problem}</p>}
          {!goal && !listening && <div className="os-examples">{examples.map(text=><button key={text} onClick={()=>{setGoal(text);editor.current.focus()}}>{text}</button>)}</div>}
          <Jobs data={data} run={run} busy={busy}/>
          {!goal&&!listening&&<details className="os-tools"><summary>快捷工具 · 不使用模型</summary>
            {Object.entries(shortcuts).map(([key,title])=><button key={key} onClick={()=>{choose(key);setGoal(title);receipt('');access('control')}}>{title}</button>)}
          </details>}
          {!plan&&<p className="os-note">视觉规划 · {remote?'在线发送任务和屏幕文字'+(remote.images?'及整屏截图':''):'屏幕内容留在本机'} · 开始前有 3 秒切到目标窗口。双按 Esc 停止。</p>}
        </>}
      </div>}
    </dialog>
  </>
}

export const inject=['slots']
export function apply(ctx){
  ctx.effect(()=>{
    const style=document.createElement('style')
    style.textContent=css
    document.head.append(style)
    return ()=>style.remove()
  })
  ctx.on('command/executed',(id,name,result)=>{
    if(name==='sky'&&result.kind==='success')launches.dispatchEvent(new CustomEvent('open',{detail:id}))
  })
  ctx.slots.inject('conversation.input.right',()=>ctx.slots.register({
    name:'conversation.input.right',id:'openskydive-plane',order:8,
    inject:sessionId=>{
      const nav=ctx.get?.('pluginNavigation')
      return {sessionId,navigate:nav?.openItem ? ()=>nav.openItem('ui-cua')!==false : null}
    }
  },Launcher))
}
