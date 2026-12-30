// Fallow on an iPhone or iPad: the built game, carried inside the app and shown in the phone's own web view. Nothing is fetched: every file is answered from the
// app's own bundle under an address that leads nowhere on the network (fallow://app/...), and the app asks for no permission. Pictures, takes and songs are put
// with the app's documents (the Files app shows them under "On My iPhone", Fallow) and offered to be sent on. One file, no Xcode project: ios/build.sh.
import UIKit
import WebKit
import AVFoundation
import os

let SCHEME = "fallow", HOME = "fallow://app/index.html"
let DOCS = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
let TESTING = ProcessInfo.processInfo.arguments.contains("-fallowTest")

// what is said, kept in a small file beside the documents: the test reads it, and so can anyone looking for what went wrong. Every line has the hour, and after it what the page last said of itself (the place,
// the picture's quality, how far the loading was, what the picture weighs) and the memory the phone still allows. The last five starts are kept. The page's word is also written down by itself as it comes,
// so that if the app itself is put out, the next start can say where that was.
final class Journal {
    let url = DOCS.appendingPathComponent("fallow-log.txt"); var n = 0
    let seenAt = DOCS.appendingPathComponent(".fallow-last.txt"), clock = DateFormatter(); var state = ""
    static let mark = "=== "
    init() {
        clock.dateFormat = "yyyy-MM-dd HH:mm:ss"; clock.locale = Locale(identifier: "en_US_POSIX")
        let old = (try? String(contentsOf: url, encoding: .utf8)) ?? "", starts = old.components(separatedBy: "\n" + Journal.mark).filter { !$0.isEmpty }
        let kept = starts.suffix(4).map { s -> String in let t = s.hasPrefix(Journal.mark) ? s : Journal.mark + s; return t.count > 60_000 ? String(t.prefix(8_000)) + "\n...\n" + String(t.suffix(50_000)) : t }.joined(separator: "\n")
        try? (kept + (kept.isEmpty ? "" : "\n") + Journal.mark + clock.string(from: Date()) + "\n").write(to: url, atomically: true, encoding: .utf8)
        if let l = try? String(contentsOf: seenAt, encoding: .utf8), !l.isEmpty, !TESTING { say("the app was put out last time while it was in use, last seen " + l) }
        try? FileManager.default.removeItem(at: seenAt)
    }
    // the page's word on how things stand. Rubbed out when the app is left in the ordinary way
    func stands(_ s: String) { state = s; try? (clock.string(from: Date()) + "  " + s).write(to: seenAt, atomically: true, encoding: .utf8) }
    func leaves() { try? FileManager.default.removeItem(at: seenAt) }
    // the app's own share, and what it may still take before the phone puts it out. The page is a process of its own and the phone will not say what that one holds: the page works that out itself
    var memory: String { var i = task_vm_info_data_t(), c = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<natural_t>.size)
        let ok = withUnsafeMutablePointer(to: &i) { $0.withMemoryRebound(to: integer_t.self, capacity: Int(c)) { task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &c) } } == KERN_SUCCESS
        return (ok ? "app " + String(i.phys_footprint / 1_048_576) + " MB, " : "") + "free to it " + String(os_proc_available_memory() / 1_048_576) + " MB of " + String(ProcessInfo.processInfo.physicalMemory / 1_048_576) }
    func say(_ t: String) { let s = String(clock.string(from: Date()).suffix(8)) + "  " + t + (state.isEmpty ? "" : "   [" + state + "]") + "   (" + memory + ")"; n += s.utf8.count; if n > 400_000 { return }; NSLog("Fallow: %@", s); if let h = try? FileHandle(forWritingTo: url) { h.seekToEndOfFile(); h.write((s + "\n").data(using: .utf8)!); try? h.close() } }
}
let journal = Journal()

