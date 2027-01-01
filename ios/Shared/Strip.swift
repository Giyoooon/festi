import SwiftUI

extension Show {
    /// 한두 글자 스테이지 이름. 첫 낱말, 마지막 낱말의 머리글자 순서로 서로 다른 것을 찾고, 없으면 번호
    var initials: [String] {
        let words = stages.map { $0.name.uppercased().split(separator: " ").map(String.init) }
        for n in 1...2 {
            for pick in [words.map { $0.first ?? "" }, words.map { $0.last ?? "" }] {
                let list = pick.map { String($0.prefix(n)) }
                if Set(list).count == stages.count && !list.contains("") { return list }
            }
        }
        return stages.indices.map { String($0 + 1) }
    }
}

/// 잠금화면 네모: 지금 막대를 왼쪽에 고정하고 앞으로 85분을 자른 시간표. 스테이지 세 줄, 칸마다 이름과 시간
struct StripView: View {
    let show: Show?, now: Date
    private let rail: CGFloat = 12, span = 85
    var body: some View {
        if let show {
            let m = show.minute(now), rows = show.rows(m, limit: 3)
            if m < show.first - 720 || rows.allSatisfy({ $0.slot == nil }) { LockView(show: show, now: now) } else { strip(show, m, rows) }
        } else { LockView(show: nil, now: now) }
    }
    func strip(_ show: Show, _ m: Int, _ rows: [Show.Row]) -> some View {
        let names = Dictionary(zip(show.stages.map(\.id), show.initials), uniquingKeysWith: { a, _ in a })
        return GeometryReader { g in
            let gap: CGFloat = 2, h = (g.size.height - gap * CGFloat(rows.count - 1)) / CGFloat(rows.count), x0 = rail + 3, wide = g.size.width
            let x = { (v: Int) -> CGFloat in x0 + CGFloat(v - m) / CGFloat(span) * (wide - x0) }
            ZStack(alignment: .topLeading) {
                ForEach(Array(rows.enumerated()), id: \.element.id) { i, row in
                    let top = CGFloat(i) * (h + gap), near = show.slots.filter { $0.stageId == row.id && $0.drawnEnd > m && $0.startMin < m + span - 4 }
                    Text(names[row.id] ?? "").font(.system(size: 10, weight: .bold)).lineLimit(1).minimumScaleFactor(0.6).frame(width: rail - 1, height: h).opacity(row.live ? 1 : 0.7).offset(y: top)
                    ForEach(Array(near.enumerated()), id: \.element.id) { j, s in
                        let a = max(x0, x(s.startMin)), w = max(3, min(wide, x(s.drawnEnd)) - a - 1)
                        // 끝나 가는 공연의 글자는 다음 공연 앞 빈 곳까지 이어 쓴다
                        let limit = s.startMin <= m ? (j + 1 < near.count ? x(near[j + 1].startMin) - 2 : wide) - a : w
                        block(s, live: s.startMin <= m, cut: s.drawnEnd > m + span, w: w, room: max(w, limit), h: h).offset(x: a, y: top)
                    }
                    if near.isEmpty {
                        Text(row.slot.map { "\($0.start) \($0.name)" } ?? "끝").font(.system(size: 11, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.7).opacity(0.6).frame(width: wide - x0 - 4, height: h, alignment: .leading).offset(x: x0 + 4, y: top)
                    }
                }
                Capsule().frame(width: 2.4, height: g.size.height).offset(x: rail)
            }
        }
    }
    @ViewBuilder func block(_ s: Slot, live: Bool, cut: Bool, w: CGFloat, room: CGFloat, h: CGFloat) -> some View {
        let a: CGFloat = live ? 0 : 5, b: CGFloat = cut ? 0 : 5
        let plate = UnevenRoundedRectangle(topLeadingRadius: a, bottomLeadingRadius: a, bottomTrailingRadius: b, topTrailingRadius: b)
        let text = label(s, live: live, w: w, room: room)
        if s.picked {
            // 잠금화면은 밝기만 남기고 색을 바꾸므로, 검은 글자 대신 칸에서 글자를 뚫는다. 글자가 남은 시간보다 길면 넘친 만큼 옅은 바탕을 잇는다
            text.blendMode(.destinationOut).frame(minWidth: w, minHeight: h, maxHeight: h, alignment: .leading)
                .background(alignment: .leading) { Rectangle().opacity(0.66); Rectangle().frame(width: w) }
                .clipShape(plate).compositingGroup().frame(width: room, height: h, alignment: .leading)
        } else {
            ZStack(alignment: .leading) { plate.opacity(live ? 0.3 : 0.17).frame(width: w, height: h); text.opacity(live ? 1 : 0.85) }.frame(width: room, height: h, alignment: .leading)
        }
    }
    func label(_ s: Slot, live: Bool, w: CGFloat, room: CGFloat) -> some View {
        let time = live ? s.end.map { "~" + $0 } ?? s.start + "–" : w < 62 ? s.start : s.time
        return VStack(alignment: .leading, spacing: -1) {
            if room >= 36 { ViewThatFits(in: .horizontal) { name(s, .standard); name(s, .condensed) } }
            Text(time).font(.system(size: 9.5, weight: .semibold)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.7)
        }.padding(.leading, 4).padding(.trailing, room < 36 ? 1 : 3)
    }
    func name(_ s: Slot, _ width: Font.Width) -> some View {
        (s.picked ? Text(Image(systemName: "checkmark")).font(.system(size: 8.5, weight: .black)) + Text(" " + s.name) : Text(s.name))
            .font(.system(size: 12, weight: s.picked ? .heavy : .bold).width(width)).lineLimit(1).minimumScaleFactor(0.65)
    }
}
