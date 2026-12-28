import UIKit
import UniformTypeIdentifiers
import WebKit

final class GameViewController: UIViewController, UIDocumentPickerDelegate, WKNavigationDelegate {
    private let resources = Bundle.main.resourceURL!
    private var entry: URL { resources.appendingPathComponent("web/index.html") }
    private var savedGame: URL { URL.applicationSupportDirectory.appendingPathComponent("game.swf") }
    private let instructions = UILabel()
    private let welcome = UIStackView()
    private var webView: WKWebView!
    private var navigation: WKNavigation?
    private var movie: Data?
    private var isImport = false
    private var active = true

    override var prefersStatusBarHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        overrideUserInterfaceStyle = .dark
        view.backgroundColor = UIColor(named: "LaunchBackground")
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.mediaTypesRequiringUserActionForPlayback = []
        webView = WKWebView(frame: view.bounds, configuration: configuration)
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.navigationDelegate = self
        webView.allowsLinkPreview = false
        webView.scrollView.bounces = false
        webView.scrollView.delaysContentTouches = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.isOpaque = false
        webView.isHidden = true
        view.addSubview(webView)
        makeWelcomeScreen()
    }

    private func makeWelcomeScreen() {
        let mint = UIColor(red: 0.56, green: 0.92, blue: 0.81, alpha: 1)
        let symbol = UIImageView(image: UIImage(systemName: "gamecontroller.fill"))
        symbol.preferredSymbolConfiguration = .init(pointSize: 46)
        symbol.tintColor = mint
        let title = UILabel()
        title.text = "Interactive Buddy"
        title.font = .systemFont(ofSize: 31, weight: .bold)
        title.adjustsFontSizeToFitWidth = true
        title.textColor = .white
        instructions.text = "Choose your .swf file once. It stays on this iPhone for offline play."
        instructions.textColor = UIColor.white.withAlphaComponent(0.78)
        instructions.font = .preferredFont(forTextStyle: .body)
        instructions.adjustsFontForContentSizeCategory = true
        instructions.textAlignment = .center
        instructions.numberOfLines = 0

        var style = UIButton.Configuration.filled()
        style.title = "Choose Game"
        style.image = UIImage(systemName: "folder.fill")
        style.imagePadding = 10
        style.cornerStyle = .capsule
        style.baseBackgroundColor = mint
        style.baseForegroundColor = view.backgroundColor
        style.contentInsets = .init(top: 14, leading: 24, bottom: 14, trailing: 24)
        let choose = UIButton(configuration: style)
        choose.addTarget(self, action: #selector(chooseGame), for: .touchUpInside)

        welcome.axis = .vertical
        welcome.alignment = .center
        welcome.spacing = 12
        [symbol, title, instructions, choose].forEach(welcome.addArrangedSubview)
        welcome.setCustomSpacing(24, after: instructions)
        welcome.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(welcome)
        let area = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            welcome.centerXAnchor.constraint(equalTo: area.centerXAnchor),
            welcome.centerYAnchor.constraint(equalTo: area.centerYAnchor),
            welcome.widthAnchor.constraint(lessThanOrEqualTo: area.widthAnchor, constant: -40),
            welcome.widthAnchor.constraint(lessThanOrEqualToConstant: 330)
        ])
    }

    @objc private func chooseGame() {
        let type = UTType(filenameExtension: "swf") ?? .data
        let picker = UIDocumentPickerViewController(forOpeningContentTypes: [type], asCopy: true)
        picker.delegate = self
        present(picker, animated: true)
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        if let url = urls.first { openGame(from: url) }
    }

    func openGame(from selected: URL?) {
        loadViewIfNeeded()
        let defaults = [savedGame, resources.appendingPathComponent("game.swf"),
                        resources.appendingPathComponent("web/game.swf")]
        guard let source = selected ?? defaults.first(where: { FileManager.default.fileExists(atPath: $0.path) })
        else { return }

        let scoped = source.startAccessingSecurityScopedResource()
        defer { if scoped { source.stopAccessingSecurityScopedResource() } }
        guard source.isFileURL, source.pathExtension.lowercased() == "swf",
              let properties = try? source.resourceValues(forKeys: [.fileSizeKey, .isRegularFileKey]),
              properties.isRegularFile == true, let size = properties.fileSize, size <= 32 * 1024 * 1024,
              let bytes = try? Data(contentsOf: source), bytes.count >= 8,
              ["FWS", "CWS", "ZWS"].contains(String(decoding: bytes.prefix(3), as: UTF8.self))
        else {
            showError("Choose a valid Flash game (.swf) up to 32 MB.")
            return
        }
        movie = bytes
        isImport = selected != nil
        loadPlayer()
    }

    private func loadPlayer() {
        welcome.isHidden = true
        webView.isHidden = false
        navigation = webView.loadFileURL(entry, allowingReadAccessTo: entry.deletingLastPathComponent())
    }

    private func showError(_ message: String) {
        navigation = nil
        movie = nil
        webView.stopLoading()
        webView.pauseAllMediaPlayback()
        webView.isHidden = true
        instructions.text = message
        welcome.isHidden = false
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard action.targetFrame?.isMainFrame == true, let url = action.request.url, url.isFileURL,
              url.resolvingSymlinksInPath().path == entry.resolvingSymlinksInPath().path else { return .cancel }
        return .allow
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard navigation === self.navigation, let movie else { return }
        webView.callAsyncJavaScript(
            "await window.playMovie(base64String); return true;",
            arguments: ["base64String": movie.base64EncodedString()], in: nil, in: .page
        ) { [weak self] result in
            guard let self, navigation === self.navigation else { return }
            guard case .success = result else {
                self.showError("This game could not start. Choose another .swf file.")
                return
            }
            if !self.active { self.updateActivity() }
            // Keep the last working import until the replacement actually loads.
            if self.isImport {
                do {
                    try FileManager.default.createDirectory(at: .applicationSupportDirectory,
                                                            withIntermediateDirectories: true)
                    try movie.write(to: self.savedGame, options: .atomic)
                    self.isImport = false
                } catch {
                    self.showError("The game couldn’t be saved on this iPhone. Check available storage and try again.")
                }
            }
        }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                 withError error: Error) {
        if navigation === self.navigation { showError("The offline player could not load. Please try again.") }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if navigation === self.navigation { showError("The offline player could not load. Please try again.") }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if movie != nil { loadPlayer() }
    }

    func setActive(_ value: Bool) {
        guard active != value else { return }
        active = value
        if movie != nil, !webView.isLoading { updateActivity() }
    }

    private func updateActivity() {
        let event = active ? "buddy:foreground" : "buddy:background"
        webView.evaluateJavaScript("window.dispatchEvent(new Event('\(event)'))", completionHandler: nil)
    }
}
