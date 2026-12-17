import SwiftUI
import Darwin

private let lime = Color(red:0.71, green:0.98, blue:0.46)
private let page = Color(red:0.066, green:0.086, blue:0.126)
private let rail = Color(red:0.092, green:0.114, blue:0.162)
private let faded = Color(red:0.66, green:0.70, blue:0.77)
private let rule = Color.white.opacity(0.1)

private struct Job: Identifiable, Decodable {
    let id, goal, kind, mode, until, state, result: String
    let limit, completed: Int
    let created: Double
    var active: Bool { state == "running" || state == "queued" }
    var label: String {
        ["running":"执行中", "queued":"等待中", "done":"已完成", "review":"待核对",
         "cancelled":"已取消", "interrupted":"已中断"][state] ?? state
    }
    var detail: String {
        ["marked":"已标注","matched":"已匹配回执","model-reports-done":"模型报告完成","repeat-blocked":"拦截重复操作",
         "timeout":"已超时","step-limit":"达到步数上限","blocked":"模型停止","no-screen":"无法读取屏幕",
         "restarted":"上次会话未完成","unverified":"未找到回执","interrupted":"请核对现场","stopped-or-failed":"执行中止"][result] ?? ""
    }
}
private struct Snapshot: Decodable {
    var jobs: [Job] = []
    var held = false
    var ready = false
    var preparing = false
    var blocked = false
    var error = ""
}

private struct Logo: View {
    var body: some View {
        HStack(spacing:-6) {
            ForEach(0..<3) { n in
                Image(systemName:"chevron.right").font(.system(size:21,weight:.heavy))
                    .foregroundStyle(lime.opacity(1-Double(n)*0.25))
            }
        }
    }
}

@MainActor
private final class AssistantModel: ObservableObject {
    @Published var data = Snapshot()
    @Published var query = ""
    @Published var filter = 0
    @Published var goal = ""
    @Published var focusRequested = false
    @Published var kind = "short"
    @Published var mode = "guide"
    @Published var receipt = ""
    var show: () -> Void = {}
    var hide: () -> Void = {}
    var running: Job? { data.jobs.first { $0.state == "running" } }
    var filtered: [Job] {
        data.jobs.filter {
            (filter == 0 || (filter == 1 && $0.kind == "short") || (filter == 2 && $0.kind == "long") ||
             (filter == 3 && !$0.active)) && (query.isEmpty || $0.goal.localizedCaseInsensitiveContains(query))
        }.sorted { lhs, rhs in
            if lhs.active != rhs.active { return lhs.active }
            if lhs.state == "running" || rhs.state == "running" { return lhs.state == "running" && rhs.state != "running" }
            return lhs.active ? lhs.created < rhs.created : lhs.created > rhs.created
        }
    }
    func emit(_ op: String, id: String = "") { reply(["op":op,"id":id]) }
    func add() {
        guard canAdd else { return }
        reply(["op":"add","goal":goal,"kind":kind,"mode":mode,"until":mode == "control" ? receipt : ""])
        goal = ""
        receipt = ""
        filter = 0
        query = ""
    }
    var canAdd: Bool {
        data.ready && !goal.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty &&
        goal.utf16.count <= 1500 && receipt.utf16.count <= 160 && (mode == "guide" || !data.blocked)
    }
}

