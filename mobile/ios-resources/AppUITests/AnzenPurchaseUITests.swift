import XCTest

/// Reproduces App Review's path on a fresh install, signed out:
/// Pro (top bar) -> 「Proにする」 -> Apple's purchase sheet -> buy -> Pro -> 「購入を復元」.
/// Runs the real app build against the production API and RevenueCat. Only StoreKit is
/// served by Anzen.storekit (the scheme's StoreKit configuration). Nothing is mocked in JS.
final class AnzenPurchaseUITests: XCTestCase {
    private let app = XCUIApplication()
    private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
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
        RunLoop.current.run(until: Date().addingTimeInterval(4))
        capture("launched")

        XCTAssertTrue(tapWebControl("Pro"), "Pro link in the top bar not found")
        // The price appears once StoreKit answers; the button works before that as well.
        let priced = wait(for: NSPredicate(format: "label BEGINSWITH %@", "Proにする（月額"), in: [app], timeout: 30)
        print("ANZEN_BUTTON \(priced?.label ?? "<none>")")
        capture("pro-screen")

        XCTAssertTrue(tapWebControl("Proにする", prefix: true), "「Proにする」 button not found")
        let started = Date()
        capture("tapped-purchase")

        // Apple's sheet is rendered out of process. Accept any of its controls, in either language.
        let sheetMarker = NSPredicate(format: """
            label IN {'Subscribe','購読','購読する','Confirm','確認','Purchase','購入','購入する','Buy'} \
            OR label CONTAINS[c] 'Environment: Xcode' OR label CONTAINS[c] 'Environment: Sandbox' \
            OR label CONTAINS[c] 'Apple Account' OR label CONTAINS 'Apple ID' OR label CONTAINS 'サインイン'
            """)
        let sheet = wait(for: sheetMarker, in: [springboard, app], timeout: 30)
        let seconds = Date().timeIntervalSince(started)
        capture(sheet == nil ? "NO-PURCHASE-SHEET" : "purchase-sheet")
        if sheet == nil {
            print("ANZEN_APP_TREE \(app.debugDescription.prefix(6000))")
            print("ANZEN_SPRINGBOARD_TREE \(springboard.debugDescription.prefix(6000))")
        }
        print("ANZEN_RESULT sheet=\(sheet != nil) seconds=\(String(format: "%.1f", seconds)) marker=\(sheet?.label ?? "<none>")")
        XCTAssertNotNil(sheet, "Apple's purchase sheet did not open after tapping 「Proにする」")
        guard sheet != nil else { return }

        // Confirm in the sheet, then dismiss the confirmation alert.
        let buy = NSPredicate(format: "elementType == %d AND label IN {'Subscribe','購読','購読する','Confirm','確認','Purchase','購入','購入する','Buy'}", XCUIElement.ElementType.button.rawValue)
        if let button = wait(for: buy, in: [springboard, app], timeout: 15) {
            button.tap()
            print("ANZEN_STEP confirmed \(button.label)")
        } else {
            print("ANZEN_MISSING sheet confirm button")
        }
        RunLoop.current.run(until: Date().addingTimeInterval(2))
        capture("after-confirm")
        let done = NSPredicate(format: "elementType == %d AND label IN {'OK','了解','完了','Done'}", XCUIElement.ElementType.button.rawValue)
        if let ok = wait(for: done, in: [springboard, app], timeout: 20) { ok.tap() }

        let pro = wait(for: NSPredicate(format: "label == %@ OR label BEGINSWITH %@", "Pro 利用中", "Pro になりました"), in: [app], timeout: 45)
        print("ANZEN_RESULT pro=\(pro != nil)")
        capture(pro == nil ? "after-purchase-not-pro" : "pro-active")
        if pro == nil {
            let status = app.descendants(matching: .staticText).allElementsBoundByIndex.prefix(80).map { $0.label }.filter { !$0.isEmpty }
            print("ANZEN_TEXT \(status.joined(separator: " | "))")
        }

        XCTAssertTrue(tapWebControl("購入を復元"), "「購入を復元」 not found")
        RunLoop.current.run(until: Date().addingTimeInterval(1))
        if let ok = wait(for: done, in: [springboard, app], timeout: 8) { ok.tap() }
        let restored = wait(for: NSPredicate(format: "label == %@ OR label CONTAINS %@ OR label CONTAINS %@", "Pro 利用中", "復元できる有効な購読はありません", "購入を復元できませんでした"), in: [app], timeout: 45)
        print("ANZEN_RESULT restore=\(restored?.label ?? "<none>")")
        capture("after-restore")
    }
}
