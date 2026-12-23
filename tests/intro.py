"""Run from the repository root with Python and Playwright."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    for mobile in (True, False):
        policy = 'user-gesture-required' if mobile else 'no-user-gesture-required'
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=[
            '--enable-unsafe-swiftshader', '--autoplay-policy=' + policy])
        size = dict(width=390, height=844) if mobile else dict(width=1280, height=720)
        page = browser.new_page(viewport=size, has_touch=mobile, is_mobile=mobile)
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
        page.goto(url, wait_until='domcontentloaded', timeout=90000)
        video = page.locator('#openingFilm video')
        page.wait_for_function("document.querySelector('#openingFilm video')?.currentTime > 0")
        assert video.bounding_box() == dict(x=0, y=0, **size)
        assert video.evaluate("v => v.playsInline && getComputedStyle(v).objectFit === 'contain'")
        assert video.evaluate("v => v.muted") == mobile
        assert page.evaluate("typeof refreshLiveMarket === 'function'")
        if mobile:
            page.get_by_text('Включить звук', exact=True).tap()
            assert not video.evaluate('v => v.muted')
            page.get_by_text('Пропустить', exact=True).tap()
        else:
            video.evaluate('v => v.playbackRate = 4')
        video.wait_for(state='detached', timeout=90000)
        page.reload(wait_until='domcontentloaded', timeout=90000)
        assert not page.locator('#openingFilm').count()
        print('Passed', size)
        browser.close()
    server.shutdown()
