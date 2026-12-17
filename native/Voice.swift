import AVFoundation
import Speech

enum VoiceIntent: Equatable {
    case board, pause, resume, stop, discard
    case task(String, String?)

    init(_ transcript: String) {
        let separators = CharacterSet.whitespacesAndNewlines.union(.punctuationCharacters)
        var text = transcript.trimmingCharacters(in: separators)
        switch text.components(separatedBy: separators).joined() {
        case "任务管理", "打开任务管理", "打开任务列表": self = .board
        case "暂停队列": self = .pause
        case "继续队列", "恢复队列": self = .resume
        case "停止当前任务", "取消当前任务": self = .stop
        case "", "取消", "算了": self = .discard
        default:
            var kind: String?
            for (prefix, value) in [("短任务","short"),("长任务","long")] where text.hasPrefix(prefix) {
                kind = value
                text = String(text.dropFirst(prefix.count)).trimmingCharacters(in: separators)
                break
            }
            self = text.isEmpty ? .discard : .task(text, kind)
        }
    }
}

// Capture starts only on a local button click. No raw audio or partial results cross the pipe.
@MainActor
final class VoiceInput {
    var changed: (String?, String) -> Void = { _,_ in }
    var submit: (VoiceIntent) -> Void = { _ in }
    private let speech = AppleOnDeviceSpeech()
    private let locale = SpeechFallback.locale(voiceLanguage:"zh-CN")
    private var token: UUID?
    private var engine: AVAudioEngine?
    private var recognizer: SFSpeechRecognizer?
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var recognition: SFSpeechRecognitionTask?
    private var silence: Task<Void, Never>?
    private var timeout: Task<Void, Never>?

    func toggle() {
        if token != nil { cancel(); return }
        let id = UUID()
        token = id
        changed("等待授权…", "")
        Task {
            guard speech.supportsOnDevice(locale) else {
                cancel("请在系统设置的键盘听写中启用普通话并下载本机语音。")
                return
            }
            let allowed = await speech.authorize()
            guard token == id else { return }
            guard allowed else { cancel("请在系统设置 → 隐私与安全性中允许语音识别。"); return }
            let mic = await AVCaptureDevice.requestAccess(for:.audio)
            guard token == id else { return }
            guard mic else { cancel("请在系统设置 → 隐私与安全性中允许麦克风。"); return }
            listen(id)
        }
    }

    private func listen(_ id: UUID) {
        guard let service = SFSpeechRecognizer(locale:locale), service.supportsOnDeviceRecognition, service.isAvailable
        else { cancel("本机普通话识别暂不可用，请检查听写语言。"); return }
        recognizer = service
        let input = AVAudioEngine()
        let node = input.inputNode
        let format = node.outputFormat(forBus:0)
        guard format.sampleRate > 0, format.channelCount > 0 else { cancel("没有可用麦克风。"); return }
        let stream = AppleOnDeviceSpeech.request()
        stream.shouldReportPartialResults = true
        stream.taskHint = .dictation
        stream.contextualStrings = ["短任务","长任务","暂停队列","继续队列","停止当前任务","打开任务管理"]
        request = stream
        node.installTap(onBus:0,bufferSize:1024,format:format) { buffer,_ in stream.append(buffer) }
        engine = input
        do { try input.start() } catch { cancel("无法启动麦克风，请检查输入设备。"); return }
        changed("请说话，停顿后提交…","")
        recognition = service.recognitionTask(with:stream) { [weak self] result,error in
            let text = result?.bestTranscription.formattedString ?? ""
            let final = result?.isFinal == true
            Task { @MainActor in
                guard let self, self.token == id else { return }
                if error != nil { self.cancel("未识别到指令，请检查麦克风和普通话听写。"); return }
                guard !text.isEmpty else { if final { self.cancel("没有听清，请再试一次。") }; return }
                self.changed(text, "")
                self.silence?.cancel()
                self.silence = Task {
                    if !final { try? await Task.sleep(for:.milliseconds(1600)) }
                    guard !Task.isCancelled, self.token == id else { return }
                    self.cancel()
                    self.submit(VoiceIntent(text))
                }
            }
        }
        timeout = Task {
            try? await Task.sleep(for:.seconds(30))
            if token == id { cancel("已停止收音，单条语音限 30 秒。") }
        }
    }

    func cancel(_ message: String = "") {
        token = nil
        silence?.cancel()
        timeout?.cancel()
        engine?.stop()
        engine?.inputNode.removeTap(onBus:0)
        engine = nil
        request?.endAudio()
        recognition?.cancel()
        recognition = nil
        request = nil
        recognizer = nil
        changed(nil,message)
    }
}
