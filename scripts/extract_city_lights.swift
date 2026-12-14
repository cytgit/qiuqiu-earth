import AppKit
import Foundation

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let input = root.appendingPathComponent("public/textures/earth-lights-2k.png")
let output = root.appendingPathComponent("public/earth/city-lights.json")
let image = NSImage(contentsOf: input)!
let rep = NSBitmapImageRep(data: image.tiffRepresentation!)!
let width = rep.pixelsWide
let height = rep.pixelsHigh
let step = 2
let bin = 1.25
var clusters: [String: (lat: Double, lng: Double, brightness: Double)] = [:]

for y in stride(from: 0, to: height, by: step) {
  for x in stride(from: 0, to: width, by: step) {
    guard let color = rep.colorAt(x: x, y: y)?.usingColorSpace(.sRGB) else { continue }
    let brightness = max(color.redComponent, max(color.greenComponent, color.blueComponent))
    if brightness < 0.22 { continue }
    let lng = Double(x) / Double(width) * 360.0 - 180.0
    let lat = -90.0 + Double(y) / Double(height) * 180.0
    let binLat = floor(lat / bin) * bin
    let binLng = floor(lng / bin) * bin
    let key = "\(binLat),\(binLng)"
    if let existing = clusters[key] {
      if brightness > existing.brightness {
        clusters[key] = (lat, lng, Double(brightness))
      }
    } else {
      clusters[key] = (lat, lng, Double(brightness))
    }
  }
}

let points = clusters.values.sorted { $0.brightness > $1.brightness }
  .prefix(1800)
  .map { ["lat": ($0.lat * 10).rounded() / 10, "lng": ($0.lng * 10).rounded() / 10, "brightness": ($0.brightness * 100).rounded() / 100] }
let payload: [String: Any] = [
  "source": "Project-generated night-light texture bundled with the Earth project",
  "sampleDate": "static",
  "points": points,
]
let data = try JSONSerialization.data(withJSONObject: payload, options: [.sortedKeys])
try data.write(to: output)
print("wrote \(output.path), points=\(points.count), bytes=\(data.count)")
