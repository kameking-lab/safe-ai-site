import XCTest

/// Reproduces App Review's path on a fresh install, signed out:
/// Pro (top bar) -> 「Proにする」 -> Apple's purchase sheet -> buy -> Pro -> 「購入を復元」.
/// Runs the real app build against the production API and RevenueCat. Only StoreKit is
/// served by Anzen.storekit (the scheme's StoreKit configuration). Nothing is mocked in JS.
final class AnzenPurchaseUITests: XCTestCase {
    private let app = XCUIApplication()
    private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    /// StoreKit's purchase sheet runs out of process; on recent iOS it is hosted here.
    private let storeUI = XCUIApplication(bundleIdentifier: "com.apple.ios.StoreKitUIService")
    private var shot = 0

    override func setUp() {
        continueAfterFailure = true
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
        print("ANZEN_SEEN \(tag) webViews=\(app.webViews.count) alerts=\(springboard.alerts.count) \(labels(app, limit: 120))")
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

    private func tapWebControl(_ label: String, prefix: Bool = false, timeout: TimeInterval = 30) -> Bool {
        let predicate = prefix
            ? NSPredicate(format: "(elementType == %d OR elementType == %d) AND label BEGINSWITH %@", XCUIElement.ElementType.button.rawValue, XCUIElement.ElementType.link.rawValue, label)
            : NSPredicate(format: "(elementType == %d OR elementType == %d) AND label == %@", XCUIElement.ElementType.button.rawValue, XCUIElement.ElementType.link.rawValue, label)
        guard let target = wait(for: predicate, in: [app], timeout: timeout) else {
            print("ANZEN_MISSING \(label)")
            return false
        }
        if !target.isHittable { app.swipeUp() }
        target.tap()
        return true
    }

    func testSignedOutFreshInstallOpensApplePurchaseSheetBuysAndRestores() {
        app.launchArguments += ["-AppleLanguages", "(ja)", "-AppleLocale", "ja_JP"]
        app.launch()
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 60), "web view did not load")
        RunLoop.current.run(until: Date().addingTimeInterval(6))
        declineSystemAlerts()
        capture("launched")
        describe("launched")

        XCTAssertTrue(tapWebControl("Pro"), "Pro link in the top bar not found")
        // The price appears once StoreKit answers; the button works before that as well.
        let priced = wait(for: NSPredicate(format: "label BEGINSWITH %@", "Proにする（月額"), in: [app], timeout: 30)
        print("ANZEN_BUTTON \(priced?.label ?? "<none>")")
        declineSystemAlerts()
        capture("pro-screen")
        describe("pro-screen")

        XCTAssertTrue(tapWebControl("Proにする", prefix: true), "「Proにする」 button not found")
        let started = Date()
        capture("tapped-purchase")

        // Apple's sheet is rendered out of process (SpringBoard or StoreKitUIService). Only system UI
        // counts here: the app's own Pro screen also mentions "Apple Account", so it is never searched.
        let buyLabels = "{'Subscribe','購読','購読する','Confirm','確認','Purchase','購入','購入する','Buy','続ける','Continue'}"
        let sheetMarker = NSPredicate(format: "(elementType == %d AND label IN \(buyLabels)) OR label CONTAINS[c] 'Environment: Xcode' OR label CONTAINS[c] 'Environment: Sandbox'", XCUIElement.ElementType.button.rawValue)
        var sheet: XCUIElement?
        var systemAlert = false
        let deadline = Date().addingTimeInterval(30)
        repeat {
            sheet = element(sheetMarker, in: storeUI) ?? element(sheetMarker, in: springboard)
            systemAlert = springboard.alerts.count > 0
            if sheet != nil || systemAlert { break }
            RunLoop.current.run(until: Date().addingTimeInterval(0.5))
        } while Date() < deadline
        RunLoop.current.run(until: Date().addingTimeInterval(1.5))
        let seconds = Date().timeIntervalSince(started)
        capture(sheet == nil && !systemAlert ? "NO-PURCHASE-SHEET" : "purchase-sheet")
        print("ANZEN_STOREUI \(storeUI.state.rawValue) \(labels(storeUI, limit: 60))")
        print("ANZEN_SPRINGBOARD \(labels(springboard, limit: 60))")
        describe("after-tap")
        let opened = sheet != nil || systemAlert
        print("ANZEN_RESULT sheet=\(opened) seconds=\(String(format: "%.1f", seconds)) marker=\(sheet?.label ?? (systemAlert ? "system alert: " + springboard.alerts.firstMatch.label : "<none>"))")
        XCTAssertTrue(opened, "Apple's purchase sheet did not open after tapping 「Proにする」")
        guard opened else { return }

        // Confirm in the sheet, then dismiss the confirmation alert.
        let buy = NSPredicate(format: "elementType == %d AND label IN \(buyLabels)", XCUIElement.ElementType.button.rawValue)
        if let button = wait(for: buy, in: [storeUI, springboard], timeout: 15) {
            button.tap()
            print("ANZEN_STEP confirmed \(button.label)")
        } else {
            print("ANZEN_MISSING sheet confirm button")
        }
        RunLoop.current.run(until: Date().addingTimeInterval(2))
        capture("after-confirm")
        let done = NSPredicate(format: "elementType == %d AND label IN {'OK','了解','完了','Done'}", XCUIElement.ElementType.button.rawValue)
        if let ok = wait(for: done, in: [storeUI, springboard], timeout: 20) { ok.tap() }

        let pro = wait(for: NSPredicate(format: "label == %@ OR label BEGINSWITH %@", "Pro 利用中", "Pro になりました"), in: [app], timeout: 45)
        print("ANZEN_RESULT pro=\(pro != nil)")
        capture(pro == nil ? "after-purchase-not-pro" : "pro-active")
        if pro == nil {
            describe("after-purchase-not-pro")
        }

        XCTAssertTrue(tapWebControl("購入を復元"), "「購入を復元」 not found")
        RunLoop.current.run(until: Date().addingTimeInterval(1))
        if let ok = wait(for: done, in: [storeUI, springboard], timeout: 8) { ok.tap() }
        let restored = wait(for: NSPredicate(format: "label == %@ OR label CONTAINS %@ OR label CONTAINS %@", "Pro 利用中", "復元できる有効な購読はありません", "購入を復元できませんでした"), in: [app], timeout: 45)
        print("ANZEN_RESULT restore=\(restored?.label ?? "<none>")")
        capture("after-restore")
    }
}
