// Match complete user requests only. Never take launch targets or commands from a screen.
const apps = new Map(Object.entries({
  '微信':'wechat',wechat:'wechat','飞书':'lark',lark:'lark','浏览器':'browser',
  '谷歌浏览器':'chrome',chrome:'chrome',safari:'safari','计算器':'calculator','访达':'finder',
  '备忘录':'notes','日历':'calendar','邮件':'mail'
}))

export function intent(goal) {
  if(typeof goal!=='string'||goal.length>1500||/[\r\n\u0000-\u001f]/.test(goal))return
  const input=goal.trim().replace(/^(?:麻烦|请)?(?:你)?(?:帮我|给我|替我)?\s*/u,'')
  const text=input.replace(/[，,。！!？?\s]+$/u,'').replace(/[，,\s]/gu,'').toLowerCase()
  const launch=text.match(/^(?:打开|启动|切换到|进入)(.+?)(?:应用|客户端|app)?$/u)
  if(launch && apps.has(launch[1]))return {routine:apps.get(launch[1])}
  if(/^(?:(?:打开|启动|进入|在|用)飞书(?:然后|并|里|中)?)?(?:新建|创建|建)(?:一个|一份|个|一篇)?(?:空白|空)的?(?:飞书)?(?:云)?文档$/u.test(text)
      && text.includes('飞书'))return {routine:'document'}
  if(/^(?:(?:打开|启动|用|在)浏览器(?:然后|并|里|中)?)?(?:看一下|看下|看看|查看|查一下|查下|查查|查询|打开|搜索)?(?:今天|今日|最新|实时)?的?(?:创业板指(?:数)?|399006)(?:行情|走势|是多少|多少点)?$/u.test(text))
    return {routine:'chinext'}
  const file=input.match(/^(?:(?:打开|启动|用|在)\s*(?:微信|WeChat)\s*[，,]?\s*(?:然后|并|里|中)?)?\s*(?:给|向)\s*(?:微信)?文件(?:传输)?助手\s*(?:发送|发|说)(?:一条消息|一条信息|一句话|一句|一条|消息)?[：:，,\s]*(.+)$/iu)
  if(file) {
    const message=file[1].trim().replace(/^“(.+)”$|^「(.+)」$|^"(.+)"$/u,'$1$2$3')
    if(message && message.length<=120)return {routine:'draft',message}
  }
  if(/微信|wechat|文件(?:传输)?助手/iu.test(input))return {routine:'manual'}
}

export function direct(job){
  const plan=intent(job.goal)
  if(['draft','manual'].includes(plan?.routine))return plan
  if(job.mode==='control' && (!job.until || (typeof job.until==='string' && !job.until.trim())))return plan
}

export const outcomes={
  opened:'已打开应用', 'page-opened':'行情页已打开，未取得当日数据，请查看页面时间',
  'app-missing':'未找到应用，请确认已安装', 'open-failed':'未能激活目标窗口，检查登录状态或应用是否在其他桌面',
  'manual':'请在微信里手动操作。插件不会点击或输入。',
  'draft':'请复制草稿，在微信文件传输助手内手动粘贴并发送。',
  'desktop-busy':'已有任务占用桌面，请先结束当前操作',
  'doc-created':'已创建空白飞书文档', 'doc-unknown':'未能确认创建结果，请先检查飞书云空间，避免重复创建',
  'lark-login':'请先登录 lark-cli 并授予文档创建权限，再重试',
  'lark-missing':'未找到 lark-cli，请先安装并登录飞书 CLI',
  'need-access':'请在权限检查中开启辅助功能和屏幕录制，再重试',
  'input-blocked':'请在 DSH 自动电脑操作的偏好设置中允许键鼠请求',
  'target-missing':'未能唯一定位目标，请展开目标窗口后重试',
  'focus-changed':'前台窗口已切换，已停止操作', 'no-screen':'没有读到画面，请检查屏幕录制权限',
  'model-reports-done':'模型认为已完成，请核对实际结果', 'step-limit':'已用完步数，可改用长任务',
  'repeat-blocked':'检测到重复动作，已停止', blocked:'模型无法确定下一步，请补充目标',
  'stopped-or-failed':'任务停止或规划失败，请检查控制条和模型',
  'online-failed':'在线请求失败，请检查 API 配置', timeout:'超时，请确认已在控制条点开始',
  interrupted:'操作中断，请核对当前窗口',restarted:'上次退出时中断，未自动重放',
  unverified:'未匹配预期回执', 'user-stopped':'控制条已关闭，未自动重试'
}
