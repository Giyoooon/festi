import SwiftUI

extension Color {
    init(hex: String) {
        let v = UInt32(hex.dropFirst(), radix: 16) ?? 0xffffff
        self.init(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
    static let slot = Color(hex: "#1c211f"), line = Color(hex: "#2f3633"), soft = Color(hex: "#bcc6c0"), pick = Color(hex: "#ff3ea5")
}

func clock(_ minute: Int) -> String { String(format: "%02d:%02d", minute / 60 % 24, minute % 60) }

/// 잠금화면 네모: 지금 공연과 진행 막대, 다음 공연
struct LockView: View {
    let show: Show?, now: Date
    var body: some View {
        if let show {
            let m = show.minute(now), cur = show.current(m), next = show.next(m)
            VStack(alignment: .leading, spacing: 2) {
                if let cur {
                    HStack(spacing: 4) { Text(cur.name).font(.system(size: 16, weight: .bold)).lineLimit(1).minimumScaleFactor(0.7); Spacer(minLength: 2); Text(cur.end.map { "~" + $0 } ?? "끝 미표기").font(.system(size: 13, weight: .semibold)).monospacedDigit().fixedSize() }
                    if let end = cur.endMin { Bar(part: Double(m - cur.startMin) / Double(max(1, end - cur.startMin))) }
                    if let next { Text("다음 \(next.start) \(next.name)").font(.system(size: 13, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.8) }
                    else { Text("마지막 공연 · \(cur.stage)").font(.system(size: 13)).lineLimit(1) }
                } else if let next {
                    Text(m < show.first - 720 ? show.title : "다음 \(next.start)").font(.system(size: 13, weight: .semibold)).lineLimit(1)
                    Text(next.name).font(.system(size: 17, weight: .bold)).lineLimit(1).minimumScaleFactor(0.7)
                    Text(m < show.first - 720 ? "\(show.day.formatted(.dateTime.month(.defaultDigits).day().locale(Locale(identifier: "ko_KR")))) \(next.start)" : next.stage).font(.system(size: 13)).lineLimit(1)
                } else {
                    Text(show.title).font(.system(size: 14, weight: .bold)).lineLimit(2)
                    Text(show.picked.isEmpty ? "볼 공연을 골라 주세요" : "고른 공연이 모두 끝났습니다").font(.system(size: 12)).lineLimit(1).minimumScaleFactor(0.8)
                }
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        } else { Text("FESTI 앱을 한 번 열어 주세요").font(.system(size: 13, weight: .semibold)).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading) }
    }
}

/// 잠금화면 네모: 스테이지마다 한 줄. 진행 중이면 이름과 ~끝 시간, 쉬는 중이면 흐리게 다음 공연과 시작 시간. 고른 공연은 ✓
struct StagesView: View {
    let show: Show?, now: Date
    var body: some View {
        if let show {
            let rows = show.rows(show.minute(now)), playing = rows.contains(where: \.live), size: CGFloat = rows.count > 3 ? 12.5 : 14
            if rows.allSatisfy({ $0.slot == nil }) { LockView(show: show, now: now) } else {
                VStack(alignment: .leading, spacing: 0) {
                    ForEach(rows) { r in
                        HStack(spacing: 4) {
                            Text(r.label).font(.system(size: 8.5, weight: .semibold).width(.condensed)).lineLimit(1).minimumScaleFactor(0.6).frame(width: 42, alignment: .leading).opacity(0.75)
                            if let s = r.slot {
                                if s.picked { Image(systemName: "checkmark").font(.system(size: 9, weight: .black)) }
                                Text(s.name).font(.system(size: size, weight: s.picked ? .heavy : .semibold).width(s.name.count > 11 ? .condensed : .standard)).lineLimit(1).minimumScaleFactor(0.65)
                                Spacer(minLength: 0)
                                Text(r.live ? s.end.map { "~" + $0 } ?? "진행 중" : s.start).font(.system(size: 11.5, weight: .semibold)).monospacedDigit().fixedSize()
                            } else { Text("끝").font(.system(size: size, weight: .semibold)); Spacer(minLength: 0) }
                        }
                        .opacity(r.live || !playing ? 1 : 0.6).frame(maxHeight: .infinity)
                    }
                }
            }
        } else { LockView(show: nil, now: now) }
    }
}

struct Bar: View {
    let part: Double
    var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) { Capsule().opacity(0.3); Capsule().frame(width: max(4, g.size.width * min(1, max(0, part)))) }
        }.frame(height: 5)
    }
}

/// 잠금화면 시계 위 한 줄
func inlineText(_ show: Show?, _ now: Date) -> String {
    guard let show else { return "FESTI" }
    let m = show.minute(now)
    if let n = show.next(m) { return "\(n.start) \(n.name)" }
    return show.current(m).map { "지금 \($0.name)" } ?? show.title
}

