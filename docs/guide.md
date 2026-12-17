# OpenSkydive for DeepSeek Harness

在 Mac 上用文字或语音指路、标注、操作应用。插件内含 macOS 原生助手、DSH 工具和技能、浏览器语音输入组件。可以让本机 Qwen3-VL 观察主屏并逐步操作，也可以让当前 DSH 模型读取控件、执行一批操作并核对结果。

## 安装

需要 macOS 14 或更新版本、已初始化的 DeepSeek Harness。推荐 Apple Silicon。发行包内含 arm64 和 x86_64 通用程序，已在 Apple Silicon 测试。OpenSkydive 0.1.0 在桌面内置的 DSH 0.2.1-rc.5 CLI 的隔离 Web 配置中通过安装、工具注册、打开和唤回助手测试。只在需要本机规划时下载 Ollama 和模型。

在 Desktop 的第三方插件管理器中选择 `dsh-openskydive-0.1.0.tgz`。也可以在安装包所在目录执行下列命令之一。Desktop 用户先用 ⌘Q 完全退出应用。

```sh
# Desktop，使用应用自带的 CLI
"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" plugin --profile desktop add "$PWD/dsh-openskydive-0.1.0.tgz"

# Web
dsh plugin --profile web add "$PWD/dsh-openskydive-0.1.0.tgz"
```

重启对应的 DSH，在新会话里说「用 OpenSkydive 检查权限和本地模型状态」。如果只拿到了 Git 源码，先按下方开发步骤打包。直接从未构建的 Git 目录安装会缺少原生程序。

### 第一次使用

1. 如 `localReady` 为 false，告诉 DSH「调用 openskydive 的 prepare，允许下载约 3.5 GB 的本地模型和运行程序」。下载超时可重试，或在仓库目录执行 `npm run setup:local`。已准备好则跳过。
2. 说「用 OpenSkydive 本地指引模式，标出当前窗口的关闭按钮，不要点击」。把目标窗口放在主屏前台，隐藏敏感内容，在浮窗点「开始」。首次使用按 macOS 提示为实际启动程序授权屏幕录制、辅助功能，需要时退出并重开对应宿主。不同宿主的权限可能不同。
3. 试用控制模式，例如「用 OpenSkydive 本地控制打开计算器，输入 37 + 5 并核对答案」。默认每批确认，核对操作后点「执行」。可以拖动控制条、调整速度，或选择「暂停」后输入新要求并回车。点击「停止」或快速按两次 Esc 可结束原生操作。全局按键监听需要系统权限，停止不会撤销已完成的输入。
4. 要把具体任务留在本机，可以说「用 openskydive 的 local 打开本机指引面板，不传 goal，我在面板输入」。在面板文本框输入或使用 macOS 听写，切到目标窗口后开始。需要操作时明确指定 control。

## 运行方式和数据范围

| 方式 | 观察和规划 | DSH 获得的内容 |
| --- | --- | --- |
| `local` | 插件按需启动私有 Ollama 进程，在随机的 127.0.0.1 端口运行 `qwen3-vl:4b-instruct`。每次读取新画面后生成一个结构化动作，默认最多 8 步，可选 1–12 步。结束时关闭服务。 | 工具仅返回固定状态、完成步数、模型名。你在 DSH 输入的任务、工具参数仍由 DSH 处理。本地失败不会自动切换到远端规划。 |
| `start`、`act`、`observe`、`watch`、`flow` | 当前 DSH 模型使用辅助功能和中英文 OCR。流式规划 `flow` 会额外调用当前模型，按完整 JSON 行逐批处理。 | 屏幕文字、控件和面板纠正内容进入 DSH 会话，可能发送给模型并留在日志。仅当 start 选择 image 且模型支持时才附加主屏截图，截图由 DSH 附件服务保存。 |
| DSH 语音按钮 | 支持 Web Speech 和对应 DSH 输入接口的浏览器提供听写、音量显示和取消，识别结果写入草稿，由用户发送。 | 浏览器可能把音频发到语音服务。桌面端可使用 DSH 自带语音或系统听写。系统听写的数据处理取决于系统设置。 |

插件按需截取**整个主显示器**，其他应用也可能可见。控件读取限于前台窗口，部分应用不提供辅助功能信息。密码框检测依赖系统标记，无法保证屏幕敏感内容被遮挡。避免在未受信任的远程 DSH 会话中启用。付款、发送、删除、授权和敏感输入请自行接管。助手会移动真实鼠标，无法后台隔离操作。关闭「每批确认」后动作可连续执行，请全程看护。

本地模型与 Ollama 存在 `~/Library/Caches/dsh-openskydive`，若机器已安装同版 Spacedive 运行时，则复用 `~/Library/Caches/dsh-spacedive`，请勿在其他插件仍需要该目录时删除它。初次准备占用约 3.7 GiB。程序包按 SHA-256 校验，模型由 Ollama 拉取和校验。无需另装 Freefall、Ollama App 或常驻服务。卸载插件后缓存保留，可在退出助手后通过 Finder 移除该目录。

## 工具接口

`openskydive` 的 `op` 支持以下调用。默认 `mode: "guide"` 只允许标注和等待，实际操作需在开始时指定 `control`。以下分行示例里的 frame 须替换为上次返回的值。

```jsonl
{"op":"status"}
{"op":"local","mode":"guide","goal":"圈出保存按钮"}
{"op":"start","mode":"control","goal":"在测试表单中填写标题，不提交"}
{"op":"act","frame":"上次返回的 frame","actions":[{"kind":"click","target":"标题"},{"kind":"type","text":"样例"}]}
{"op":"watch","until":"样例"}
{"op":"stop"}
```