private struct Companion: View {
    @ObservedObject var model: AssistantModel
    var body: some View {
        HStack(spacing:14) {
            Logo()
            VStack(alignment:.leading,spacing:4) {
                Text("OpenSkydive").font(.system(size:15,weight:.bold))
                if let j = model.running {
                    Text("执行中   \(j.completed) / \(j.limit) 步").foregroundStyle(lime)
                } else {
                    Text(model.data.held ? "队列已暂停" : (model.data.ready ? "本机模型就绪" : "准备本机模型")).foregroundStyle(faded)
                }
            }.font(.system(size:12))
            Spacer()
            if let j = model.running {
                Button { model.emit("cancel", id:j.id) } label: { Image(systemName:"stop.circle.fill").foregroundStyle(.red) }.help("停止当前任务")
            }
            Button(action:model.show) { Image(systemName:"list.bullet.rectangle") }.help("任务管理")
            Button { model.filter = 0; model.show(); model.focusRequested = true } label: {
                Image(systemName:"plus").foregroundStyle(page).frame(width:29,height:29).background(lime,in:Circle())
            }.help("新任务")
        }.buttonStyle(.plain).font(.system(size:19)).foregroundStyle(.white).padding(.horizontal,18)
        .frame(width:330,height:72).background(rail,in:RoundedRectangle(cornerRadius:20))
        .overlay(RoundedRectangle(cornerRadius:20).strokeBorder(rule))
        .contextMenu { Button("打开任务管理", action:model.show); Button("退出桌面助手") { model.emit("quit") } }
    }
}

private struct Board: View {
    @ObservedObject var model: AssistantModel
    @FocusState private var composing: Bool
    var sidebar: some View {
        VStack(alignment:.leading, spacing:8) {
            HStack(spacing:10) { Logo(); Text("OpenSkydive").font(.system(size:19,weight:.bold)) }.padding(.bottom,32)
            Text("任务视图").foregroundStyle(faded).font(.system(size:12,weight:.medium)).padding(.bottom,4)
            ForEach(0..<4) { index in
                Button { model.filter = index } label: {
                    HStack(spacing:12) {
                        Image(systemName:["square.grid.2x2","bolt","list.number","clock"][index]).frame(width:18)
                        Text(["全部任务","短任务","长任务","历史记录"][index])
                        Spacer()
                    }.padding(.horizontal,12).frame(height:42)
                    .foregroundStyle(model.filter == index ? lime : .white)
                    .background(model.filter == index ? lime.opacity(0.1) : .clear,in:RoundedRectangle(cornerRadius:9))
                    .contentShape(Rectangle())
                }
            }
            Spacer()
            HStack {
                Circle().fill(model.data.ready ? lime : .orange).frame(width:8,height:8)
                Text(model.data.ready ? "Qwen3-VL 4B" : "模型未就绪").font(.system(size:14,weight:.medium))
            }
            Text("本机推理  ·  单任务执行").font(.system(size:12)).foregroundStyle(faded)
            Divider().padding(.vertical,12)
            Button { model.emit("quit") } label: { Label("退出桌面助手",systemImage:"power").foregroundStyle(faded) }
        }.buttonStyle(.plain).font(.system(size:15)).padding(22).padding(.top,28).frame(width:219).background(rail)
    }

    var composer: some View {
        VStack(alignment:.leading,spacing:16) {
            TextField("输入任务，或使用 macOS 听写…",text:$model.goal,axis:.vertical)
                .focused($composing).onChange(of:model.focusRequested) {
                    if model.focusRequested { composing = true; model.focusRequested = false }
                }.lineLimit(2...3).textFieldStyle(.plain).font(.system(size:18))
            if model.mode == "control" {
                TextField("可选回执 · 操作成功后才会出现的屏幕文字",text:$model.receipt).textFieldStyle(.plain)
            }
            HStack(spacing:12) {
                Picker("任务长度",selection:$model.kind) {
                    Text("短任务").tag("short")
                    Text("长任务").tag("long")
                }.pickerStyle(.segmented).frame(width:154).labelsHidden()
                Picker("模式",selection:$model.mode) {
                    Text("仅指引").tag("guide")
                    Text("允许操作").tag("control")
                }.labelsHidden().frame(width:112)
                Spacer()
                Text(model.kind == "short" ? "4 步 · 3 分钟" : "24 步 · 15 分钟").foregroundStyle(faded)
                if model.data.ready {
                    Button(action:model.add) {
                        Label("加入队列",systemImage:"plus").font(.system(size:14,weight:.semibold))
                            .padding(.horizontal,15).frame(height:34).foregroundStyle(page)
                            .background(lime.opacity(model.canAdd ? 1:0.45),in:RoundedRectangle(cornerRadius:8))
                    }.buttonStyle(.plain).disabled(!model.canAdd)
                } else {
                    Button(model.data.preparing ? "下载中…" : "下载模型 · 3.5 GB") { model.emit("prepare") }.disabled(model.data.preparing)
                }
            }
        }.padding(19).background(rail,in:RoundedRectangle(cornerRadius:14))
        .overlay(RoundedRectangle(cornerRadius:14).strokeBorder(rule))
    }

