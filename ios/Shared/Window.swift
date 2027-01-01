import SwiftUI
import WidgetKit

// 지금부터 몇 시간만 잘라 크게 보여 주는 위젯. 글자는 애플 권장대로 11pt 이상(좁아서 줄어드는 이름과 머리글은 예외)

extension Show {
    /// 보여 줄 시간대. 5분마다 화면이 밀리지 않게 30분 단위로 끊고, 막 지난 15~45분을 위에 남긴다
    func window(_ m: Int, hours: Int) -> Range<Int> {
        let len = min(hours * 60, last - first), from = min(max(first, (m - 15) / 30 * 30), last - len)
        return from..<(from + len)
    }
    /// 잘라낸 시간대 뒤에 남은 내 공연. 안에 지금이나 앞으로 볼 공연이 있으면 알릴 필요가 없다
    func later(_ w: Range<Int>, _ m: Int) -> Slot? {
        let mine = picked.filter { $0.drawnEnd > m }
        return mine.contains { $0.startMin < w.upperBound } ? nil : mine.first
    }
}

/// 시간표의 한 칸을 잘라 그린 것. 시간이 잘린 쪽은 모서리를 세워 이어진다는 것을 보인다
struct Piece: View {
    @Environment(\.widgetRenderingMode) var mode
    let s: Slot, m: Int, seen: Range<Int>, size: CGSize, across: Bool, ended: Bool
    var live: Bool { s.startMin <= m && m < s.drawnEnd }
    var past: Bool { m >= s.drawnEnd && !ended }
    var full: CGFloat { across ? size.width : size.height }
    /// 지금 막대가 칸 안에서 지나는 자리
    var cut: CGFloat { CGFloat(m - seen.lowerBound) / CGFloat(max(1, seen.count)) * full }
    var body: some View {
        let color = Color(hex: s.color), tint = mode != .fullColor, r: CGFloat = 5
        let a = s.startMin < seen.lowerBound ? 0 : r, b = s.drawnEnd > seen.upperBound ? 0 : r
        let shape = UnevenRoundedRectangle(topLeadingRadius: a, bottomLeadingRadius: across ? a : b, bottomTrailingRadius: b, topTrailingRadius: across ? b : a)
        // 막대가 글자를 지나지 않게, 막대로 나뉜 두 쪽 가운데 넓은 쪽에 글자를 둔다
        let after = live && full - cut > cut, lead: CGFloat = live ? (after ? cut + 1 : 0) : 0, trail: CGFloat = live ? (after ? 0 : full - cut + 1) : 0
        ZStack(alignment: .topLeading) {
            if tint { Color.white.opacity(s.picked ? 0.34 : 0.1) } else if s.picked { color.opacity(past ? 0.24 : 1) } else { Color.slot.opacity(past ? 0.55 : 1) }
            if !s.picked { color.opacity(past ? 0.5 : 1).frame(width: 3).frame(maxHeight: .infinity) }
            if live { Color.pick.frame(width: across ? 2 : nil, height: across ? nil : 2).offset(x: across ? cut - 1 : 0, y: across ? 0 : cut - 1) }
            label(room: full - lead - trail)
                .foregroundStyle(past ? Color(hex: "#a5afaa") : s.picked && !tint ? .black : .white)
                .padding(across ? .leading : .top, lead).padding(across ? .trailing : .bottom, trail)
        }
        .frame(width: size.width, height: size.height).clipShape(shape)
        .overlay { if s.picked { shape.strokeBorder(past ? color.opacity(0.7) : .white, lineWidth: 1.5) } }
        .widgetAccentable(s.picked)
    }
    func name(_ text: String, _ size: CGFloat, _ lines: Int) -> some View {
        (s.picked ? Text(Image(systemName: "checkmark")).font(.system(size: 9, weight: .black)) + Text(" " + text) : Text(text))
            .font(.system(size: size, weight: s.picked ? .heavy : .bold).width(text.count > 9 || size < 13 ? .condensed : .standard)).lineLimit(lines).minimumScaleFactor(0.6)
    }
    @ViewBuilder func label(room: CGFloat) -> some View {
        let w = across ? room : size.width, h = across ? size.height : room
        if h >= 12 && w >= 26 {
            VStack(alignment: .leading, spacing: 0) {
                let spaced = s.name.contains(" "), timed = h >= 27 && w >= 58
                if !across && h >= 50 && !spaced && s.name.count > 5 && s.name.utf8.count > s.name.count {
                    // 띄어쓰기 없는 긴 한글 이름은 한 줄에 안 들어가면 가운데서 나눈다
                    let half = (s.name.count + 1) / 2
                    ViewThatFits(in: .horizontal) { name(s.name, 13, 1); name(s.name.prefix(half) + "\n" + s.name.dropFirst(half), 13, 2) }
                } else { name(s.name, across && !timed ? 11.5 : 13, spaced && (across ? !timed && h >= 27 : h >= 50) ? 2 : 1) }
                if timed { Text(s.time).font(.system(size: 11, weight: .semibold).width(.condensed)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.85) }
            }
            .padding(.leading, s.picked ? 5 : 7).padding(.trailing, 2).padding(.vertical, across ? 0 : h < 20 ? 0 : 3)
            .frame(width: w, height: h, alignment: across || h < 20 ? .leading : .topLeading)
        }
    }
}

