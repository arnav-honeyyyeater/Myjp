import os
import shutil
from datetime import datetime, timedelta, timezone
from time import sleep
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"),args=["--no-sandbox"])
    ctx=b.new_context(timezone_id="UTC",permissions=["notifications"])
    keeper=ctx.new_page()
    p=ctx.new_page()
    p.goto(os.getenv("MYJP_URL", "http://localhost:4300/"))
    p.evaluate("navigator.serviceWorker.ready.then(() => true)")
    worker=ctx.service_workers[0]
    due=(datetime.now(timezone.utc)+timedelta(minutes=1)).replace(second=0,microsecond=0)
    p.locator("#bell").click()
    p.locator("#reminder-time").fill(due.strftime("%H:%M"))
    p.get_by_role("button",name="Enable browser reminders").click()
    expect(p.get_by_role("button",name="Turn off browser reminders")).to_be_visible()
    p.close()
    assert all(x.url=="about:blank" for x in ctx.pages)
    sleep(max(0,(due-datetime.now(timezone.utc)).total_seconds())+2)
    assert worker.evaluate("self.registration.getNotifications().then(x => x.length)") == 0
    p=ctx.new_page()
    p.goto(os.getenv("MYJP_URL", "http://localhost:4300/"))
    p.wait_for_function("JSON.parse(localStorage.getItem('kotoba-study-desk-v1')).reminder.last !== ''")
    assert worker.evaluate("self.registration.getNotifications().then(x => x.length)") == 1
    print("PASS no OS notification with all Myjp tabs closed at scheduled time; one foreground catch-up notification after reopen")
    b.close()
