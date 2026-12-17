from playwright.sync_api import sync_playwright
import pathlib
base = pathlib.Path("docs/design/component-sheet.html").resolve().as_uri()
with sync_playwright() as p:
    b = p.chromium.launch()
    for theme, width, name in (("light", 1280, "components-light.png"), ("dark", 1280, "components-dark.png"), ("light", 390, "components-mobile-light.png"), ("dark", 390, "components-mobile-dark.png"), ("light", 768, "components-tablet-light.png"), ("dark", 768, "components-tablet-dark.png")):
        page = b.new_page(viewport={"width": width, "height": 900}, device_scale_factor=1)
        page.goto(base + "?theme=" + theme, wait_until="networkidle")
        page.wait_for_timeout(500)
        page.screenshot(path="docs/screenshots/" + name, full_page=True)
        page.close()
    b.close()
print("screenshots written")
