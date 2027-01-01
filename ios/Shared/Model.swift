import Foundation

// 화면(frontend/src/native.ts)이 넘기는 내용. 계산 규칙은 shared/timetable.ts, frontend/src/time.ts 와 같게 둔다
struct Payload: Codable { var events: [Event] }
struct Event: Codable { var id: String; var picks: [String]; var colors: [String: String]; var tt: Timetable }
struct Timetable: Codable { var title: String; var date: String?; var dayStartHour: Int; var stages: [Stage]; var items: [Item] }
struct Stage: Codable { var id: String; var name: String; var hall: String? }
struct Item: Codable { var id: String; var stageId: String; var name: String; var start: String; var end: String? }

/// 공연 하나. 분은 행사일 0시 기준
struct Slot: Identifiable {
    let id, name, stageId, stage, color, start: String
    let end: String?
    let startMin: Int, endMin: Int?
    let picked: Bool
    /// 종료 미표기면 40분으로 그린다
    var drawnEnd: Int { endMin ?? startMin + 40 }
    var time: String { "\(start)–\(end ?? "")" }
}

/// 위젯이 쓰기 좋게 계산해 둔 행사
struct Show {
    let id, title: String
    let day: Date
    let stages: [Stage], colors: [String: String], slots: [Slot]
    let first: Int, last: Int

    init?(_ e: Event) {
        guard let date = e.tt.date, let day = Show.parse(date), !e.tt.items.isEmpty else { return nil }
        let h0 = e.tt.dayStartHour, picks = Set(e.picks), stages = Dictionary(e.tt.stages.map { ($0.id, $0) }, uniquingKeysWith: { a, _ in a })
        func mins(_ s: String) -> Int? {
            let p = s.split(separator: ":").compactMap { Int($0) }
            return p.count == 2 ? (p[0] < h0 ? p[0] + 24 : p[0]) * 60 + p[1] : nil
        }
        slots = e.tt.items.compactMap { i in
            guard let s = mins(i.start), let st = stages[i.stageId] else { return nil }
            return Slot(id: i.id, name: i.name, stageId: i.stageId, stage: st.hall ?? st.name, color: e.colors[i.stageId] ?? "#2ff551", start: i.start, end: i.end, startMin: s, endMin: i.end.flatMap(mins), picked: picks.contains(i.id))
        }.sorted { $0.startMin < $1.startMin }
        guard let a = slots.map(\.startMin).min(), let b = slots.map(\.drawnEnd).max() else { return nil }
        id = e.id; title = e.tt.title; self.day = day; self.stages = e.tt.stages; colors = e.colors
        first = a / 60 * 60; last = max((b + 59) / 60 * 60, a / 60 * 60 + 60)
    }

    static func parse(_ s: String) -> Date? {
        let p = s.split(separator: "-").compactMap { Int($0) }
        return p.count == 3 ? Calendar.current.date(from: DateComponents(year: p[0], month: p[1], day: p[2])) : nil
    }
    func minute(_ now: Date) -> Int { Int((now.timeIntervalSince(day) / 60).rounded(.down)) }
    func date(_ minute: Int) -> Date { day.addingTimeInterval(Double(minute) * 60) }
    var picked: [Slot] { slots.filter(\.picked) }
    /// 지금 보고 있을 공연: 겹치면 나중에 시작한 것
    func current(_ m: Int) -> Slot? { picked.last { $0.startMin <= m && m < $0.drawnEnd } }
    func next(_ m: Int) -> Slot? { picked.first { $0.startMin > m } }

    /// 잠금화면 한 줄: 스테이지마다 지금 공연, 쉬는 중이면 다음 공연. 다 끝났으면 slot 이 없다
    struct Row: Identifiable { let id, label: String; let slot: Slot?; let live: Bool }
    func rows(_ m: Int, limit: Int = 4) -> [Row] {
        let names = labels
        let all = zip(stages, names).map { st, name -> Row in
            let mine = slots.filter { $0.stageId == st.id }
            if let now = mine.last(where: { $0.startMin <= m && m < $0.drawnEnd }) { return Row(id: st.id, label: name, slot: now, live: true) }
            return Row(id: st.id, label: name, slot: mine.first { $0.startMin > m }, live: false)
        }
        if all.count <= limit { return all }
        // 스테이지가 많으면 고른 공연, 진행 중, 곧 시작하는 순서로 고르고, 보이는 차례는 시간표와 같게 둔다
        func rank(_ r: Row) -> Int { r.slot.map { ($0.picked ? 0 : 20_000) + (r.live ? 0 : 10_000) + $0.startMin } ?? 99_999 }
        let keep = Set(all.sorted { rank($0) < rank($1) }.prefix(limit).map(\.id))
        return all.filter { keep.contains($0.id) }
    }
    /// 좁은 칸에 쓸 스테이지 이름: 홀이 모두 다르면 홀, 아니면 서로 다른 첫 낱말, 마지막 낱말, 전체 순서
    var labels: [String] {
        let halls = stages.compactMap(\.hall), words = stages.map { $0.name.split(separator: " ").map(String.init) }
        for list in [halls, words.compactMap(\.first), words.compactMap(\.last)] where list.count == stages.count && Set(list).count == stages.count { return list }
        return stages.map(\.name)
    }

    /// 진행 중이거나 가장 가까운 행사. 다 지났으면 가장 최근 것
    static func choose(_ p: Payload?, now: Date) -> Show? {
        let all = (p?.events ?? []).compactMap(Show.init).sorted { $0.date($0.first) < $1.date($1.first) }
        return all.first { $0.date($0.last) > now } ?? all.last
    }
    /// 위젯을 다시 그릴 때: 행사 중에는 5분마다, 그 전후에는 시작·끝에 한 번
    func moments(from now: Date) -> [Date] {
        let m = minute(now)
        if m >= last { return [now] }
        let from = max(first, (m / 5 + 1) * 5), edges = slots.flatMap { [$0.startMin, $0.drawnEnd] }.filter { $0 > m }
        return [now] + Set(Array(stride(from: from, through: last, by: 5)) + edges).sorted().map(date)
    }
}

/// 앱과 위젯이 같이 보는 저장소
enum Store {
    /// 무료 계정 도구(AltStore, Sideloadly)는 그룹 이름을 바꿔 서명하므로 실제로 서명된 이름을 읽는다
    static let group: String = {
        let fallback = "group.io.github.giyoooon.festi"
        guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"), let data = try? Data(contentsOf: url),
              let a = data.range(of: Data("<?xml".utf8)), let b = data.range(of: Data("</plist>".utf8)), a.lowerBound < b.upperBound,
              let plist = try? PropertyListSerialization.propertyList(from: data[a.lowerBound..<b.upperBound], format: nil) as? [String: Any],
              let rights = plist["Entitlements"] as? [String: Any], let groups = rights["com.apple.security.application-groups"] as? [String] else { return fallback }
        return groups.first { $0.contains("festi") } ?? groups.first ?? fallback
    }()
    private static var file: URL? { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)?.appendingPathComponent("festi.json") }
    static func load() -> Payload? { file.flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode(Payload.self, from: $0) } }
    /// 내용이 바뀌었을 때만 true
    static func save(_ data: Data) -> Bool {
        guard let file, (try? JSONDecoder().decode(Payload.self, from: data)) != nil, (try? Data(contentsOf: file)) != data else { return false }
        // 잠긴 화면에서도 위젯이 읽을 수 있어야 한다
        return (try? data.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])) != nil
    }
}
