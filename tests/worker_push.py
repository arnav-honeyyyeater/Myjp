"""Exercise Chrome's push-event delivery with all Myjp tabs closed."""
import os
import shutil
from playwright.sync_api import sync_playwright

url = os.getenv("MYJP_URL", "http://localhost:4301")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),args=["--no-sandbox"])
    ctx = browser.new_context(permissions=["notifications"])
    desk = ctx.new_page()
    desk.goto(url)
    desk.evaluate("navigator.serviceWorker.ready.then(() => true)")
    worker = ctx.service_workers[0]
    blank = ctx.new_page()
    desk.close()
    assert all(p.url == "about:blank" for p in ctx.pages)
    assert worker.evaluate("Notification.permission") == "granted"
    worker.evaluate("fetch('/assets/mark.svg').then(response=>response.text())")
    worker.evaluate("self.dispatchEvent(new PushEvent('push'))")
    assert worker.evaluate("""async () => {
      for(let i=0;i<150;i++) {
        if ((await self.registration.getNotifications()).some(n=>n.tag==='myjp-daily-reminder')) return true;
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      return false;
    }""")
    print("PASS the closed-tab worker handled an injected PushEvent and showed its notification with every Myjp tab closed")
    browser.close()