/// 칸 안의 이름과 시간. 낮은 칸(30분 공연)은 한 줄에 나란히
struct SlotText: View {
    let s: Slot, h: CGFloat
    var body: some View {
        if h < 13 {
            HStack(spacing: 2) {
                Text(s.name).font(.system(size: min(8.5, h * 0.78), weight: .bold)).lineLimit(1).minimumScaleFactor(0.7)
                Spacer(minLength: 0)
                Text(s.time).font(.system(size: 6.2, weight: .semibold)).tracking(-0.2).monospacedDigit().lineLimit(1).fixedSize()
            }
        } else {
            VStack(alignment: .leading, spacing: h < 16 ? -1.5 : -0.5) {
                Text(s.name).font(.system(size: min(9.5, h * 0.53), weight: .bold).width(s.name.count > 14 ? .condensed : .standard)).lineLimit(1).minimumScaleFactor(0.6)
                Text(s.time).font(.system(size: min(7.5, max(6.2, h * 0.4)), weight: .semibold)).tracking(-0.2).monospacedDigit().lineLimit(1)
            }.fixedSize(horizontal: false, vertical: true)
        }
    }
}

/// 홈 화면 큰 위젯: 전체 시간표, 고른 공연 강조, 지금 막대
struct BoardView: View {
    let show: Show?, now: Date
    var body: some View {
        if let show { board(show) } else { Text("FESTI 앱을 한 번 열면 시간표가 나옵니다").font(.system(size: 14, weight: .semibold)).foregroundStyle(.white).multilineTextAlignment(.center).frame(maxWidth: .infinity, maxHeight: .infinity) }
    }
    func board(_ show: Show) -> some View {
        let m = show.minute(now), span = CGFloat(show.last - show.first)
        return GeometryReader { g in
            let axis: CGFloat = 24, head: CGFloat = 16, gap: CGFloat = 2, n = CGFloat(show.stages.count)
            let col = (g.size.width - axis - gap * (n - 1)) / n, tall = g.size.height - head - 4
            let y = { (v: Int) -> CGFloat in head + CGFloat(v - show.first) / span * tall }
            ZStack(alignment: .topLeading) {
                ForEach(Array(show.stages.enumerated()), id: \.element.id) { i, st in
                    VStack(spacing: 2) {
                        Text(st.name).font(.system(size: 8, weight: .bold)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.6)
                        Capsule().fill(Color(hex: show.colors[st.id] ?? "#ffffff")).frame(width: 16, height: 2)
                    }.frame(width: col, height: head - 3).offset(x: axis + CGFloat(i) * (col + gap))
                }
                ForEach(Array(stride(from: show.first, through: show.last, by: 60)), id: \.self) { v in
                    Rectangle().fill(Color.line).frame(width: g.size.width - axis, height: 0.5).offset(x: axis, y: y(v))
                    Text(String(format: "%02d", v / 60 % 24)).font(.system(size: 9, weight: .bold)).monospacedDigit().foregroundStyle(v % 1440 == 0 ? Color.white : .soft).frame(width: axis - 4, height: 10, alignment: .trailing).offset(y: y(v) - 5)
                }
                // 막대가 이름과 시간을 덮지 않게 칸보다 먼저 그리고, 진행 중인 칸에는 바탕과 글자 사이에 다시 그린다
                if m >= show.first && m <= show.last {
                    Rectangle().fill(Color.pick.opacity(0.75)).frame(width: g.size.width, height: 1.5).offset(y: y(m) - 0.75)
                }
                ForEach(show.slots) { s in
                    if let i = show.stages.firstIndex(where: { $0.id == s.stageId }) {
                        let h = max(6, y(s.drawnEnd) - y(s.startMin) - 1), color = Color(hex: s.color), past = m >= s.drawnEnd && m < show.last   // 끝난 공연은 어둡게, 글자는 읽히게
                        HStack(spacing: 0) {
                            if !s.picked { color.opacity(past ? 0.5 : 1).frame(width: 2) }
                            SlotText(s: s, h: h).foregroundStyle(past ? Color(hex: "#98a29d") : s.picked ? .black : .white).padding(.leading, 3).padding(.trailing, 2)
                            Spacer(minLength: 0)
                        }
                        .frame(width: col, height: h).background { Color.black; if s.picked { color.opacity(past ? 0.22 : 1) } else { Color.slot.opacity(past ? 0.6 : 1) }; if m >= s.startMin && m < s.drawnEnd { Color.clear.overlay(alignment: .top) { Color.pick.opacity(0.75).frame(height: 1.5).offset(y: y(m) - y(s.startMin) - 1.25) } } }.clipShape(RoundedRectangle(cornerRadius: 2.5))
                        .overlay { if s.picked { RoundedRectangle(cornerRadius: 2.5).stroke(past ? color.opacity(0.6) : .white, lineWidth: 1) } }
                        .offset(x: axis + CGFloat(i) * (col + gap), y: y(s.startMin) + 0.5)
                    }
                }
                if m >= show.first && m <= show.last {
                    Text(clock(m)).font(.system(size: 8, weight: .heavy)).tracking(-0.3).foregroundStyle(.black).lineLimit(1).minimumScaleFactor(0.8).frame(width: axis - 1, height: 12).background(Color.pick, in: RoundedRectangle(cornerRadius: 2)).offset(y: y(m) - 6)
                }
            }
        }
    }
}
