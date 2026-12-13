import Foundation
import AppKit
import Vision
import CoreImage
import ImageIO
import UniformTypeIdentifiers

func fail(_ message: String) -> Never {
    FileHandle.standardError.write((message + "\n").data(using: .utf8)!)
    exit(1)
}

let args = CommandLine.arguments
guard args.count == 3 else { fail("usage: remove_background input output") }
let inputURL = URL(fileURLWithPath: args[1])
let outputURL = URL(fileURLWithPath: args[2])
guard let nsImage = NSImage(contentsOf: inputURL),
      let cgImage = nsImage.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    fail("cannot load image")
}
let input = CIImage(cgImage: cgImage)
let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
let request = VNGenerateForegroundInstanceMaskRequest()
do {
    try handler.perform([request])
    guard let result = request.results?.first else { fail("no foreground instance") }
    let maskBuffer = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
    let mask = CIImage(cvPixelBuffer: maskBuffer)
    let scaledMask = mask.transformed(by: CGAffineTransform(
        scaleX: input.extent.width / mask.extent.width,
        y: input.extent.height / mask.extent.height
    ))
    let clear = CIImage(color: .clear).cropped(to: input.extent)
    guard let filter = CIFilter(name: "CIBlendWithMask") else { fail("mask filter missing") }
    filter.setValue(input, forKey: kCIInputImageKey)
    filter.setValue(clear, forKey: kCIInputBackgroundImageKey)
    filter.setValue(scaledMask, forKey: kCIInputMaskImageKey)
    guard let output = filter.outputImage else { fail("blend failed") }
    let context = CIContext()
    guard let rendered = context.createCGImage(output, from: input.extent, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)) else {
        fail("render failed")
    }

    let width = rendered.width
    let height = rendered.height
    var pixels = [UInt8](repeating: 0, count: width * height * 4)
    let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!
    let bitmapInfo = CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue)
    guard let scanContext = CGContext(data: &pixels, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4, space: colorSpace, bitmapInfo: bitmapInfo.rawValue) else {
        fail("scan context failed")
    }
    scanContext.draw(rendered, in: CGRect(x: 0, y: 0, width: width, height: height))
    var minX = width, minY = height, maxX = -1, maxY = -1
    for y in 0..<height {
        for x in 0..<width where pixels[(y * width + x) * 4 + 3] > 8 {
            minX = min(minX, x); maxX = max(maxX, x)
            minY = min(minY, y); maxY = max(maxY, y)
        }
    }
    guard maxX >= minX, maxY >= minY else { fail("empty cutout") }
    let inset = 10
    let cropX = max(0, minX - inset)
    let cropY = max(0, minY - inset)
    let cropRect = CGRect(
        x: cropX,
        y: cropY,
        width: min(width, maxX + inset + 1) - cropX,
        height: min(height, maxY + inset + 1) - cropY
    )
    guard let cropped = rendered.cropping(to: cropRect) else { fail("crop failed") }
    guard let destination = CGImageDestinationCreateWithURL(outputURL as CFURL, UTType.png.identifier as CFString, 1, nil) else {
        fail("destination failed")
    }
    CGImageDestinationAddImage(destination, cropped, nil)
    guard CGImageDestinationFinalize(destination) else { fail("write failed") }
    print("wrote \(outputURL.path) \(cropped.width)x\(cropped.height)")
} catch {
    fail("vision error: \(error)")
}
