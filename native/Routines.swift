import AppKit

// Fixed actions are never proposed by a model or constructed from OCR text.
enum Routine: String {
    case wechat, lark, chrome, safari, calculator, finder, notes, calendar, mail
    case browser, chinext, document

    var target: (String,String) {
        switch self {
        case .wechat: return ("com.tencent.xinWeChat","微信")
        case .lark,.document: return ("com.electron.lark","飞书")
        case .chrome: return ("com.google.Chrome","Chrome")
        case .safari: return ("com.apple.Safari","Safari")
        case .calculator: return ("com.apple.calculator","计算器")
        case .finder: return ("com.apple.finder","访达")
        case .notes: return ("com.apple.Notes","备忘录")
        case .calendar: return ("com.apple.iCal","日历")
        case .mail: return ("com.apple.mail","邮件")
        case .browser,.chinext: return ("","默认浏览器")
        }
    }

    func summary() -> String {
        switch self {
        case .document: return "打开飞书，使用本机 lark-cli 登录的用户账号创建一份空白文档。"
        case .chinext: return "打开东方财富创业板指行情页，并向腾讯行情查询 399006。"
        case .wechat: return "仅通过 macOS 打开微信。不会搜索、点击、输入或发送消息。"
        default: return "打开" + target.1
        }
    }

    @MainActor func run(_ panel: Controls) async throws -> JSON {
        let workspace=NSWorkspace.shared
        let opened: JSON=["status":"opened","completed":1]
        let failed: JSON=["status":"open-failed","completed":0]
        let missing: JSON=["status":"app-missing","completed":0]
        try await panel.check()
        panel.show("正在打开" + target.1)
        let page=URL(string:"https://quote.eastmoney.com/zs399006.html")!
        if self == .chinext { return workspace.open(page) ? opened : failed }
        let url=self == .browser ? workspace.urlForApplication(toOpen:page) :
            workspace.urlForApplication(withBundleIdentifier:target.0)
        guard let url else { return missing }
        let config=NSWorkspace.OpenConfiguration()
        config.activates=true
        guard let app=try? await workspace.openApplication(at:url, configuration:config) else {return failed}
        if !app.isActive { _=app.activate(options:[.activateAllWindows]) }
        for _ in 0..<60 {
            if workspace.frontmostApplication?.processIdentifier == app.processIdentifier { break }
            try await Task.sleep(for:.milliseconds(100))
        }
        guard !app.isTerminated, workspace.frontmostApplication?.processIdentifier == app.processIdentifier,
              target.0.isEmpty || app.bundleIdentifier == target.0 else { return failed }
        try await panel.check()
        if self == .document {panel.show("正在用飞书 CLI 创建空白文档，请勿重复提交")}
        return opened
    }
}

func isWeChat(_ bundle:String?) -> Bool {
    guard let id=bundle?.lowercased() else{return false}
    return id=="com.tencent.xinwechat" || id.hasPrefix("com.tencent.xinwechat.") || id.hasPrefix("com.tencent.flue.wechat")
}