    func row(_ job: Job) -> some View {
        VStack(alignment:.leading,spacing:10) {
            HStack(spacing:12) {
                Image(systemName:job.kind == "short" ? "bolt.fill":"list.number")
                    .foregroundStyle(job.kind == "short" ? lime : Color.cyan).frame(width:20)
                Text(job.goal).font(.system(size:16,weight:.medium)).lineLimit(2).help(job.goal)
                Spacer()
                Text(job.label).foregroundStyle(job.state == "done" || job.state == "running" ? lime : faded)
                if job.active {
                    Button("取消") { model.emit("cancel", id:job.id) }
                } else {
                    Button { model.emit("retry", id:job.id) } label: { Image(systemName:"arrow.clockwise") }.help("重新加入队列")
                    Button { model.emit("remove", id:job.id) } label: { Image(systemName:"trash") }.help("移除记录")
                }
            }.buttonStyle(.plain)
            HStack(spacing:14) {
                Text(job.kind == "short" ? "短任务" : "长任务")
                Text(job.mode == "guide" ? "仅指引" : "操作桌面")
                Text("\(job.completed) / \(job.limit) 步").monospacedDigit()
                Text(job.detail)
                Spacer()
                Text(Date(timeIntervalSince1970:job.created/1000),format:.dateTime.month().day().hour().minute())
            }.padding(.leading,32).foregroundStyle(faded)
            if job.state == "running" { ProgressView(value:Double(job.completed),total:Double(job.limit)).tint(lime) }
            Divider().padding(.top,6)
        }.padding(.vertical,8)
    }

    var body: some View {
        HStack(spacing:0) {
            sidebar
            VStack(alignment:.leading,spacing:21) {
                HStack {
                    Text("任务管理").font(.system(size:27,weight:.semibold))
                    Spacer()
                    Button { model.emit("hold") } label: {
                        Label(model.data.held ? "继续队列" : "暂停队列",systemImage:model.data.held ? "play.fill":"pause.fill")
                    }.controlSize(.large)
                    Button("收起",action:model.hide).controlSize(.large)
                }
                composer
                if !model.data.error.isEmpty { Text(model.data.error).foregroundStyle(.orange) }
                if model.data.blocked && model.mode == "control" { Text("DSH 已禁用系统输入").foregroundStyle(.orange) }
                HStack {
                    Text(model.data.held ? "队列已暂停" : "任务列表").font(.system(size:16,weight:.semibold))
                    Text("\(model.filtered.count)").foregroundStyle(faded)
                    Spacer()
                    Image(systemName:"magnifyingglass").foregroundStyle(faded)
                    TextField("搜索任务",text:$model.query).textFieldStyle(.plain).frame(width:126)
                }
                ScrollView {
                    if model.filtered.isEmpty {
                        VStack(spacing:15) {
                            Image(systemName:"square.stack.3d.up").font(.system(size:32)).foregroundStyle(faded)
                            Text(model.query.isEmpty ? "还没有任务" : "没有匹配的任务").font(.system(size:17,weight:.medium))
                            Text("试试「标出保存按钮」。每项任务开始前都会在本机请求确认。").foregroundStyle(faded)
                        }.frame(maxWidth:.infinity).padding(.top,52)
                    } else {
                        LazyVStack(spacing:0) { ForEach(model.filtered) { job in row(job) } }
                    }
                }
                Text("任务文字和进度保存在此 Mac。停止不会撤销已执行的步骤。").foregroundStyle(faded).font(.system(size:12))
            }.padding(32).padding(.top,15)
        }.frame(width:1050,height:680).background(page).foregroundStyle(.white).preferredColorScheme(.dark)
    }
}

