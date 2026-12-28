import UIKit
import WebKit

final class GameViewController: UIViewController, WKNavigationDelegate {
    private let entry = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Game")
    private var active = true

    override var prefersStatusBarHidden: Bool { true }

    override func loadView() {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.mediaTypesRequiringUserActionForPlayback = []

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self
        webView.allowsLinkPreview = false
        webView.scrollView.bounces = false
        webView.scrollView.delaysContentTouches = false
        // The game handles the notch and home indicator with CSS safe-area insets.
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.underPageBackgroundColor = UIColor(named: "LaunchBackground")
        view = webView
        loadGame(in: webView)
    }

    private func loadGame(in webView: WKWebView) {
        guard let entry else {
            let message = UILabel()
            message.text = "Buddy Lab is missing its game files."
            message.textColor = .white
            message.backgroundColor = UIColor(named: "LaunchBackground")
            message.textAlignment = .center
            view = message
            return
        }
        webView.loadFileURL(entry, allowingReadAccessTo: entry.deletingLastPathComponent())
    }

    func setActive(_ value: Bool) {
        guard value != active else { return }
        active = value
        if let webView = viewIfLoaded as? WKWebView, !webView.isLoading {
            updateActivity(in: webView)
        }
    }

    private func updateActivity(in webView: WKWebView) {
        let event = active ? "buddy:foreground" : "buddy:background"
        webView.evaluateJavaScript("window.dispatchEvent(new Event('\(event)'))", completionHandler: nil)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if !active { updateActivity(in: webView) }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let entry, let url = action.request.url, url.isFileURL,
              url.resolvingSymlinksInPath().path == entry.resolvingSymlinksInPath().path else { return .cancel }
        return .allow
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        // WebKit may reclaim its renderer under memory pressure.
        loadGame(in: webView)
    }
}
