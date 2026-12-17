# DSH OpenSkydive

**ChatGPT Skydive 的开源平替 · 面向 macOS 的 Realtime 实时代码与桌面自动化平台**

用一句话改变正在运行的代码。OpenSkydive 把 DeepSeek Harness、本机视觉模型和桌面小助手连在一起。你可以看着图形随代码变化，随时暂停、改口，或接手操作。

[观看 22 秒本机实录](https://github.com/aninstein/dsh-openskydive/raw/refs/heads/main/docs/media/openskydive.mp4)　·　[快速开始](#快速开始)　·　[任务管理](#任务管理)　·　[技术对比](docs/comparison.md)　·　[English](docs/README.en.md)

[![Orbit Lab 实录。Qwen3-VL 点击 9 瓣、青瓷、光带，JavaScript 实时重绘。点击观看原速视频。](docs/media/orbit.gif)](docs/media/openskydive.mp4)

> **试试这句话**　依次点击「9 瓣」「青瓷」「光带」，更新图案。

上图是 2 倍速预览。[原速 MP4](docs/media/openskydive.mp4) 从独立版任务管理页开始，展示三次点击和最终回执。本机 Qwen3-VL 读取示例窗口截图和控件，逐步选择目标。每次点击都会改变 JavaScript 参数，JavaScriptCore 随即重新计算曲线。

[Orbit Lab](examples/OrbitLab) 是随仓库提供的实时代码示例。它只接受自己窗口内的按钮点击，画面中的指针用于展示模型选中的位置。常规桌面模式会移动真实鼠标。项目独立开发，与 OpenAI 无隶属关系，未做与 [Skydive](https://openai.com/index/meet-skydive/) 的同条件速度测试。

## 在 DSH 里使用

点输入框右侧的纸飞机，或键入 `/sky`。Desktop 和本机 Web 使用同一个 React 面板。纸飞机会显示任务状态，点「语音」即可下达普通话指令。DSH 自带的麦克风仍负责聊天听写。

![DSH 桌面版输入框中，纸飞机位于模型选择器左侧](docs/media/dsh-entry.png)

## 快速开始

需要 **macOS 14+、Node.js 22.19+、Xcode Command Line Tools**。推荐 Apple Silicon 和 Node.js 24。录制示例需要 macOS 15+，使用普通桌面功能无需录制视频。

```sh
git clone https://github.com/aninstein/dsh-openskydive.git
cd dsh-openskydive
npm ci
npm run build
npm run assistant
```

上面的命令启动独立版，用于离开 DSH 时使用。第一次使用可在左下角选本机模型并点 **下载模型**，或选 **配置在线 API**。本机默认 4B，含运行程序首次约 3.5 GB。

| 想先试什么 | 怎么做 |
| --- | --- |
| 复现上面的代码演示 | 准备好模型后，在仓库运行 `npm run demo`。需要 macOS 15+ 和屏幕录制权限。 |
| 找到一个按钮 | 打开目标窗口，新建短任务「标出保存按钮」，选「仅指引」。点「直接执行」，在倒计时内切换到目标窗口。 |
| 跟着界面执行多步操作 | 选「长任务」和「允许操作」，填写目标及预期回执。默认连续执行，可勾选「每批确认」。 |
| 接入现有 DSH 模型 | 按下方步骤安装插件，使用 `start`、`act` 或 `flow`。这条路径不需要下载 Qwen。 |

### 安装到 DeepSeek Harness

在仓库根目录运行 `npm pack`，生成内含原生程序的安装包。在 Desktop 插件管理器中选择这个文件，或退出桌面版后执行以下命令。Desktop 和 Web 使用各自的配置，只装你使用的一端即可。

```sh
# Desktop
dsh plugin --profile desktop add "$PWD/dsh-openskydive-0.3.4.tgz"

# Web
dsh plugin --profile web add "$PWD/dsh-openskydive-0.3.4.tgz"
```

重启 DSH，打开新对话，点输入栏的 **纸飞机** 或输入 `/sky`。插件也会注册工具和技能。已有 Spacedive 用户可以复用同版本的模型缓存。[安装细节、参数和常见问题](docs/guide.md)

## 先试一句话

1. 在 DSH 会话输入栏点 **纸飞机**，或直接输入 `/sky` 并回车。面板直接显示在当前 DSH 窗口中。按 Esc 或点 × 关闭，聊天草稿保留。
2. 选 **仅指引**，点 **语音**，允许麦克风和语音识别，说 **「短任务，标出保存按钮」**。普通话转写会实时显示，停顿约 1.6 秒后提交。再点一次取消。若已有草稿或回执，语音会补进草稿，核对后点 **加入队列**。
3. 提交前核对数据去向，提交后在 3 秒内切到目标窗口。需要点击、输入时，先在任务页手动选 **允许操作**。按两下 Esc 可以停止。

也可以说「打开任务管理」「暂停队列」「继续队列」「停止当前任务」。暂停队列只阻止下一项启动。要进入或退出语音输入，点面板里的声波按钮。单条上限 30 秒，音频不落盘。若普通话识别不可用，请检查 macOS 听写语言和隐私权限。

## 常用任务

在纸飞机面板查看运行版本 **v0.3.4**。输入「查看今天的创业板指」，保持预期回执为空，点 **直接执行**。当前为「仅指引」时，点 **允许并执行** 只授权本次快捷操作。快捷操作不弹出 Mac 控制条，不需要视觉模型，也不会把截图发给模型。队列暂停时请先核对排队任务，再点「继续队列」。

在「允许操作」模式下，语音说出查询行情或打开飞书的指令可直接运行。创建文档和启动微信的语音指令会先填入面板，核对后点一次执行。普通视觉任务会留出 3 秒切换目标窗口，之后自动继续。可在控制条暂停、停止或勾选「每批确认」。通过 DSH 工具直接发起的任务和独立助手保留原来的确认流程。

| 任务 | 执行方式和结果 |
| --- | --- |
| 打开飞书 | 通过 macOS 启动，检查目标应用是否到了前台。 |
| 打开飞书创建一个空的飞书文档 | 用本机已登录的 `lark-cli` 用户身份创建一份「未命名文档」，成功后任务列表显示链接。CLI 账号可能与桌面账号不同。结果不明时先查云空间，避免重复创建。 |
| 打开浏览器看下今天的创业板指数 | 打开[东方财富行情页](https://quote.eastmoney.com/zs399006.html)，向腾讯行情查询 399006。仅展示北京时间当天的数据和时间戳，可能有延迟。 |
| 微信文件传输助手消息 | 仅在面板提供可复制的草稿，不搜索联系人、不填入聊天框、不发送。单独要求打开微信时，仅在确认后启动应用。 |

快捷操作使用本机规则匹配完整请求。其他桌面任务仍由选定的模型规划。请勿使用模拟输入操作微信，客户端可能触发安全保护。

## 第一次授权

点纸飞机 → **权限检查**。缺少 Mac 权限时点 **请求授权**，没弹窗就点 **打开设置**。回到面板后点 **重新检查**。只用文字可以跳过麦克风和语音识别。

如果「允许操作」被 DSH 拦截，点 **打开 DSH 设置**，在「自动电脑操作」页面往下滚到 **偏好设置**，开启 **允许请求使用系统鼠标和键盘**。回到原会话点纸飞机，确认「辅助功能」已允许。只想标出位置可选「仅指引」。[查看分步说明](docs/guide.md#第一次授权)

![实录演示，定位偏好设置中的键鼠开关](docs/media/permissions.gif)

## 选择模型

- **本机**　在「本机模型」中切换 Qwen3-VL 2B、4B、8B。✓ 表示已下载。权重分别约 1.9、3.3、6.2 GB，首次另需 Ollama 运行程序。选择会保留到下次启动。命令行可用 `npm run setup:local -- qwen3-vl:2b-instruct` 和 `npm run local -- --model qwen3-vl:2b-instruct 标出保存按钮`。
- **在线**　点 **配置在线 API**，选服务商，确认模型 ID，填入 API Key。可点 **测试连接** 发送一条测试文本，可能计费。点 **保存并使用** 后，新任务才走在线接口。无需下载本地模型。点 **切回本机模型** 即可退出在线模式。
- **数据范围**　在线模式默认仅发送任务、可见文字、控件、应用信息和操作记录。支持图片的模型可单独开启整屏截图。请在提交前隐藏敏感信息。保存时密钥经本机 DSH 插件传给 Mac 钥匙串，任务记录不含密钥。重启助手默认回到本机。切换服务不会改派已入队任务，原配置变化时请新建任务。

| 服务商 | 预设 Base URL | 模型 ID 示例 |
| --- | --- | --- |
| [DeepSeek](https://api-docs.deepseek.com/) | `https://api.deepseek.com` | `deepseek-flash` |
| [智谱 GLM](https://docs.bigmodel.cn/cn/guide/start/quick-start) | `https://open.bigmodel.cn/api/paas/v4` | `glm-5.4` |
| [Google Gemini](https://ai.google.dev/gemini-api/docs/openai) | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-4-hydrogen` |
| [xAI Grok](https://docs.x.ai/developers/quickstart) | `https://api.x.ai/v1` | `grok-4.7` |
| [OpenAI](https://developers.openai.com/api/docs/models/gpt-4.1-mini) | `https://api.openai.com/v1` | `gpt-4.1-mini` |

按账号实际可用模型填写。**自定义兼容接口** 支持 HTTPS、Bearer 密钥和 OpenAI Chat Completions 消息格式，自动补全 `/chat/completions`。只填你信任的地址，修改地址需要重新输入密钥。测试连接只验证文字回复，视觉与桌面动作需要单独测试。在线模式由任务面板选择，DSH 的 `local` 始终在本机运行。

## 任务管理

![DSH 内嵌的任务管理面板，可选语音、长短任务、本机模型和在线 API](docs/media/dsh-tasks.png)

任务面板可搜索、筛选、取消、重试和移除任务。关闭面板后队列继续运行。执行普通视觉任务时，Mac 控制条保留暂停和停止按钮。Desktop、Web 和独立版分别保存队列。

纸飞机使用 [dsh-pet 的状态机](src/pet/PetStateMachine.ts)，跟踪执行、等待、完成和异常。为了减少桌面遮挡，DSH 插件只使用内嵌入口。独立版的浮窗需要手动开启。

| 任务类型 | 单次上限 | 适用场景 |
| --- | --- | --- |
| **短任务** | 4 步，3 分钟 | 指出控件、切换选项、修改一个参数 |
| **长任务** | 24 步，15 分钟 | 跨页面操作、调整多项配置、等待并核对结果 |

同一时间只有一个任务使用桌面。短任务优先，连续执行三个短任务后，等待中的长任务会获得下一次机会。**暂停队列**会阻止下一项启动。要打断当前操作，请使用控制条的「暂停」或「停止」。

每一步都读取新画面。看到预设回执或完成标注后，任务记为已完成。若只有模型口头报告完成，任务会进入「待核对」。重启后未完成的任务不会自动重放。[调度实现](src/tasks.mjs) · [队列测试](tests/tasks.test.mjs)

## Realtime 如何工作

- **本机视觉循环**　[原生助手](native/Service.swift) 用 ScreenCaptureKit、辅助功能和 Vision OCR 观察屏幕。[本机规划器](src/local.mjs) 每次生成一个结构化动作，执行后重新观察。
- **DSH 流式执行**　[流式规划器](src/flow.mjs) 收到一行完整、有效的动作后即可执行。下一批会在新画面上重新定位。单批最多 8 步，一次流式调用最多 16 步。
- **实时代码反馈**　[示例渲染器](examples/OrbitLab/Canvas.swift) 将控件值写入预设 JavaScript 函数并即时绘制结果。可以修改函数，运行演示，对比同一条指令产生的变化。

## 权限与数据

- **先隐藏敏感信息。** 常规桌面模式按需读取整个主屏。屏幕录制权限用于观察，辅助功能权限用于控件和键鼠。首次授权后可能要重启宿主。双按 Esc 或点击停止可以中断，已经执行的操作不会撤销。
- **本机模式**将截图和控件交给本机推理进程。任务页在本地保存任务文字、回执条件和执行进度。任务面板经本机 DSH 插件处理任务文字，不写入聊天草稿。已经发到 DSH 的消息仍由 DSH 处理。
- **DSH 模式**会将可见文字交给当前模型，显式开启图像后还会传递截图。付款、发送、删除、授权及密码输入请手动接管。
- 面板的语音指令使用 [Freefall 的本机语音模块](native/Freefall/OnDeviceSpeech.swift) 和 Apple Speech。仅导入了这个模块。当前支持主屏、文字和单句语音指令。连续语音边说边做、多屏控制和与系统鼠标分离的桌面操作仍未提供。

## 开发与复现

```sh
npm run doctor       # 检查当前启动程序的系统权限
npm test             # 工具、执行边界、任务调度与原生自检
npm run test:model   # 真实本地模型，使用合成画面
npm run record       # 只录制演示窗口，输出到 bin/recording-*
```

[详细使用手册](docs/guide.md) · [三方源码对比与复现方法](docs/comparison.md) · [贡献指南](CONTRIBUTING.md) · [来源及第三方声明](NOTICE.md) · [GPL v3](LICENSE)
