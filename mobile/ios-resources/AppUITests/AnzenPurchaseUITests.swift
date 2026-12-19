import StoreKitTest
import XCTest

/// Reproduces App Review's path on a fresh install, signed out (iPad Air 11-inch first):
///   test1: Pro -> 「Proにする」 -> Apple's sheet -> Cancel -> app keeps running -> retry opens the sheet again.
///   test2: Pro -> 「Proにする」 -> sheet -> buy -> 「Pro 利用中」 -> 「購入を復元」 -> relaunch -> still Pro.
/// Runs the real app build against the production API and RevenueCat. Only StoreKit is
/// served by Anzen.storekit (the scheme's StoreKit configuration). Nothing is mocked in JS.
/// XCTest runs methods in name order, so test1 runs first on the freshly erased simulator.
/// Each step prints `ANZEN_STAGE <name> PASS|FAIL <detail>` for the CI summary.
final class AnzenPurchaseUITests: XCTestCase {
    private let app = XCUIApplication()
    private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    /// StoreKit's purchase sheet runs out of process; on recent iOS it is hosted here.
    private let storeUI = XCUIApplication(bundleIdentifier: "com.apple.ios.StoreKitUIService")
    private var shot = 0
    private let buyLabels = "{'Subscribe','購読','購読する','Confirm','確認','Purchase','購入','購入する','Buy','続ける','Continue'}"
    private let cancelLabels = "{'Cancel','キャンセル','Close','閉じる'}"
    private let proActive = NSPredicate(format: "label == %@ OR label BEGINSWITH %@", "Pro 利用中", "Pro になりました")

    /// Local StoreKit test session for the simulator (Anzen.storekit is bundled with this test target).
    /// The scheme also names the file, but xcodebuild does not always apply it to UI tests.
    private var storeKit: SKTestSession?

    override func setUp() {
        continueAfterFailure = true
        app.launchArguments += ["-AppleLanguages", "(ja)", "-AppleLocale", "ja_JP"]
        do {
            let session = try SKTestSession(configurationFileNamed: "Anzen")
            session.resetToDefaultState()
            session.disableDialogs = false
            session.askToBuyEnabled = false
            session.storefront = "JPN"
            storeKit = session
            print("ANZEN_SKTEST ready transactions=\(session.allTransactions().count)")
        } catch {
            print("ANZEN_SKTEST unavailable \(error)")
        }
    }

    private func stage(_ name: String, _ ok: Bool, _ detail: String = "") {
        print("ANZEN_STAGE \(name) \(ok ? "PASS" : "FAIL") \(detail)")
        XCTAssertTrue(ok, "stage \(name) failed \(detail)")
    }

    private func capture(_ name: String) {
        shot += 1
        let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        attachment.name = String(format: "%02d-%@", shot, name)
        attachment.lifetime = .keepAlways
        add(attachment)
        print("ANZEN_STEP \(attachment.name ?? name)")
    }

    /// Visible labels from one accessibility snapshot (a single query, unlike live elements).
    private func labels(_ root: XCUIApplication, limit: Int) -> String {
        guard let top = try? root.snapshot() else { return "<no snapshot>" }
        var out: [String] = []; var queue: [XCUIElementSnapshot] = [top]
        while !queue.isEmpty && out.count < limit {
            let node = queue.removeFirst()
            if !node.label.isEmpty { out.append("\(node.elementType.rawValue):\(node.label)") }
            queue.append(contentsOf: node.children)
        }
        return String(out.joined(separator: " | ").prefix(1500))
    }

    /// One line per screen so the CI log tail shows what the test could see.
    private func describe(_ tag: String) {
        print("ANZEN_SEEN \(tag) state=\(app.state.rawValue) webViews=\(app.webViews.count) alerts=\(springboard.alerts.count) \(labels(app, limit: 120))")
    }