// every file the page asks for, from the bundle
final class Files: NSObject, WKURLSchemeHandler {
    let root = Bundle.main.bundleURL.appendingPathComponent("www").standardizedFileURL
    static let types: [String: String] = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "mjs": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8",
        "json": "application/json", "webmanifest": "application/manifest+json", "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp", "ico": "image/x-icon",
        "svg": "image/svg+xml", "glb": "model/gltf-binary", "gltf": "model/gltf+json", "ktx2": "image/ktx2", "wasm": "application/wasm", "wav": "audio/wav", "txt": "text/plain; charset=utf-8", "woff2": "font/woff2"]
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { task.didFailWithError(NSError(domain: "fallow", code: 400)); return }
        var path = url.path; if path.isEmpty || path == "/" { path = "/index.html" }
        let file = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.path), let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            journal.say("missing " + path)
            task.didReceive(HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/plain", "Content-Length": "0"])!); task.didReceive(Data()); task.didFinish(); return
        }
        let type = Files.types[file.pathExtension.lowercased()] ?? "application/octet-stream"
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": type, "Content-Length": String(data.count), "Cache-Control": "no-cache"])!)
        task.didReceive(data); task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class Main: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, UIScrollViewDelegate {
    var web: WKWebView!
    var parts: [Int: (FileHandle, URL)] = [:]
    var ticks = 0
    var falls: [Date] = []
    var conf: WKWebViewConfiguration!
    let wait = UILabel()
    var renewing = false

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .all }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 13 / 255, green: 16 / 255, blue: 18 / 255, alpha: 1)
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Files(), forURLScheme: SCHEME)
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.add(self, name: "fallow")
        // before the page: it is told what it is in, what goes wrong is passed here, and a finger held down selects nothing
        let first = """
        window.FallowIOS = true;
        (function () { var say = function (k, a) { try { webkit.messageHandlers.fallow.postMessage({ op: 'log', s: k + ' ' + Array.prototype.map.call(a, function (x) { return x && x.stack ? x.stack : String(x); }).join(' ').slice(0, 700) }); } catch (e) {} };
          var ce = console.error; console.error = function () { say('error', arguments); ce.apply(console, arguments); };
          addEventListener('error', function (e) { say('pageerror', [e.message, e.filename, e.lineno]); });
          addEventListener('unhandledrejection', function (e) { say('rejection', [e.reason]); });
          document.addEventListener('DOMContentLoaded', function () { var s = document.createElement('style'); s.textContent = '*{-webkit-touch-callout:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}input,textarea{-webkit-user-select:auto}html,body{overscroll-behavior:none}'; document.head.appendChild(s); });
        })();
        """
        c.userContentController.addUserScript(WKUserScript(source: first, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        conf = c
        wait.text = "one moment"; wait.textColor = UIColor(white: 1, alpha: 0.45); wait.font = UIFont(name: "Georgia", size: 17); wait.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(wait)
        NSLayoutConstraint.activate([wait.centerXAnchor.constraint(equalTo: view.centerXAnchor), wait.centerYAnchor.constraint(equalTo: view.centerYAnchor)])
        makeWeb()
        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(away), name: UIApplication.willResignActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(back), name: UIApplication.didBecomeActiveNotification, object: nil)
        journal.say("start " + (Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "?") + " ios " + UIDevice.current.systemVersion + " " + UIDevice.current.model + (TESTING ? " testing" : ""))
        web.load(URLRequest(url: URL(string: HOME)!))
        if TESTING { Timer.scheduledTimer(withTimeInterval: 5, repeats: true) { [weak self] _ in self?.test() } }
    }

    // the view the game is in. It can be put away whole and another made (renew)
    func makeWeb() {
        web = WKWebView(frame: .zero, configuration: conf)
        web.navigationDelegate = self; web.uiDelegate = self
        web.isOpaque = false; web.backgroundColor = view.backgroundColor; web.scrollView.backgroundColor = view.backgroundColor
        web.scrollView.isScrollEnabled = false; web.scrollView.bounces = false; web.scrollView.contentInsetAdjustmentBehavior = .never; web.scrollView.delegate = self
        web.allowsLinkPreview = false; web.allowsBackForwardNavigationGestures = false
        if #available(iOS 16.4, *) { web.isInspectable = true }
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        // inside the notch and the rounded corners, so nothing written at an edge is cut
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([web.leadingAnchor.constraint(equalTo: g.leadingAnchor), web.trailingAnchor.constraint(equalTo: g.trailingAnchor), web.topAnchor.constraint(equalTo: g.topAnchor), web.bottomAnchor.constraint(equalTo: view.bottomAnchor)])
    }
    // begun again with nothing kept of the last one. A page begun again in the same view finds the graphics of the page before it still held, and two games at once are more than a phone will give:
    // that is what sent a choice of a finer picture round and round. The old view goes, the phone is given a little while to take its memory back, and then there is a new one.
    func renew(_ why: String) {
        if renewing { return }; renewing = true; journal.say("a new view: " + why)
        for (_, p) in parts { try? p.0.close() }; parts = [:]
        web.navigationDelegate = nil; web.uiDelegate = nil; web.scrollView.delegate = nil; web.stopLoading(); web.removeFromSuperview(); web = nil
        DispatchQueue.main.asyncAfter(deadline: .now() + (why == "put out" ? 3.5 : 2.2)) { [weak self] in guard let s = self else { return }; s.makeWeb(); s.renewing = false; s.web.load(URLRequest(url: URL(string: HOME)!)) }
    }

    // no pinching the page larger
    func viewForZooming(in scrollView: UIScrollView) -> UIView? { nil }
    func scrollViewWillBeginZooming(_ scrollView: UIScrollView, with view: UIView?) { scrollView.pinchGestureRecognizer?.isEnabled = false }

    @objc func away() { journal.leaves(); web?.evaluateJavaScript("window.fallowAway && fallowAway(true)", completionHandler: nil) }
    @objc func back() { try? AVAudioSession.sharedInstance().setActive(true); web?.evaluateJavaScript("window.fallowAway && fallowAway(false)", completionHandler: nil) }

    // ---- what the page says to the app: a line for the journal, or a file in pieces
    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let d = m.body as? [String: Any], let op = d["op"] as? String else { return }
        if op == "log" { journal.say("page: " + (d["s"] as? String ?? "")); return }
        if op == "state" { journal.stands(String((d["s"] as? String ?? "").prefix(200))); return }
        if op == "anew" { renew(d["s"] as? String ?? "asked for"); return }
        if op == "share" { offer(journal.url); return }
        guard let id = d["id"] as? Int else { return }
        if op == "begin" {
            var name = ((d["name"] as? String) ?? "fallow").replacingOccurrences(of: "/", with: "-").replacingOccurrences(of: ":", with: "-"); if name.isEmpty || name.hasPrefix(".") { name = "fallow" }
            var url = DOCS.appendingPathComponent(name), k = 1
            while FileManager.default.fileExists(atPath: url.path) { k += 1; let e = (name as NSString).pathExtension, b = (name as NSString).deletingPathExtension; url = DOCS.appendingPathComponent(b + " " + String(k) + (e.isEmpty ? "" : "." + e)) }
            FileManager.default.createFile(atPath: url.path, contents: nil); if let h = try? FileHandle(forWritingTo: url) { parts[id] = (h, url) }
        } else if op == "piece", let p = parts[id], let b = d["b"] as? String, let data = Data(base64Encoded: b) { p.0.write(data) }
        else if op == "end", let p = parts[id] {
            try? p.0.close(); parts[id] = nil; journal.say("kept " + p.1.lastPathComponent)
            if TESTING { return }
            offer(p.1)
        }
    }
    // the phone's own sheet for sending a file on
    func offer(_ url: URL) {
            let s = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            if let pop = s.popoverPresentationController { pop.sourceView = view; pop.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1); pop.permittedArrowDirections = [] }
            present(s, animated: true)
    }

    // ---- the page stays the page; a link to the world opens in the phone's browser
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = a.request.url else { decisionHandler(.cancel); return }
        if url.scheme == SCHEME || url.scheme == "blob" || url.scheme == "about" || url.scheme == "data" { decisionHandler(.allow); return }
        if url.scheme == "https" || url.scheme == "http" || url.scheme == "mailto" { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = a.request.url, url.scheme == "https" || url.scheme == "http" { UIApplication.shared.open(url) }; return nil
    }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { journal.say("page loaded") }
    func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { journal.say("page failed " + e.localizedDescription) }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { journal.say("page failed early " + e.localizedDescription) }
    // if the phone takes the page's memory away, it is begun again rather than left blank; the game keeps itself every twenty seconds
    // (the page itself goes back to the low picture if a load at a higher one never finished: quality.js). Put out three times inside two minutes, it is left
    // alone and the reason said, rather than begun again for ever.
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) {
        let now = Date(); falls = falls.filter { now.timeIntervalSince($0) < 120 } + [now]; journal.say("the page was put out by the phone (" + String(falls.count) + ")")
        if falls.count >= 3 { let a = UIAlertController(title: "Fallow", message: "The phone keeps closing the game, most likely for want of memory. Close other apps, then try again.", preferredStyle: .alert); a.addAction(UIAlertAction(title: "Try again", style: .default) { [weak self] _ in self?.falls = []; self?.renew("tried again") }); present(a, animated: true); return }
        renew("put out")
    }

    // ---- the page's three questions
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert); a.addAction(UIAlertAction(title: "OK", style: .default) { _ in done() }); present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in done(false) }); a.addAction(UIAlertAction(title: "OK", style: .default) { _ in done(true) }); present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt m: String, defaultText t: String?, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert); a.addTextField { $0.text = t; $0.keyboardType = .numbersAndPunctuation }
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in done(nil) }); a.addAction(UIAlertAction(title: "OK", style: .default) { _ in done(a.textFields?.first?.text) }); present(a, animated: true)
    }

    // ---- the test (ios/sim.sh starts the app with -fallowTest): walk in when the door is there, and say every five seconds how things stand
    func test() {
        ticks += 1
        let js = """
        (function () { try { var f = window.fallow, e = document.getElementById('enter'), G = f && f.G, A = f && f.A;
          if (e && e.offsetParent && G && !G.started && !window.__went) { window.__went = 1; e.click(); }
          if (G && G.started && A && A.ready && !window.__kept && f.perf && f.perf.ms > 0) { window.__kept = 1; var a = document.createElement('a'); a.download = 'test.txt'; a.href = URL.createObjectURL(new Blob(['a file from the page'])); a.click(); }
          return JSON.stringify({ secure: window.isSecureContext, door: !!(e && e.offsetParent), started: !!(G && G.started), sound: A ? [!!A.ready, A.mode || '', A.ac ? A.ac.state : ''] : null, level: f && f.viz ? +(f.viz.pk || 0).toFixed(4) : null,
            ms: f && f.perf ? +f.perf.ms.toFixed(1) : null, tris: f && f.renderer ? f.renderer.info.render.triangles : null, quality: f && f.Q ? f.Q.name : null, phone: f && f.Q ? !!f.Q.phone : null, touch: document.body.classList.contains('touch'),
            size: [innerWidth, innerHeight, devicePixelRatio], gl: (function () { try { var c = document.createElement('canvas').getContext('webgl2'); return c ? 'webgl2' : 'none'; } catch (x) { return 'threw'; } })(), store: (function () { try { localStorage.setItem('fallow.t', '1'); return localStorage.getItem('fallow.t') === '1'; } catch (x) { return false; } })(), kept: f && f.native ? f.native.kept.length : null });
        } catch (x) { return 'threw ' + x; } })()
        """
        web?.evaluateJavaScript(js) { [weak self] r, e in journal.say("test " + String(self?.ticks ?? 0) + " " + ((r as? String) ?? ("no answer " + (e?.localizedDescription ?? "")))) }
    }
}

@main final class App: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // heard through the loudspeaker or phones whatever the mute switch says, as any instrument is
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: []); try? AVAudioSession.sharedInstance().setActive(true)
        a.isIdleTimerDisabled = true
        let w = UIWindow(frame: UIScreen.main.bounds); w.backgroundColor = UIColor(red: 13 / 255, green: 16 / 255, blue: 18 / 255, alpha: 1); w.rootViewController = Main(); w.makeKeyAndVisible(); window = w
        return true
    }
}
