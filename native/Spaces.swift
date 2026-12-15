import AppKit
import ScreenCaptureKit

// Only supplement windows missing from the current Space. The parent
// rechecks the window number when joining and hit-tests each click.
struct Source: Codable {
    let id: String
    let name: String
    var image: String = ""
    var iconOnly = false
}

func thumbnail(_ window: SCWindow) async -> String {
    guard #available(macOS 14.0, *) else { return "" }
    let filter = SCContentFilter(desktopIndependentWindow: window)
    let config = SCStreamConfiguration()
    let size = window.frame.size
    let scale = min(360 / size.width, 204 / size.height)
    config.width = max(1, Int(size.width * scale))
    config.height = max(1, Int(size.height * scale))
    config.showsCursor = false
    config.ignoreShadowsSingleWindow = true
    guard let image = try? await SCScreenshotManager.captureImage(
        contentFilter: filter, configuration: config
    ), let data = NSBitmapImageRep(cgImage: image).representation(
        using: .jpeg, properties: [.compressionFactor: 0.72]
    ) else { return "" }
    return "data:image/jpeg;base64," + data.base64EncodedString()
}

@main
struct Spaces {
    static func main() async throws {
        NSApplication.shared.setActivationPolicy(.prohibited)
        let preview = CommandLine.arguments.last == "preview"
        let content = try await SCShareableContent.excludingDesktopWindows(true, onScreenWindowsOnly: false)
        let candidates = content.windows.filter { w in
            guard !w.isOnScreen, w.windowLayer == 0, w.frame.width >= 240, w.frame.height >= 140,
                  let app = w.owningApplication, app.bundleIdentifier != "app.shadowclick.desktop",
                  let title = w.title, !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            else { return false }
            return NSRunningApplication(processIdentifier: app.processID)?.activationPolicy == .regular
        }.sorted { $0.frame.width * $0.frame.height > $1.frame.width * $1.frame.height }
        var result = candidates.map {
            Source(id: "window:\($0.windowID):0", name: String(($0.title ?? "").prefix(200)))
        }
        if preview {
            await withTaskGroup(of: (Int,String).self) { group in
                for (i, window) in candidates.prefix(16).enumerated() {
                    group.addTask { (i, await thumbnail(window)) }
                }
                for await (i, image) in group { result[i].image = image }
            }
            // Some inactive Spaces have no video frame until they are shown.
            for i in result.indices where result[i].image.isEmpty {
                guard let owner = candidates[i].owningApplication,
                      let icon = NSRunningApplication(processIdentifier: owner.processID)?.icon else { continue }
                let image = NSImage(size: NSSize(width: 48, height: 48))
                image.lockFocus()
                icon.draw(in: NSRect(x: 0, y: 0, width: 48, height: 48))
                image.unlockFocus()
                if let tiff = image.tiffRepresentation, let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) {
                    result[i].image = "data:image/png;base64," + png.base64EncodedString()
                    result[i].iconOnly = true
                }
            }
        }
        FileHandle.standardOutput.write(try JSONEncoder().encode(result))
    }
}