    /// System permission prompts (notifications, location) sit above the app. Decline them.
    private func declineSystemAlerts() {
        for _ in 0..<3 {
            let alert = springboard.alerts.firstMatch
            guard alert.exists else { return }
            print("ANZEN_ALERT \(alert.label)")
            let no = alert.buttons.matching(NSPredicate(format: "label IN {'許可しない','Don’t Allow',\"Don't Allow\",'今はしない','Not Now'}")).firstMatch
            if no.exists { no.tap() } else { alert.buttons.element(boundBy: 0).tap() }
            RunLoop.current.run(until: Date().addingTimeInterval(1))
        }
    }

    private func element(_ predicate: NSPredicate, in root: XCUIApplication) -> XCUIElement? {
        let match = root.descendants(matching: .any).matching(predicate).firstMatch
        return match.exists ? match : nil
    }

    private func wait(for predicate: NSPredicate, in roots: [XCUIApplication], timeout: TimeInterval) -> XCUIElement? {
        let deadline = Date().addingTimeInterval(timeout)
        repeat {
            for root in roots { if let found = element(predicate, in: root) { return found } }
            RunLoop.current.run(until: Date().addingTimeInterval(0.5))
        } while Date() < deadline
        return nil
    }

    private func control(_ label: String, prefix: Bool) -> NSPredicate {
        prefix
            ? NSPredicate(format: "(elementType == %d OR elementType == %d) AND label BEGINSWITH %@", XCUIElement.ElementType.button.rawValue, XCUIElement.ElementType.link.rawValue, label)
            : NSPredicate(format: "(elementType == %d OR elementType == %d) AND label == %@", XCUIElement.ElementType.button.rawValue, XCUIElement.ElementType.link.rawValue, label)
    }

    private func tapWebControl(_ label: String, prefix: Bool = false, timeout: TimeInterval = 30) -> Bool {
        guard let target = wait(for: control(label, prefix: prefix), in: [app], timeout: timeout) else {
            print("ANZEN_MISSING \(label)")
            return false
        }
        if !target.isHittable { app.swipeUp() }
        target.tap()
        return true
    }

    /// Launch (fresh or relaunch) and wait for the web view.
    private func start(_ tag: String) -> Bool {
        app.launch()
        let loaded = app.webViews.firstMatch.waitForExistence(timeout: 60)
        RunLoop.current.run(until: Date().addingTimeInterval(6))
        declineSystemAlerts()
        capture("\(tag)-launched")
        describe("\(tag)-launched")
        return loaded
    }

    /// Top bar 「Pro」 -> Pro screen with the purchase button.
    private func openProScreen(_ tag: String) -> Bool {
        guard tapWebControl("Pro") else { return false }
        let priced = wait(for: NSPredicate(format: "label BEGINSWITH %@ OR label == %@", "Proにする（月額", "Pro 利用中"), in: [app], timeout: 30)
        print("ANZEN_BUTTON \(tag) \(priced?.label ?? "<none>")")
        declineSystemAlerts()
        capture("\(tag)-pro-screen")
        describe("\(tag)-pro-screen")
        return wait(for: control("Proにする", prefix: true), in: [app], timeout: 5) != nil || priced != nil
    }

    /// Tap 「Proにする」 and wait for Apple's out-of-process sheet. Only system UI counts.
    private func tapBuyAndWaitForSheet(_ tag: String, button: String = "Proにする") -> (Bool, Double, String) {
        guard tapWebControl(button, prefix: true) else { return (false, 0, "button missing") }
        let started = Date()
        let sheetMarker = NSPredicate(format: "(elementType == %d AND label IN \(buyLabels)) OR label CONTAINS[c] 'Environment: Xcode' OR label CONTAINS[c] 'Environment: Sandbox'", XCUIElement.ElementType.button.rawValue)
        var sheet: XCUIElement?
        var systemAlert = false
        let deadline = Date().addingTimeInterval(45)
        repeat {
            sheet = element(sheetMarker, in: storeUI) ?? element(sheetMarker, in: springboard)
            systemAlert = springboard.alerts.count > 0
            if sheet != nil || systemAlert { break }
            RunLoop.current.run(until: Date().addingTimeInterval(0.5))
        } while Date() < deadline
        RunLoop.current.run(until: Date().addingTimeInterval(1.5))
        let seconds = Date().timeIntervalSince(started)
        let opened = sheet != nil || systemAlert
        capture(opened ? "\(tag)-purchase-sheet" : "\(tag)-NO-PURCHASE-SHEET")
        print("ANZEN_STOREUI \(tag) \(storeUI.state.rawValue) \(labels(storeUI, limit: 60))")
        print("ANZEN_SPRINGBOARD \(tag) \(labels(springboard, limit: 60))")
        if !opened { describe("\(tag)-after-tap") }
        let marker = sheet?.label ?? (systemAlert ? "system alert: " + springboard.alerts.firstMatch.label : "<none>")
        if marker.contains("Sign in to Apple Account") {
            print("ANZEN_ENV \(tag) StoreKit asked for a real Apple Account: the local StoreKit configuration was not applied")
        }
        print("ANZEN_RESULT \(tag) sheet=\(opened) seconds=\(String(format: "%.1f", seconds)) marker=\(marker)")
        return (opened, seconds, marker)
    }


