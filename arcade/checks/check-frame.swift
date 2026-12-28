// Run on the macOS host. Detect an empty WebView, a missing canvas or a
// missing tool dock without requiring an exact match to one iPhone model.
import AppKit

let file = URL(fileURLWithPath: CommandLine.arguments[1])
let data = try Data(contentsOf: file)
guard let image = NSBitmapImageRep(data: data), image.pixelsHigh > image.pixelsWide else {
    print("Expected a portrait screenshot.")
    exit(1)
}

var room = 0
var gold = 0
for row in 0..<100 {
    for column in 0..<100 {
        let x = image.pixelsWide * column / 100
        let y = image.pixelsHigh * row / 100
        guard let color = image.colorAt(x: x, y: y)?.usingColorSpace(.sRGB) else { continue }
        let red = color.redComponent, green = color.greenComponent, blue = color.blueComponent
        if (25..<75).contains(row), green > 0.5, blue > red + 0.025 { room += 1 }
        // The active Grab tile has a gold background near one edge of the frame.
        if (row < 25 || row > 75), red > 0.9, green > 0.6, blue < 0.55 { gold += 1 }
    }
}
print("Screenshot \(image.pixelsWide) × \(image.pixelsHigh), room samples \(room), gold samples \(gold)")
if room < 900 || gold < 15 { exit(1) }
