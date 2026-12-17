import AppKit

// No desktop access or generated input. Exercise the same OCR and action checks as a session.
@MainActor func selfTest() throws {
    _ = NSApplication.shared
    let screen = Display(CGMainDisplayID())
    let p = try screen.global(screen.width/2, screen.height/2)
    guard screen.pixel(p) == [screen.width/2, screen.height/2] else { throw Failure("coordinate conversion failed") }
    for raw in [#"{"kind":"click","x":-1,"y":0}"#, #"{"kind":"key","key":"oops"}"#,
                #"{"kind":"type","text":""}"#, #"{"kind":"wait","ms":2001}"#] {
        let action = try JSONDecoder().decode(Action.self, from: Data(raw.utf8))
        if (try? action.validate(screen, control: true)) != nil { throw Failure("invalid action accepted") }
    }
    let click = try JSONDecoder().decode(Action.self, from: Data(#"{"kind":"click","x":0,"y":0}"#.utf8))
    try click.validate(screen, control: true)
    if (try? click.validate(screen, control: false)) != nil { throw Failure("guide allowed input") }
    let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: screen.width, pixelsHigh: screen.height,
                                 bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                                 colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
    NSColor.white.setFill()
    NSRect(origin: .zero, size: bitmap.size).fill()
    ("OPENSKYDIVE 2026" as NSString).draw(at: CGPoint(x: 50, y: 80), withAttributes: [.font: NSFont.systemFont(ofSize: 48), .foregroundColor: NSColor.black])
    NSGraphicsContext.restoreGraphicsState()
    if CommandLine.arguments.contains("--fixture") {
        let jpeg = bitmap.representation(using: .jpeg, properties: [:])!
        reply(["jpeg": jpeg.base64EncodedString(), "width": screen.width, "height": screen.height])
        return
    }
    let bar = Controls(goal: "标出保存按钮", control: true, image: true, local: true, screen: NSScreen.screens.first!, visible: false)
    guard bar.panel.frame.width >= 380, bar.panel.frame.height >= 110, bar.panel.frame.height < 500,
          !bar.approved, bar.review.state == .on else { throw Failure("Unexpected panel: \(bar.panel.frame)") }
    bar.toggle()
    guard bar.approved else { throw Failure("panel consent failed") }
    bar.toggle()
    bar.edit.stringValue = "new goal"
    bar.submit()
    guard !bar.paused, bar.feedback == "new goal" else { throw Failure("panel correction failed") }
    let lines = try screen.recognize(bitmap.cgImage!)
    guard lines.contains(where: { ($0["text"] as? String)?.contains("2026") == true }) else { throw Failure("OCR failed") }
}