    /// Apple's sheet lives in another process; re-resolving the element at tap time can fail.
    /// Find it once in a snapshot (which throws instead of failing the test) and tap its center on screen.
    private func findSystemButton(_ names: [String], in root: XCUIApplication) -> (String, CGRect)? {
        guard let tree = try? root.snapshot() else { return nil }
        var stack: [XCUIElementSnapshot] = [tree]
        while let node = stack.popLast() {
            if node.elementType == .button, names.contains(node.label), node.frame.width > 1 { return (node.label, node.frame) }
            stack.append(contentsOf: node.children)
        }
        return nil
    }

    private func tapSystemButton(_ names: [String], timeout: TimeInterval, fallback: CGVector? = nil) -> String? {
        let deadline = Date().addingTimeInterval(timeout)
        repeat {
            for root in [springboard, storeUI] where root.state != .notRunning && root.state != .unknown {
                if let (label, frame) = findSystemButton(names, in: root) {
                    springboard.coordinate(withNormalizedOffset: .zero)
                        .withOffset(CGVector(dx: frame.midX, dy: frame.midY)).tap()
                    print("ANZEN_TAP \(label) at \(Int(frame.midX)),\(Int(frame.midY))")
                    return label
                }
            }
            // The sheet is found by query but not in a snapshot: tap where Apple draws it on this iPad
            // (measured from the run's screenshot of the 820x1180 screen).
            if let point = fallback, sheetVisible() {
                springboard.coordinate(withNormalizedOffset: point).tap()
                print("ANZEN_TAP \(names.first ?? "?") by position \(point.dx),\(point.dy)")
                return (names.first ?? "?") + " (position)"
            }
            RunLoop.current.run(until: Date().addingTimeInterval(0.5))
        } while Date() < deadline
        return nil
    }

    private func sheetVisible() -> Bool {
        let marker = NSPredicate(format: "elementType == %d AND label IN \(buyLabels)", XCUIElement.ElementType.button.rawValue)
        return element(marker, in: springboard) != nil || element(marker, in: storeUI) != nil
    }

    private let subscribePoint = CGVector(dx: 0.4994, dy: 0.6095)
    private let closePoint = CGVector(dx: 0.7218, dy: 0.3818)

    private let buyNames = ["Subscribe","購読","購読する","Confirm","確認","Purchase","購入","購入する","Buy","続ける","Continue"]
    private let cancelNames = ["Cancel","キャンセル","Close","閉じる"]
    private let doneNames = ["OK","了解","完了","Done"]

    private func dismissDone(timeout: TimeInterval) {
        _ = tapSystemButton(doneNames, timeout: timeout)
    }