@MainActor
final class AssistantHost: NSObject, NSWindowDelegate {
    private let model = AssistantModel()
    private let window = NSWindow(contentRect:NSRect(x:0,y:0,width:1050,height:680),
                                  styleMask:[.titled,.closable,.fullSizeContentView],backing:.buffered,defer:false)
    private let mini = FloatingPanel(contentRect:NSRect(x:0,y:0,width:330,height:72),
        styleMask:[.borderless,.nonactivatingPanel],backing:.buffered,defer:false)
    private var lock: Int32 = -1
    #if SHOWCASE
    let recorder = Recorder()
    let companionRecorder = Recorder()
    #endif

    func start() throws {
        let notice = Notification.Name("io.github.aninstein.openskydive.show")
        #if !SHOWCASE
        let folder = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/dsh-openskydive")
        try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
        lock = open(folder.appendingPathComponent("assistant.lock").path, O_CREAT | O_RDWR, 0o600)
        guard lock >= 0 else { throw CocoaError(.fileWriteNoPermission) }
        if flock(lock,LOCK_EX|LOCK_NB) != 0 {
            DistributedNotificationCenter.default().postNotificationName(notice,object:nil,userInfo:nil,deliverImmediately:true)
            reply(["op":"existing"])
            exit(0)
        }
        DistributedNotificationCenter.default().addObserver(self,selector:#selector(show),name:notice,object:nil)
        #endif
        model.show = { [weak self] in self?.show() }
        model.hide = { [weak self] in self?.window.orderOut(nil) }
        window.title = "OpenSkydive · 任务管理"
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.contentView = NSHostingView(rootView:Board(model:model))
        window.isMovableByWindowBackground = true
        window.center()
        mini.backgroundColor = .clear
        mini.isOpaque = false
        mini.isMovableByWindowBackground = true
        mini.level = .floating
        mini.hidesOnDeactivate = false
        mini.collectionBehavior = [.canJoinAllSpaces,.fullScreenAuxiliary]
        mini.contentView = NSHostingView(rootView:Companion(model:model))
        if let area = NSScreen.screens.first?.visibleFrame {
            mini.setFrameOrigin(NSPoint(x:area.maxX-354, y:area.minY+25))
        }
        mini.orderFrontRegardless()
        show()
        read()
        #if SHOWCASE
        Task {
            try await Task.sleep(for:.milliseconds(500))
            try await recorder.start(window,file:URL(fileURLWithPath:CommandLine.arguments[2]))
            try await companionRecorder.start(mini,file:URL(fileURLWithPath:CommandLine.arguments[2]+".mini.mp4"))
            reply(["op":"ready"])
        }
        #else
        reply(["op":"ready"])
        #endif
    }
    @objc func show() {
        NSApp.activate(ignoringOtherApps:true)
        window.makeKeyAndOrderFront(nil)
    }
    func windowShouldClose(_ sender:NSWindow) -> Bool { sender.orderOut(nil); return false }
    private func read() {
        DispatchQueue.global().async {
            guard let line = readLine() else { exit(0) }
            Task { @MainActor in
                if let data = try? JSONDecoder().decode(Snapshot.self,from:Data(line.utf8)) {
                    self.model.data = data
                } else if let flags = try? JSONSerialization.jsonObject(with:Data(line.utf8)) as? JSON {
                    if flags["show"] as? Bool == true { self.show() }
                    #if SHOWCASE
                    if flags["finish"] as? Bool == true { try await self.recorder.stop(); try await self.companionRecorder.stop(); exit(0) }
                    #endif
                }
                self.read()
            }
        }
    }
}
