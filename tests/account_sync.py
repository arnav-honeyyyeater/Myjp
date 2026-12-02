"""Run against a disposable local Myjp stack with email autoconfirm enabled."""
import os
import shutil
from uuid import uuid4
from playwright.sync_api import expect, sync_playwright

url = os.environ.get("MYJP_URL", "http://localhost:4301")
if not url.startswith(("http://localhost:", "http://127.0.0.1:")):
    raise ValueError("Use a disposable loopback test stack")
email = str(uuid4()) + "@example.test"
password = str(uuid4())

def account(page, address, create):
    page.get_by_role("button", name="Study account").click()
    page.get_by_label("Email", exact=True).fill(address)
    page.get_by_label("Password", exact=True).fill(password)
    page.get_by_role("button", name="Create account" if create else "Sign in", exact=True).click()
    expect(page.get_by_text("Signed in as " + address)).to_be_visible()
    page.get_by_role("button", name="Sync now").click()
    expect(page.get_by_role("dialog").get_by_role("status")).to_have_text("Changes synced.")

def close(page):
    page.get_by_role("button", name="Close", exact=True).click()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=["--no-sandbox"])
    first = browser.new_page()
    first.add_init_script("""(() => {
      const endpoint='https://fcm.googleapis.com/fcm/send/test-'+crypto.randomUUID();
      PushManager.prototype.getSubscription=async()=>null;
      PushManager.prototype.subscribe=async()=>({endpoint,unsubscribe:async()=>true});
      Notification.requestPermission=async()=>'granted';
    })()""")
    first.goto(url)
    first.get_by_role("button", name="Beginner", exact=True).first.click()
    first.get_by_label("Offline minutes today").fill("9")
    first.get_by_role("button", name="Log offline study").click()
    first.get_by_role("button", name="い", exact=True).click()
    account(first,email,True)
    first.get_by_role("button", name="Import this device’s guest study history").click()
    expect(first.get_by_role("button", name="Import this device’s guest study history")).to_have_count(0)
    first.get_by_label("Profile name").fill("Aki")
    first.get_by_role("button", name="Save profile").click()
    first.get_by_role("button", name="Sync now").click()
    close(first)
    expect(first.locator("#study-summary")).to_contain_text("9 /")
    other = browser.new_page()
    other.goto(url)
    account(other,email,False)
    expect(other.get_by_label("Profile name")).to_have_value("Aki")
    close(other)
    other.get_by_role("button", name="Continue Beginner Journey").click()
    expect(other.locator("#study-summary")).to_contain_text("9 /")
    expect(other.get_by_text("Next lesson · Hiragana foundations")).to_be_visible()
    other.reload()
    other.wait_for_function("navigator.serviceWorker.controller !== null")
    other.context.set_offline(True)
    other.reload()
    expect(other.locator("#study-summary")).to_contain_text("9 /")
    other.get_by_label("Offline minutes today").fill("1")
    other.get_by_role("button", name="Log offline study").click()
    other.context.set_offline(False)
    other.get_by_role("button", name="Study account").click()
    other.get_by_role("button", name="Sync now").click()
    expect(other.get_by_role("dialog").get_by_role("status")).to_have_text("Changes synced.")
    first.get_by_role("button", name="Study account").click()
    first.get_by_role("button", name="Sync now").click()
    expect(first.locator("#study-summary")).to_contain_text("10 /")
    push = first.get_by_role("button",name="Enable push on this device")
    if push.count():
        push.click()
        first.get_by_role("button",name="Disable push on this device").click()
        push.click()
        expect(first.get_by_role("button",name="Disable push on this device")).to_be_visible()
    first.get_by_role("button", name="Sign out").click()
    expect(first.get_by_role("button", name="Sign in",exact=True)).to_be_visible()
    close(first)
    account(first,str(uuid4())+"@example.test",True)
    close(first)
    first.goto(url)
    expect(first.locator("#study-summary")).to_contain_text("0 /")
    expect(first.get_by_role("button",name="Continue Beginner Journey")).to_have_count(0)
    print("PASS guest import, GoTrue sign-up/sign-in, profile, lesson, offline replay, cross-device sync, sign-out and account isolation")
    browser.close()