    /// Cancel in Apple's sheet must leave the app running and allow another attempt.
    func test1CancelThenRetry() {
        stage("t1-launch", start("t1"))
        stage("t1-pro-screen", openProScreen("t1"))
        let (opened, seconds, marker) = tapBuyAndWaitForSheet("t1")
        stage("t1-sheet", opened, String(format: "%.1fs %@", seconds, marker))
        guard opened else { return }
        if tapSystemButton(cancelNames, timeout: 10, fallback: closePoint) == nil {
            print("ANZEN_MISSING sheet cancel button; swiping the sheet down")
        }
        RunLoop.current.run(until: Date().addingTimeInterval(3))
        dismissDone(timeout: 3)
        capture("t1-after-cancel")
        describe("t1-after-cancel")
        let retryLabel = NSPredicate(format: "(elementType == %d OR elementType == %d) AND (label BEGINSWITH %@ OR label == %@)", XCUIElement.ElementType.button.rawValue, XCUIElement.ElementType.link.rawValue, "Proにする", "再試行")
        let back = wait(for: retryLabel, in: [app], timeout: 20)
        let notice = element(NSPredicate(format: "label CONTAINS %@", "キャンセル"), in: app)?.label ?? ""
        stage("t1-cancel-returns", app.state == .runningForeground && back != nil, "state=\(app.state.rawValue) button=\(back?.label ?? "<none>") notice=\(notice)")
        let (again, seconds2, marker2) = tapBuyAndWaitForSheet("t1-retry", button: back?.label ?? "Proにする")
        stage("t1-retry-sheet", again, String(format: "%.1fs %@", seconds2, marker2))
        if again { _ = tapSystemButton(cancelNames, timeout: 10, fallback: closePoint) }
        RunLoop.current.run(until: Date().addingTimeInterval(2))
        dismissDone(timeout: 3)
    }

    /// Buy, see Pro, restore, relaunch and still see Pro.
    func test2PurchaseRestoreRelaunch() {
        stage("t2-launch", start("t2"))
        stage("t2-pro-screen", openProScreen("t2"))
        let (opened, seconds, marker) = tapBuyAndWaitForSheet("t2")
        stage("t2-sheet", opened, String(format: "%.1fs %@", seconds, marker))
        guard opened else {
            // Record what the app says and whether waiting and 「再試行」 recovers.
            let notice = element(NSPredicate(format: "label CONTAINS %@ OR label CONTAINS %@", "保留中", "できませんでした"), in: app)?.label ?? "<none>"
            print("ANZEN_NOTICE t2 \(notice)")
            RunLoop.current.run(until: Date().addingTimeInterval(20))
            let (later, s3, m3) = tapBuyAndWaitForSheet("t2-later", button: "再試行")
            stage("t2-retry-after-20s", later, String(format: "%.1fs %@", s3, m3))
            if later { _ = tapSystemButton(cancelNames, timeout: 10, fallback: closePoint) }
            return
        }

        if let label = tapSystemButton(buyNames, timeout: 15, fallback: subscribePoint) {
            stage("t2-confirm", true, label)
        } else {
            stage("t2-confirm", false, "sheet confirm button missing")
        }
        RunLoop.current.run(until: Date().addingTimeInterval(2))
        capture("t2-after-confirm")
        dismissDone(timeout: 20)

        let pro = wait(for: proActive, in: [app], timeout: 60)
        capture(pro == nil ? "t2-after-purchase-not-pro" : "t2-pro-active")
        if pro == nil { describe("t2-after-purchase-not-pro") }
        stage("t2-pro-active", pro != nil, pro?.label ?? "")

        let restoreTapped = tapWebControl("購入を復元")
        RunLoop.current.run(until: Date().addingTimeInterval(1))
        dismissDone(timeout: 8)
        let restored = wait(for: NSPredicate(format: "label == %@ OR label CONTAINS %@ OR label CONTAINS %@", "Pro 利用中", "復元できる有効な購読はありません", "購入を復元できませんでした"), in: [app], timeout: 45)
        capture("t2-after-restore")
        if restored?.label != "Pro 利用中" { describe("t2-after-restore") }
        stage("t2-restore", restoreTapped && restored?.label == "Pro 利用中", restored?.label ?? "<none>")

        app.terminate()
        RunLoop.current.run(until: Date().addingTimeInterval(2))
        stage("t2-relaunch", start("t2-relaunch"))
        _ = tapWebControl("Pro")
        let still = wait(for: proActive, in: [app], timeout: 45)
        capture(still == nil ? "t2-relaunch-not-pro" : "t2-relaunch-pro")
        if still == nil { describe("t2-relaunch-not-pro") }
        stage("t2-relaunch-pro", still != nil, still?.label ?? "")
    }
}
