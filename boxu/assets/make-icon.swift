import AppKit
import Foundation
let directory = CommandLine.arguments[1]
let size = 1024
let image = NSImage(size: NSSize(width: size, height: size))
image.lockFocus()
NSColor(calibratedRed: 7/255, green: 11/255, blue: 16/255, alpha: 1).setFill()
NSBezierPath(roundedRect: NSRect(x: 0, y: 0, width: size, height: size), xRadius: 180, yRadius: 180).fill()
let cyan = NSColor(calibratedRed: 79/255, green: 214/255, blue: 245/255, alpha: 1)
cyan.setStroke(); cyan.setFill()
let ring = NSBezierPath(ovalIn: NSRect(x: 190, y: 190, width: 644, height: 644)); ring.lineWidth = 30; ring.stroke()
let line = NSBezierPath(); line.move(to: NSPoint(x: 270, y: 470)); line.line(to: NSPoint(x: 754, y: 470)); line.lineWidth = 30; line.stroke()
NSBezierPath(ovalIn: NSRect(x: 482, y: 577, width: 60, height: 60)).fill()
image.unlockFocus()
let rep = NSBitmapImageRep(data: image.tiffRepresentation!)!
try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: directory + "/icon.png"))
