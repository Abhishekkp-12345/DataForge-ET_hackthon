import asyncio
import sys
import os

if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')

from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, args=["--no-sandbox"])
        context = await browser.new_context(viewport={"width": 1440, "height": 900})
        page = await context.new_page()

        errors = []

        # Capture FULL stack trace from page errors
        page.on("pageerror", lambda err: errors.append(f"[PAGE_ERROR] {err}"))
        page.on("console", lambda msg: errors.append(f"[CONSOLE {msg.type.upper()}] {msg.text}") if msg.type in ("error", "warning") else None)

        print("Loading app...")
        await page.goto("http://localhost:8000", wait_until="networkidle", timeout=30000)
        await page.wait_for_timeout(2000)

        print("\n-- Errors after initial load --")
        for e in errors:
            print(e)
        errors.clear()

        # Login
        await page.fill("#login-email", "admin@drishti.gov")
        await page.fill("#login-password", "password123")
        await page.click("button[type='submit']")
        await page.wait_for_timeout(4500)

        print("\n-- Errors after login --")
        for e in errors:
            print(e)
        errors.clear()

        # Navigate every tab and collect errors per tab
        tabs = ["dashboard","citizen","threat","copilot","currency","graph","geo","cases","ai-monitor","scam","fusion","predict"]
        for tab in tabs:
            await page.evaluate(f"""
                const btn = document.querySelector(`.nav-item[data-tab='{tab}']`);
                if (btn) btn.click();
            """)
            await page.wait_for_timeout(2500)
            tab_errors = [e for e in errors]
            errors.clear()
            if tab_errors:
                print(f"\n-- Errors on tab: {tab} --")
                for e in tab_errors:
                    print(e)
            else:
                print(f"[PASS] Tab '{tab}' -- no errors")

        await browser.close()
        print("\nDone.")

if __name__ == "__main__":
    asyncio.run(main())
