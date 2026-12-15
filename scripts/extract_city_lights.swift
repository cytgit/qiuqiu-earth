import AppKit
import Foundation

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let input = root.appendingPathComponent("public/textures/earth-lights-2k.png")
let output = root.appendingPathComponent("public/earth/city-lights.json")
let image = NSImage(contentsOf: input)!
let rep = NSBitmapImageRep(data: image.tiffRepresentation!)!
let width = rep.pixelsWide
let height = rep.pixelsHigh
let step = 1
let bin = 0.15
let pointLimit = 28000
var clusters: [String: (x: Int, y: Int, brightness: Double)] = [:]

func unitHash(_ x: Int, _ y: Int, _ salt: UInt64) -> Double {
  var value = UInt64(bitPattern: Int64(x &* 374761393 &+ y &* 668265263)) ^ salt
  value = (value ^ (value >> 13)) &* 1274126177
  value ^= value >> 16
  return Double(value & 0x00FF_FFFF) / Double(0x00FF_FFFF)
}

for y in stride(from: 0, to: height, by: step) {
  for x in stride(from: 0, to: width, by: step) {
    guard let color = rep.colorAt(x: x, y: y)?.usingColorSpace(.sRGB) else { continue }
    let brightness = max(color.redComponent, max(color.greenComponent, color.blueComponent))
    if brightness < 0.14 { continue }
    let lng = Double(x) / Double(width) * 360.0 - 180.0
    let lat = 90.0 - Double(y) / Double(height) * 180.0
    let binLat = floor(lat / bin) * bin
    let binLng = floor(lng / bin) * bin
    let key = "\(binLat),\(binLng)"
    if let existing = clusters[key] {
      if brightness > existing.brightness { clusters[key] = (x, y, Double(brightness)) }
    } else {
      clusters[key] = (x, y, Double(brightness))
    }
  }
}

let points = clusters.values.sorted { $0.brightness > $1.brightness }
  .prefix(pointLimit)
  .map { point in
    let jitterX = (unitHash(point.x, point.y, 0x9E37_79B9) - 0.5) * 0.9
    let jitterY = (unitHash(point.x, point.y, 0x85EB_CA6B) - 0.5) * 0.9
    let lng = -180.0 + (Double(point.x) + jitterX) / Double(width) * 360.0
    let lat = 90.0 - (Double(point.y) + jitterY) / Double(height) * 180.0
    return [
      "lat": (lat * 1000).rounded() / 1000,
      "lng": (lng * 1000).rounded() / 1000,
      "brightness": (point.brightness * 100).rounded() / 100,
    ]
  }
let payload: [String: Any] = [
  "source": "Project-generated local maxima from the bundled night-light texture",
  "sampleDate": "static",
  "points": points,
]
let data = try JSONSerialization.data(withJSONObject: payload, options: [.sortedKeys])
try data.write(to: output)
print("wrote \(output.path), points=\(points.count), bytes=\(data.count)")
