import SwiftUI
import WebKit
import WidgetKit

@main struct FestiApp: App {
    @State private var web = Web()
    var body: some Scene {
        WindowGroup {
            Page(web: web).ignoresSafeArea(.container, edges: .bottom).background(.black)
                .onOpenURL { if $0.scheme == "festi", $0.host() == "schedule" { web.open(schedule: $0.lastPathComponent) } }
        }
    }
}

struct Page: UIViewRepresentable {
    let web: Web
    func makeUIView(context: Context) -> WKWebView { web.view }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

/// FESTI 사이트를 그대로 띄우고, 시간표와 고른 공연만 받아 위젯에 넘긴다
final class Web: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    static let home = URL(string: "https://giyoooon.github.io/festi/")!
    let view: WKWebView
    override init() {
        let c = WKWebViewConfiguration()
        c.limitsNavigationsToAppBoundDomains = true   // 서비스 워커를 켜려면 필요하다
        view = WKWebView(frame: .zero, configuration: c)
        super.init()
        c.userContentController.add(self, name: "festi")
        view.navigationDelegate = self; view.uiDelegate = self
        view.isOpaque = false; view.backgroundColor = .black; view.allowsBackForwardNavigationGestures = true
        view.load(URLRequest(url: Self.home))
    }
    func open(schedule id: String) {
        guard id.range(of: "^[A-Za-z0-9_-]{1,40}$", options: .regularExpression) != nil else { return }
        view.load(URLRequest(url: Self.home.appending(queryItems: [URLQueryItem(name: "schedule", value: id)])))
    }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        let from = m.frameInfo.securityOrigin
        guard m.frameInfo.isMainFrame, from.protocol == "https", from.host == Self.home.host(), let s = m.body as? String else { return }
        if Store.save(Data(s.utf8)) { WidgetCenter.shared.reloadAllTimelines() }
    }
    private func inside(_ u: URL) -> Bool {
        guard u.scheme == "https", let h = u.host() else { return u.scheme == "about" || u.scheme == "blob" }
        return h == Self.home.host() || h == "kakao.com" || h.hasSuffix(".kakao.com")
    }
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let u = a.request.url, a.targetFrame?.isMainFrame != false, !inside(u) else { return .allow }
        await UIApplication.shared.open(u)   // 다른 사이트는 Safari 에서
        return .cancel
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { if inside(u) { w.load(a.request) } else { UIApplication.shared.open(u) } }
        return nil
    }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }
}
