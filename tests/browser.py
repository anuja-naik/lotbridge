"""Run after starting the app at localhost:8000."""
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as driver:
    browser = driver.chromium.launch()
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto("http://127.0.0.1:8000")
    def click(name):
        page.get_by_role("button",name=name,exact=True).first.click(timeout=7000)
    expect(page.locator(".decision")).to_contain_text("1,36,000")
    click("Play case study")
    expect(page.locator(".scene")).to_contain_text("cheapest offer")
    click("Close")
    click("Split lots")
    expect(page.locator(".decision")).to_contain_text("1,23,900")
    click("Whole lots")
    expect(page.locator(".decision")).to_contain_text("1,36,000")
    click("Report reader")
    click("Scan example")
    expect(page.locator("#findings")).to_contain_text("QC-421")
    click("Stress lab")
    expect(page.locator(".dial")).to_be_visible()
    click("Material rescue")
    expect(page.locator("main")).to_contain_text("Bhosari pallets")
    click("Overview")
    click("Explore outcomes")
    click("Apply simulated pass")
    expect(page.locator(".decision")).to_contain_text("1,19,000")
    click("Review plan")
    click("Approve as quality officer")
    click("Approve as buyer")
    click("Issue mock RFQs")
    with page.expect_download() as download:
        click("RFQ PDF")
    assert download.value.path().read_bytes().startswith(b"%PDF")
    click("Track shipments")
    for step in ("dispatched","received","accepted","reused"):
        click("Mark "+step)
    expect(page.get_by_text("Closed",exact=True)).to_be_visible()
    click("Impact")
    expect(page.locator("main")).to_contain_text("6 t")
    page.set_viewport_size({"width":390,"height":844})
    click("Overview")
    expect(page.locator(".decision")).to_be_visible()
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
