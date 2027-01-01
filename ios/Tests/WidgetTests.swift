import SwiftUI
import XCTest
@testable import Festi

final class WidgetTests: XCTestCase {
    func show(_ picks: [String] = ["s1-1930", "s1-2200", "s1-2320", "s1-0050"]) throws -> Show {
        let url = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "countdown-2026", withExtension: "json"))
        let tt = try JSONDecoder().decode(Timetable.self, from: Data(contentsOf: url))
        let colors = ["#19d9f5", "#ff6a2f", "#eef1ef", "#2ff551"]
        return try XCTUnwrap(Show(Event(id: "countdown-2026", picks: picks, colors: Dictionary(uniqueKeysWithValues: zip(tt.stages.map(\.id), colors)), tt: tt)))
    }
    func testNowAndNext() throws {
        let s = try show()
        XCTAssertNil(s.current(19 * 60)); XCTAssertEqual(s.next(19 * 60)?.start, "19:30")
        let m = 24 * 60 + 5   // 자정을 넘긴 00:05
        XCTAssertEqual(s.current(m)?.start, "23:20"); XCTAssertEqual(s.next(m)?.start, "00:50")
        XCTAssertNil(s.current(24 * 60 + 20)); XCTAssertNil(s.next(27 * 60))
        XCTAssertEqual(s.minute(s.date(m)), m)
    }
    func testStageRows() throws {
        let s = try show(), r = s.rows(24 * 60 + 5)
        XCTAssertEqual(r.map(\.label), ["STATION", "VIVID", "WHITEMOON", "CONTENTS"])
        XCTAssertEqual(r.map { $0.slot?.name }, ["혁오", "LUCY", "THE SOLUTIONS", "새·복·받"])
        XCTAssertEqual(r.map(\.live), [true, false, true, false])
        XCTAssertNil(s.rows(27 * 60)[0].slot)
        XCTAssertEqual(s.rows(24 * 60 + 5, limit: 2).map(\.label), ["STATION", "WHITEMOON"])
    }
    func testInitials() throws {
        func initials(_ names: [String]) throws -> [String] {
            let tt = Timetable(title: "", date: "2026-12-31", dayStartHour: 6, stages: names.map { Stage(id: $0, name: $0, hall: nil) }, items: [Item(id: "a", stageId: names[0], name: "a", start: "12:00", end: nil)])
            return try XCTUnwrap(Show(Event(id: "a", picks: [], colors: [:], tt: tt))).initials
        }
        XCTAssertEqual(try show().initials, ["S", "V", "W", "C"])
        XCTAssertEqual(try initials(["STAGE A", "STAGE B"]), ["A", "B"]); XCTAssertEqual(try initials(["Sun", "Sky"]), ["SU", "SK"]); XCTAssertEqual(try initials(["Main", "Main"]), ["1", "2"])
    }
    func testWindow() throws {
        let s = try show(), m = 24 * 60 + 5
        XCTAssertEqual(s.window(m, hours: 3), (23 * 60 + 30)..<(26 * 60 + 30))
        XCTAssertEqual(s.window(-1440, hours: 3).lowerBound, s.first); XCTAssertEqual(s.window(40 * 60, hours: 2).upperBound, s.last)
        XCTAssertNil(s.later(s.window(m, hours: 3), m)); XCTAssertEqual(s.later(s.window(15 * 60, hours: 3), 15 * 60)?.start, "19:30")
    }
    func testMoments() throws {
        let s = try show(), t = s.moments(from: s.date(23 * 60 + 2))
        XCTAssertEqual(t[1], s.date(23 * 60 + 5)); XCTAssertEqual(t.last, s.date(s.last))
        XCTAssertEqual(s.moments(from: s.date(s.last + 1)).count, 1)
    }
    @MainActor func testPictures() throws {
        let s = try show(), at = { (m: Int) in s.date(m) }
        let lock = CGSize(width: 172, height: 76), big = CGSize(width: 364, height: 382)
        for (name, m) in [("before", 19 * 60), ("now", 24 * 60 + 5), ("last", 25 * 60 + 10), ("over", 28 * 60), ("dday", -3 * 1440)] { shot("lock-" + name, LockView(show: s, now: at(m)).foregroundStyle(.white), lock) }
        for (name, m) in [("before", 13 * 60), ("now", 24 * 60 + 5), ("evening", 20 * 60 + 5), ("start", 23 * 60 + 25), ("late", 26 * 60 + 30), ("over", 29 * 60)] { shot("locks-" + name, StripView(show: s, now: at(m)).foregroundStyle(.white), lock) }
        let mid = CGSize(width: 364, height: 170)
        for (name, m) in [("now", 24 * 60 + 5), ("evening", 20 * 60 + 5), ("early", 15 * 60), ("late", 27 * 60 + 20), ("dday", -1440)] {
            shot("window-" + name, WindowView(show: s, now: at(m)).padding(12), big)
            shot("strip-" + name, WindowView(show: s, now: at(m), across: true).padding(12), mid)
        }
        shot("window-tint", WindowView(show: s, now: at(24 * 60 + 5)).padding(12).environment(\.widgetRenderingMode, .accented), big)
        shot("lock-none", LockView(show: nil, now: .now).foregroundStyle(.white), lock)
        shot("lock-nopick", LockView(show: try show([]), now: at(1200)).foregroundStyle(.white), lock)
        for (name, m) in [("now", 24 * 60 + 5), ("dday", -1440)] { shot("board-" + name, BoardView(show: s, now: at(m)).padding(12), big) }
    }
    @MainActor func shot(_ name: String, _ v: some View, _ size: CGSize) {
        let r = ImageRenderer(content: v.frame(width: size.width, height: size.height).background(.black).environment(\.colorScheme, .dark)); r.scale = 3
        guard let png = r.uiImage?.pngData() else { return XCTFail(name) }
        let a = XCTAttachment(data: png, uniformTypeIdentifier: "public.png"); a.name = name; a.lifetime = .keepAlways; add(a)
        try? png.write(to: URL(fileURLWithPath: "/tmp/festi-shots/\(name).png"))
    }
}
