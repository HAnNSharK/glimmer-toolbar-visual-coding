"""Optional real browser motion recording (not required to play).
Run python tests/record_browser.py in an environment with Playwright Chromium
and its video encoder. Produces a short, actual WebM in evidence/ only on success.
GLIMMER_TEST_URL may reference the buyer-approved deployment; default serves locally.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,http.server,threading,functools
root=Path(__file__).resolve().parents[1];out=root/'evidence';url=os.environ.get('GLIMMER_TEST_URL');server=None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
if not url:
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
    threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/solution/'
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),headless=True,args=['--no-sandbox'])
        context=browser.new_context(viewport={'width':1440,'height':900},record_video_dir=str(out),record_video_size={'width':1440,'height':900},reduced_motion='no-preference')
        page=context.new_page();page.goto(url);page.wait_for_function("document.querySelectorAll('.action').length===6")
        page.wait_for_timeout(1000)
        for identity in ('save','favorite','complete','filter','search','sync'):
            page.locator('[data-id='+identity+']').click();page.wait_for_timeout(1400)
        page.wait_for_timeout(1100)
        video=page.video;context.close()
        if video is None:raise RuntimeError('No video recording produced')
        video.save_as(str(out/'toolbar-motion.webm'))
        original=Path(video.path())
        if original.name!='toolbar-motion.webm' and original.parent==out:original.unlink()
        browser.close()
        print('Actual recording: evidence/toolbar-motion.webm')
finally:
    if server:server.shutdown()
