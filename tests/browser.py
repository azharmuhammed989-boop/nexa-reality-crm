"""Optional end-to-end smoke test. Uses disposable local browser contexts."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

entry = Path(os.getenv("CRM_ENTRY", Path(__file__).resolve().parents[1] / "index.html"))
with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width in (390, 1440):
        context = browser.new_context(viewport={"width": width, "height": 860})
        p = context.new_page()
        p.set_default_timeout(3000)
        errors = []
        p.on("pageerror", lambda err: errors.append(str(err)))
        p.on("dialog", lambda d: d.accept() if d.type == "confirm" else
             (errors.append(d.message), d.dismiss()))

        def go(page):
            p.click(f'nav [data-page="{page}"]')
            assert p.locator("h1").inner_text() == page
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")

        p.goto(entry.resolve().as_uri())
        assert p.locator(".metric strong").all_text_contents() == ["7", "3", "4"]
        go("Leads")
        p.select_option("#deal", label="Sale")
        assert p.locator("button.row").count() == 4
        p.fill("input[type=search]", "Rohan")
        assert p.locator("button.row").count() == 1
        go("Follow-ups")
        p.select_option("#status", label="Overdue")
        assert p.locator(".task").count() == 1
        p.locator("#switch:visible, [data-switch]:visible").click()
        assert p.locator(".metric strong").all_text_contents() == ["0", "0", "0"]
        go("Properties")
        p.click("#add")
        p.fill("[name=name]", "Example Flat")
        p.fill("[name=location]", "Kaloor")
        p.select_option("[name=deal]", label="Rental")
        p.fill("[name=amount]", "31000")
        p.fill("[name=owner]", "Example owner")
        p.get_by_text("Save property", exact=True).click()
        assert p.locator("button.row").count() == 1
        go("Leads")
        p.click("#add")
        p.fill("[name=name]", "Test <client>")
        p.fill("[name=location]", "Kaloor")
        p.select_option("[name=deal]", label="Rental")
        p.select_option("[name=property]", index=1)
        p.fill("[name=due]", "2020-01-02")
        p.fill("[name=notes]", "Review sample")
        p.get_by_text("Save lead", exact=True).click()
        p.reload()
        assert p.locator(".metric strong").all_text_contents() == ["1", "1", "1"]
        go("Backup")
        with p.expect_download() as event:
            p.click("#export")
        backup = Path(tmp) / "test.json"
        event.value.save_as(backup)
        go("Follow-ups")
        p.click(".task")
        p.click("#done")
        assert p.locator(".task").count() == 0
        go("Properties")
        p.click("button.row")
        p.click("#remove")
        go("Leads")
        p.click("button.row")
        assert not p.input_value("[name=property]")
        p.click("#remove")
        go("Backup")
        p.set_input_files("#import", backup)
        p.wait_for_selector("#toast:text('Backup restored')")
        go("Leads")
        assert "Test <client>" in p.locator("button.row").inner_text()
        p.click("button.row")
        assert p.input_value("[name=property]")
        p.select_option("[name=stage]", label="Won")
        p.get_by_text("Save lead", exact=True).click()
        go("Dashboard")
        assert p.locator(".metric strong").all_text_contents() == ["0", "0", "1"]
        assert not errors, errors
        print(f"{width}px passed")
        context.close()
    browser.close()
