import asyncio
import sys
import os

# Force UTF-8 on Windows
if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')

from playwright.async_api import async_playwright

SCREENSHOTS_DIR = os.path.dirname(os.path.abspath(__file__))
REPORT = []
CONSOLE_ERRORS = []
NETWORK_ERRORS = []

def log(msg):
    print(msg, flush=True)
    REPORT.append(msg)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, args=["--no-sandbox"])
        context = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            ignore_https_errors=True
        )

        page = await context.new_page()
        page.on("console", lambda msg: CONSOLE_ERRORS.append(f"[{msg.type.upper()}] {msg.text}") if msg.type in ("error","warning") else None)
        page.on("pageerror", lambda err: CONSOLE_ERRORS.append(f"[PAGE_ERROR] {err}"))
        page.on("requestfailed", lambda req: NETWORK_ERRORS.append(f"[FAILED] {req.method} {req.url} -- {req.failure}"))
        page.on("response", lambda resp: NETWORK_ERRORS.append(f"[404] {resp.url}") if resp.status == 404 else None)

        log("=" * 60)
        log("DRISHTI v4.1 -- AUTOMATED QA VERIFICATION")
        log("=" * 60)

        # ── 1. LOGIN PAGE ──────────────────────────────────────────
        log("\n[MODULE 1] Login Page")
        await page.goto("http://localhost:8000", wait_until="networkidle", timeout=30000)
        await page.wait_for_timeout(2000)
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "01_login.png"), full_page=True)
        log("  [PASS] Screenshot captured: 01_login.png")

        sw = await page.evaluate("document.documentElement.scrollWidth")
        cw = await page.evaluate("document.documentElement.clientWidth")
        log(f"  {'[FAIL] HORIZONTAL SCROLL DETECTED' if sw > cw + 5 else '[PASS] No horizontal scroll'} ({sw}px / {cw}px viewport)")

        # ── LOGIN ──────────────────────────────────────────────────
        await page.fill("#login-email", "admin@drishti.gov")
        await page.fill("#login-password", "password123")
        await page.click("button[type='submit']")
        await page.wait_for_timeout(4500)
        log("  [PASS] Login submitted — waiting for app to load...")

        # ── HELPER: navigate to tab ────────────────────────────────
        async def go_tab(tab_id):
            await page.evaluate(f"""
                const btn = document.querySelector(`.nav-item[data-tab='{tab_id}']`);
                if (btn) btn.click();
            """)
            await page.wait_for_timeout(2500)

        async def check_scroll(label):
            sw = await page.evaluate("document.documentElement.scrollWidth")
            cw = await page.evaluate("document.documentElement.clientWidth")
            status = "[FAIL] Horizontal scroll" if sw > cw + 5 else "[PASS] No horizontal scroll"
            log(f"  {status} on {label} ({sw}/{cw}px)")
            return sw <= cw + 5

        # ── 2. ADMIN COMMAND CENTRE ────────────────────────────────
        log("\n[MODULE 2] Command Centre / Admin Dashboard")
        await go_tab("dashboard")
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "04_admin_dashboard.png"), full_page=True)
        await check_scroll("Admin Dashboard")
        log("  [PASS] Screenshot: 04_admin_dashboard.png")

        # ── 3. CITIZEN SHIELD ──────────────────────────────────────
        log("\n[MODULE 3] Citizen Shield -- KAVACH")
        await go_tab("citizen")
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "02_citizen_top.png"), full_page=False)
        await check_scroll("Citizen Shield")

        # Click first 3 quick-action cards
        cards = await page.query_selector_all(".kavach-action-card")
        log(f"  Found {len(cards)} quick-action cards")
        for i, card in enumerate(cards[:3]):
            try:
                await card.click(timeout=3000)
                await page.wait_for_timeout(600)
                log(f"  [PASS] Quick action card #{i+1} clicked")
            except Exception as ex:
                log(f"  [FAIL] Quick action card #{i+1}: {ex}")

        await page.wait_for_timeout(1000)
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "02_citizen_full.png"), full_page=True)
        log("  [PASS] Screenshot: 02_citizen_full.png")

        # Send KAVACH chat message
        chat_input = await page.query_selector("#kavach-input, .modern-chat-input, [placeholder*='Message']")
        if chat_input:
            await chat_input.fill("I received a suspicious UPI request. Can you help?")
            send_btn = await page.query_selector(".modern-send-btn, button[onclick*='sendKavach'], button[onclick*='sendChat']")
            if send_btn:
                await send_btn.click()
                await page.wait_for_timeout(3500)
                log("  [PASS] KAVACH chat message sent")
            else:
                log("  [WARN] KAVACH send button not found by selector")
        else:
            log("  [WARN] KAVACH chat input not found")
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "02_citizen_chat.png"), full_page=True)
        log("  [PASS] Screenshot: 02_citizen_chat.png")

        # Click Escalate to Officer
        try:
            escalate = page.get_by_text("Escalate to Officer").first
            await escalate.click(timeout=5000)
            await page.wait_for_timeout(1500)
            log("  [PASS] Escalate to Officer clicked")
        except Exception as ex:
            log(f"  [WARN] Escalate: {ex}")
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "02_citizen_escalate.png"), full_page=True)

        # ── 4. THREAT INTELLIGENCE ─────────────────────────────────
        log("\n[MODULE 4] Threat Intelligence")
        await go_tab("threat")
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "05_threat_dashboard.png"), full_page=True)
        await check_scroll("Threat Dashboard")
        log("  [PASS] Screenshot: 05_threat_dashboard.png")

        # ── 5. OFFICER COPILOT ─────────────────────────────────────
        log("\n[MODULE 5] Officer AI Copilot")
        await go_tab("copilot")
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "06_copilot.png"), full_page=True)
        await check_scroll("Officer Copilot")

        copilot_input = await page.query_selector("#copilot-input")
        if copilot_input:
            await copilot_input.fill("Show fraud trends in Maharashtra")
            # press Enter
            await copilot_input.press("Enter")
            await page.wait_for_timeout(3500)
            log("  [PASS] Copilot query sent via Enter key")
        else:
            log("  [WARN] #copilot-input not found")
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "06_copilot_chat.png"), full_page=True)
        log("  [PASS] Screenshot: 06_copilot.png / 06_copilot_chat.png")

        # ── 6. COUNTERFEIT SCANNER ─────────────────────────────────
        log("\n[MODULE 6] Counterfeit Currency Scanner")
        await go_tab("currency")
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "07_counterfeit_scanner.png"), full_page=True)
        await check_scroll("Currency Scanner")
        log("  [PASS] Screenshot: 07_counterfeit_scanner.png")

        # ── 7. FRAUD GRAPH ─────────────────────────────────────────
        log("\n[MODULE 7] Fraud Network Graph")
        await go_tab("graph")
        await page.wait_for_timeout(2500)
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "08_fraud_graph.png"), full_page=True)
        await check_scroll("Fraud Graph")
        log("  [PASS] Screenshot: 08_fraud_graph.png")

        # ── 8. GEO INTELLIGENCE ────────────────────────────────────
        log("\n[MODULE 8] Geo Intelligence Map")
        await go_tab("geo")
        await page.wait_for_timeout(3000)
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "09_geo_intelligence.png"), full_page=True)
        await check_scroll("Geo Intelligence")
        log("  [PASS] Screenshot: 09_geo_intelligence.png")

        # ── 9. CASE MANAGEMENT ─────────────────────────────────────
        log("\n[MODULE 9] Case Management")
        await go_tab("cases")
        await page.wait_for_timeout(2000)
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "10_cases.png"), full_page=True)
        await check_scroll("Case Management")
        log("  [PASS] Screenshot: 10_cases.png")

        # ── 10. AI MONITOR ─────────────────────────────────────────
        log("\n[MODULE 10] AI Monitor")
        await go_tab("ai-monitor")
        await page.wait_for_timeout(2000)
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "11_ai_monitor.png"), full_page=True)
        await check_scroll("AI Monitor")
        log("  [PASS] Screenshot: 11_ai_monitor.png")

        # ── 11. SCAM DETECTOR ──────────────────────────────────────
        log("\n[MODULE 11] Scam / Digital Arrest Detector")
        await go_tab("scam")
        await page.wait_for_timeout(2000)
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "12_scam_detector.png"), full_page=True)
        await check_scroll("Scam Detector")
        log("  [PASS] Screenshot: 12_scam_detector.png")

        # ── 12. INTEL FUSION ───────────────────────────────────────
        log("\n[MODULE 12] Intel Fusion Engine")
        await go_tab("fusion")
        await page.wait_for_timeout(2000)
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "13_intel_fusion.png"), full_page=True)
        await check_scroll("Intel Fusion")
        log("  [PASS] Screenshot: 13_intel_fusion.png")

        # ── 13. PREDICTIVE ANALYTICS ───────────────────────────────
        log("\n[MODULE 13] Predictive Analytics")
        await go_tab("predict")
        await page.wait_for_timeout(2000)
        await page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "14_predict.png"), full_page=True)
        await check_scroll("Predictive Analytics")
        log("  [PASS] Screenshot: 14_predict.png")

        # ── ERRORS SUMMARY ─────────────────────────────────────────
        log("\n" + "=" * 60)
        log("CONSOLE ERRORS / WARNINGS:")
        ignore_keywords = ["favicon", "socket.io", "net::ERR_ABORTED", "mongodb"]
        filtered_console = [e for e in CONSOLE_ERRORS if not any(k in e for k in ignore_keywords)]
        if filtered_console:
            for e in filtered_console:
                log(f"  {e}")
        else:
            log("  [PASS] NONE -- Clean console")

        log("\nFAILED / 404 NETWORK REQUESTS:")
        filtered_net = [e for e in NETWORK_ERRORS if not any(k in e for k in ["favicon","socket","hot-update"])]
        if filtered_net:
            for e in filtered_net:
                log(f"  {e}")
        else:
            log("  [PASS] NONE -- No failed network requests")

        log("\n" + "=" * 60)
        log("QA SCAN COMPLETE")
        log("=" * 60)

        with open(os.path.join(SCREENSHOTS_DIR, "qa_report.txt"), "w", encoding="utf-8") as f:
            f.write("\n".join(REPORT))
        log("Report saved to qa_report.txt")

        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
