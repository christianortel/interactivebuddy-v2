import AppKit

let url = URL(fileURLWithPath: CommandLine.arguments[1])
guard let image = NSBitmapImageRep(data: try Data(contentsOf: url)) else {
    exit(1)
}

let width = image.pixelsWide
let height = image.pixelsHigh
var hits = 0
var samples = 0
for y in stride(from: 0, to: height, by: 12) {
    for x in stride(from: 0, to: width, by: 12) {
        samples += 1
        guard let pixel = image.colorAt(x: x, y: y)?.usingColorSpace(.sRGB) else { continue }
        if abs(pixel.redComponent * 255 - 21) < 16 &&
           abs(pixel.greenComponent * 255 - 216) < 16 &&
           abs(pixel.blueComponent * 255 - 203) < 16 {
            hits += 1
        }
    }
}
print("Simulator \(width)x\(height), \(hits) of \(samples) samples match the Flash test color")
// A 550x400 movie takes up roughly a third of a portrait phone screen.
guard height > width, hits * 10 > samples else { exit(1) }