- `act` 每批 1–8 步，坐标以返回画面左上角为原点。支持 click、doubleClick、rightClick、move、drag、scroll、type、key、open、mark、wait。可用唯一的 `target` 名称代替 x、y。拖动终点用 toX、toY，滚动 dy 向下为正。open 的 text 为应用 Bundle ID，key 使用小写美式键名和可选 modifiers 数组（cmd、ctrl、alt、shift）。
- `flow` 需要已开始的 DSH 会话及最新 frame，复用原任务，通过当前 DSH 模型流式执行最多 16 个动作。只接受有明确文字标签的指针目标。遇到歧义、跨应用、重复计划或用户干预时停下核对。可通过 `until` 指定预期回执。
- `observe` 刷新画面，`ocr:false` 可以跳过 OCR。`watch` 按文字片段匹配，默认等待约 10 秒。每帧仅供一次操作，超过 90 秒、窗口或应用切换后需重新观察。空闲 180 秒后原生助手退出。
- `completed` 表示已派发的步数，`matched` 表示观察到了指定文字。两者都不能证明业务已经完成。中断后请先检查现场，避免重复提交。`model-reports-done` 仅为模型判断。

## 开发与验证

源码构建需要 Node.js 22.19+、macOS 和 Xcode Command Line Tools。执行时遵守所用 DSH 版本的 Node 要求。

```sh
npm run build
npm run doctor
npm test
npm run setup:local
npm run test:model
npm pack
```

也可在仓库直接运行 `npm run local` 打开指引面板，或运行 `npm run local -- --control` 打开控制面板。此入口直接调用本机程序，不经过 DSH。

测试覆盖工具注册、权限和会话隔离、流式分批、取消、语音组件加载、本机面板状态、OCR 与坐标转换。真模型测试脚本使用合成控件和合成画面，检查控件定位、应用启动计划和纯图片定位，不对用户应用派发输入。前身 Spacedive 已用 0.1.1-rc.2、桌面内置 0.2.1-rc.5、0.3.0-rc.3 的 CLI 在隔离 Web profile 安装并读取工具状态。未验证真实麦克风、任意应用的完整键鼠任务和速度对比。当前实现不提供连续语音边说边做、独立系统光标或多屏控制。

## 来源

- [nafisfaysal/OpenSkydive](https://github.com/nafisfaysal/OpenSkydive) 提供了原生桌面交互方面的参考。[源码对比](comparison.md) 记录具体差异和验证范围。

- [OpenAI Skydive](https://openai.com/index/meet-skydive/) 提供交互参考。本项目独立实现，不包含 OpenAI 模型和服务。
- [dsh-skydive](https://github.com/howtomakeaname/dsh-skydive) 提供批处理与流式操作的设计参考。本仓库没有复制其受非商业限制的源码。
- [Freefall 本地模型选择](https://github.com/walidboulanouar/freefall/blob/8fc22dd0255aebf05d1aa777dd2920ebdcdd472a/src/freefall/first_model.py) 提供模型选型参考。运行时使用 [Ollama](https://github.com/ollama/ollama/releases/tag/v0.40.23) 与 [Qwen3-VL](https://ollama.com/library/qwen3-vl:4b-instruct)，它们适用各自的许可。
- 内嵌并适配 [dsh-speech-input](https://github.com/liznee/dsh-speech-input) v0.2.3，见 [MIT 许可](../src/voice/LICENSE) 和 [来源说明](../src/voice/NOTICE)。

## 桌面助手和任务记录

通过 DSH 调用 `{"op":"assistant"}` 或在源码目录执行 `npm run assistant`。再次打开会唤起已有管理页。任务从页面添加，无需把任务文字发到 DSH。短任务最多 4 步、3 分钟，长任务最多 24 步、15 分钟。时间从出队开始计算，包括等待授权和模型加载。单独使用工具的 `local` 和 `flow` 遵循各自的步数限制。

任务文字、模式、回执条件、进度和状态保存在 `~/Library/Application Support/dsh-openskydive/tasks.json`，按当前系统用户隔离。文件为明文，权限为 0600。任务记录不保存截图、OCR 结果或模型原始输出。不要在任务中写入机密。要清除一条历史，在管理页点击对应行的垃圾桶。

关闭管理页会保留浮窗。点「退出桌面助手」结束助手。若有未完成的任务，重新打开后先检查现场，再手动重试。队列暂停只影响后续任务。运行中的任务可以在原生控制条暂停和修改指令。重试会创建一条新任务，已经执行的步骤可能被再次执行。

## 安装排查

- 找不到工具时，核对 Desktop 和 Web 的安装目标，在插件页确认 `dsh-openskydive` 已启用，并开启新对话。
- 遇到 `ERR_PNPM_UNEXPECTED_STORE` 时，使用与现有配置相同主版本的 pnpm 和 DSH CLI。无需清空已有插件或全局切换存储目录。
- `npm run doctor` 反映当前启动环境的权限。终端和 Desktop 的权限可能不同。
- 模型准备期间请保持网络连接，等下载和校验结束再创建任务。使用 Apple Silicon 测试过本机推理，Intel 运行时兼容性未经验证。

## 录制

`npm run record` 在独立测试构建中启动真实队列和本机模型，通过 macOS ScreenCaptureKit 分别录制任务管理页、浮窗和 Orbit Lab。三路视频位于命令打印的本地目录中。录制只选择当前示例进程自己的窗口，关闭系统声音和麦克风。演示中预设任务内容和验收条件，模型根据每次观察决定点击哪一个控件。示例不会向其他应用注入键鼠事件。
