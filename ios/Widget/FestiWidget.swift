import SwiftUI
import WidgetKit

struct Entry: TimelineEntry { let date: Date; let show: Show? }

/// 시간표는 기기 안에 있어서 통신하지 않는다. 그릴 시각을 한꺼번에 정해 두면 iOS 가 때맞춰 바꾼다
struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: .now, show: nil) }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) { completion(Entry(date: .now, show: Show.choose(Store.load(), now: .now))) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let now = Date.now, show = Show.choose(Store.load(), now: now)
        completion(Timeline(entries: (show?.moments(from: now) ?? [now]).map { Entry(date: $0, show: show) }, policy: show.map { $0.date($0.last) > now } == true ? .atEnd : .never))
    }
}

struct NowView: View {
    @Environment(\.widgetFamily) var family
    let entry: Entry
    var body: some View {
        Group {
            if family == .accessoryInline { Text(inlineText(entry.show, entry.date)) } else { LockView(show: entry.show, now: entry.date) }
        }
        .containerBackground(.clear, for: .widget)
        .widgetURL(link(entry.show))
    }
}
func link(_ show: Show?) -> URL? { show.flatMap { URL(string: "festi://schedule/" + $0.id) } }

struct NowWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "now", provider: Provider()) { NowView(entry: $0) }
            .configurationDisplayName("지금과 다음").description("고른 공연 중 지금 공연과 다음 공연").supportedFamilies([.accessoryRectangular, .accessoryInline])
    }
}
struct StagesWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "stages", provider: Provider()) { e in StripView(show: e.show, now: e.date).containerBackground(.clear, for: .widget).widgetURL(link(e.show)) }
            .configurationDisplayName("지금 시간대").description("지금부터 한 시간 반을 스테이지별로. 고른 공연은 진하게").supportedFamilies([.accessoryRectangular])
    }
}
struct BoardWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "board", provider: Provider()) { e in BoardView(show: e.show, now: e.date).padding(12).containerBackground(.black, for: .widget).widgetURL(link(e.show)) }
            .configurationDisplayName("전체 시간표").description("모든 공연과 지금 시각. 고른 공연은 색으로 표시").supportedFamilies([.systemLarge]).contentMarginsDisabled()
    }
}

struct WindowWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: Entry
    var body: some View { WindowView(show: entry.show, now: entry.date, across: family == .systemMedium).padding(12).containerBackground(.black, for: .widget).widgetURL(link(entry.show)) }
}
struct WindowWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "window", provider: Provider()) { WindowWidgetView(entry: $0) }
            .configurationDisplayName("지금 시간대").description("지금부터 두세 시간을 크게. 고른 공연은 색으로 표시").supportedFamilies([.systemLarge, .systemMedium]).contentMarginsDisabled()
    }
}

@main struct FestiWidgets: WidgetBundle { var body: some Widget { StagesWidget(); NowWidget(); WindowWidget(); BoardWidget() } }
