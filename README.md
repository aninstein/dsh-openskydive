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
dsh plugin --profile desktop add "$PWD/dsh-openskydive-0.4.1.tgz"

# Web
dsh plugin --profile web add "$PWD/dsh-openskydive-0.4.1.tgz"
```

重启 DSH，打开新对话，点输入栏的 **纸飞机** 或输入 `/sky`。插件也会注册工具和技能。已有 Spacedive 用户可以复用同版本的模型缓存。[安装细节、参数和常见问题](docs/guide.md)

## 先试一句话

1. 在 DSH 会话输入栏点 **纸飞机**，或直接输入 `/sky` 并回车。面板直接显示在当前 DSH 窗口中。按 Esc 或点 × 关闭，聊天草稿保留。
2. 选 **仅指引**，点 **语音**，允许麦克风和语音识别，说 **「短任务，标出保存按钮」**。普通话转写会实时显示，停顿约 1.6 秒后提交。再点一次取消。若已有草稿或回执，语音会补进草稿，核对后点 **直接执行**。
3. 提交前核对数据去向，提交后在 3 秒内切到目标窗口。若只需标注，请选 **仅指引**。按两下 Esc 可以停止。

也可以说「打开任务管理」「暂停队列」「继续队列」「停止当前任务」。暂停队列只阻止下一项启动。要进入或退出语音输入，点面板里的声波按钮。单条上限 30 秒，音频不落盘。若普通话识别不可用，请检查 macOS 听写语言和隐私权限。

## 看屏执行与运行小窗

**v0.4.1** 的纸飞机面板默认选中「允许操作」和「长任务」。输入或说出目标后，模型从当前画面选择一个动作。每次操作后，插件重新读取屏幕，把已执行的动作、应用变化和新增文字交给模型。找不到目标或尝试重复输入时会重新观察，仍无法判断就停止。短任务最多 4 步，长任务最多 24 步。

<img src="docs/media/running-task.png" width="392" alt="运行小窗实测截图，显示任务、模型、上一步动作及进度">

运行小窗会随任务出现，显示任务目标、执行阶段和步数。规划下一步时会保留上一步操作和已识别的目标名称。可拖动、暂停纠正或停止。设置按钮可展开速度和「每批确认」。面板里的任务记录会列出已执行的动作类型。模型认为完成时，简短反馈只在小窗显示。要验证结果，可填写操作后才会出现的「预期回执」。退出或锁屏后中断的任务不会自动重放。

- **普通任务**　例如打开应用或在当前页面查找信息，都由模型根据新画面逐步规划。应用名来自本机安装信息。结果受模型能力、权限、目标窗口和步数限制。
- **快捷工具**　单独选择「飞书 · 新建空白文档」或「行情 · 创业板指」才调用固定功能。前者使用本机已登录的 `lark-cli` 用户账号，后者打开东方财富并查询腾讯行情。直接输入同样的话仍走视觉规划。
- **手动操作**　微信只提供可复制草稿。涉及登录、授权、发送、付款、删除等敏感步骤请亲自处理。请全程看护，双按 Esc 停止。

### 验证模型有没有看图

运行 `npm run test:vision`。练习窗口每轮随机生成一个英文目标和三个乱序按钮。目标只出现在图片里，模型根据截图选择同名单词，真实的 AppKit 按钮处理点击。三轮都正确且出现新回执才通过。这个测试在离屏视图中进行，不操作个人桌面。

**亲自试一次**　在仓库运行 `npm run practice` 打开本机练习窗口。回到 DSH 的纸飞机面板，输入「逐轮看屏幕，点击与 Select 后面英文单词同名的按钮，完成三轮」，预期回执填 `Round complete`。选择「允许操作」，点击「直接执行」，在倒计时内切回练习窗口。这里会移动真实鼠标。练习窗口只负责出题和核对按钮，不产生点击。关闭窗口后再次运行可重新出题。

[查看跨应用实测回放](https://github.com/aninstein/dsh-openskydive/raw/refs/heads/main/docs/media/visual-practice.mp4)　这次通过 DSH Web 面板提交任务，使用本机 Qwen3-VL 4B。模型从另一个测试窗口切到已启动的 LiveWord 测试应用，完成三轮后匹配到回执。视频把练习窗口和进度小窗的定时截图并排展示，已裁去无关区域。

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

纸飞机使用 [dsh-pet 的状态机](src/pet/PetStateMachine.ts)，跟踪执行、等待、完成和异常。任务管理内嵌在 DSH，只有执行时才显示运行小窗。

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
npm run test:vision  # 随机三轮视觉操作
npm run test:model   # 真实本地模型，使用合成画面
npm run record       # 只录制演示窗口，输出到 bin/recording-*
```

[详细使用手册](docs/guide.md) · [三方源码对比与复现方法](docs/comparison.md) · [贡献指南](CONTRIBUTING.md) · [来源及第三方声明](NOTICE.md) · [GPL v3](LICENSE)