struct WindowView: View {
    let show: Show?, now: Date
    /// 중간 크기: 스테이지가 가로줄, 시간이 왼쪽에서 오른쪽
    var across = false
    var body: some View {
        if let show { if across { rows(show) } else { columns(show) } } else { BoardView(show: nil, now: now) }
    }
    func seen(_ s: Slot, _ w: Range<Int>) -> Range<Int>? {
        let a = max(s.startMin, w.lowerBound), b = min(s.drawnEnd, w.upperBound)
        return a < b ? a..<b : nil
    }
    func now(_ m: Int) -> some View {
        Text(clock(m)).font(.system(size: 11, weight: .heavy).width(.condensed)).monospacedDigit().foregroundStyle(.black).fixedSize().padding(.horizontal, 3).frame(height: 15).background(Color.pick, in: RoundedRectangle(cornerRadius: 4))
    }

    /// 큰 크기: 세로 시간축과 스테이지 열, 3시간
    func columns(_ show: Show) -> some View {
        let m = show.minute(now), w = show.window(m, hours: 3), later = show.later(w, m), live = w.contains(m), halls = show.stages.contains { $0.hall != nil }
        return GeometryReader { g in
            let axis: CGFloat = 34, head: CGFloat = halls ? 33 : 22, foot: CGFloat = later == nil ? 0 : 22, gap: CGFloat = 3, n = CGFloat(show.stages.count)
            let col = (g.size.width - axis - gap * (n - 1)) / n, tall = g.size.height - head - foot
            let y = { (v: Int) -> CGFloat in head + CGFloat(v - w.lowerBound) / CGFloat(w.count) * tall }
            ZStack(alignment: .topLeading) {
                ForEach(Array(show.stages.enumerated()), id: \.element.id) { i, st in
                    VStack(alignment: .leading, spacing: 1) {
                        Text(st.name).font(.system(size: 11, weight: .bold).width(.condensed)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.7)
                        if let hall = st.hall { Text(hall).font(.system(size: 11, weight: .medium).width(.condensed)).foregroundStyle(Color.soft).lineLimit(1).minimumScaleFactor(0.7) }
                        Capsule().fill(Color(hex: show.colors[st.id] ?? "#ffffff")).frame(height: 2)
                    }.frame(width: col, height: head - 4, alignment: .bottomLeading).offset(x: axis + CGFloat(i) * (col + gap))
                }
                ForEach(Array(stride(from: w.lowerBound, to: w.upperBound, by: 30)), id: \.self) { v in
                    Rectangle().fill(Color.line.opacity(v % 60 == 0 ? 1 : 0.55)).frame(width: g.size.width - axis, height: 1).offset(x: axis, y: y(v))
                    if v % 60 == 0 && abs(v - m) > 7 { Text(clock(v)).font(.system(size: 11, weight: .semibold).width(.condensed)).monospacedDigit().foregroundStyle(v % 1440 == 0 ? Color.white : .soft).frame(width: axis - 5, height: 14, alignment: .trailing).offset(y: v == w.lowerBound ? y(v) : y(v) - 7) }
                }
                if live { Color.pick.frame(width: g.size.width - axis + 4, height: 2).offset(x: axis - 4, y: y(m) - 1) }
                ForEach(show.slots) { s in
                    if let i = show.stages.firstIndex(where: { $0.id == s.stageId }), let r = seen(s, w) {
                        Piece(s: s, m: m, seen: r, size: CGSize(width: col, height: max(6, y(r.upperBound) - y(r.lowerBound) - 2)), across: false, ended: m >= show.last).offset(x: axis + CGFloat(i) * (col + gap), y: y(r.lowerBound) + 1)
                    }
                }
                if live { now(m).frame(width: axis - 2, alignment: .trailing).offset(y: y(m) - 7.5) }
                if let later { Text("다음 내 공연 \(later.start) \(later.name)").font(.system(size: 12, weight: .bold)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.8).frame(width: g.size.width - axis, height: 18, alignment: .leading).offset(x: axis, y: g.size.height - 18) }
            }
        }
    }

    /// 중간 크기: 2시간
    func rows(_ show: Show) -> some View {
        let m = show.minute(now), w = show.window(m, hours: 2), live = w.contains(m), list = show.rows(m)
        return GeometryReader { g in
            let side: CGFloat = 50, head: CGFloat = 17, gap: CGFloat = 3, n = CGFloat(list.count), high = (g.size.height - head - gap * (n - 1)) / n, wide = g.size.width - side
            let x = { (v: Int) -> CGFloat in side + CGFloat(v - w.lowerBound) / CGFloat(w.count) * wide }
            ZStack(alignment: .topLeading) {
                ForEach(Array(stride(from: w.lowerBound, to: w.upperBound, by: 30)), id: \.self) { v in
                    Rectangle().fill(Color.line.opacity(v % 60 == 0 ? 1 : 0.55)).frame(width: 1, height: g.size.height - head).offset(x: x(v), y: head)
                    if abs(v - m) > 13 { Text(clock(v)).font(.system(size: 11, weight: .semibold).width(.condensed)).monospacedDigit().foregroundStyle(v % 1440 == 0 ? Color.white : .soft).fixedSize().offset(x: x(v)) }
                }
                if live { Color.pick.frame(width: 2, height: g.size.height - head + 3).offset(x: x(m) - 1, y: head - 3) }
                ForEach(Array(list.enumerated()), id: \.element.id) { i, row in
                    let top = head + CGFloat(i) * (high + gap)
                    Text(row.label).font(.system(size: 11, weight: .bold).width(.condensed)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.75).frame(width: side - 5, height: high, alignment: .leading).offset(y: top)
                    ForEach(show.slots.filter { $0.stageId == row.id }) { s in
                        if let r = seen(s, w) { Piece(s: s, m: m, seen: r, size: CGSize(width: max(6, x(r.upperBound) - x(r.lowerBound) - 2), height: high), across: true, ended: m >= show.last).offset(x: x(r.lowerBound) + 1, y: top) }
                    }
                }
                if live { now(m).frame(width: 40).offset(x: min(max(side - 4, x(m) - 20), g.size.width - 40)) }
            }
        }
    }
}
