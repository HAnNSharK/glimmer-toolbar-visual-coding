"""Real-browser acceptance tests with native pointer, keyboard and touch actions.
Requires Python Playwright and an accessible Chromium executable (QA only).
Optional GLIMMER_TEST_URL: approved deployment URL; default local isolated HTTP server.
"""
from pathlib import Path
import json,os,threading,functools,http.server,urllib.parse
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];EVIDENCE=ROOT/'evidence';EVIDENCE.mkdir(exist_ok=True)
spec=json.loads((ROOT/'input/motion-spec.json').read_text());results=[];timings=[]
def check(name,predicate,detail=''):
    result={'test':name,'status':'PASS' if predicate else 'FAIL','detail':detail}
    results.append(result);print(result['status'],name,detail,flush=True)
    if not predicate:raise AssertionError(name+' '+str(detail))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=None;url=os.environ.get('GLIMMER_TEST_URL')
if not url:
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/solution/'
origin=urllib.parse.urlsplit(url).netloc
try:
  with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1,reduced_motion='no-preference')
    remote=[];errs=[]
    page.on('pageerror',lambda e:errs.append(str(e)))
    page.on('request',lambda r:remote.append(r.url) if urllib.parse.urlsplit(r.url).netloc not in ('',origin) else None)
    page.goto(url);page.wait_for_function("document.querySelectorAll('.action').length===6")
    act=lambda id:page.locator('[data-id="'+id+'"]')
    row=lambda id:page.locator('[data-task="'+id+'"]')
    text=lambda s:page.locator(s).inner_text()
    press=lambda id:act(id).click()
    def idle(id):page.wait_for_function('(id)=>document.querySelector("[data-id="+id+"]").dataset.animating==="false"',arg=id)
    check('six native SVG controls',page.locator('button.action svg[viewBox="0 0 24 24"]').count()==6)
    check('initial selected task and count',row('t2').get_attribute('aria-pressed')=='true' and text('#open-total')=='3')
    page.screenshot(path=str(EVIDENCE/'desktop-initial.png'),full_page=True,animations='disabled')
    page.keyboard.press('Tab');page.keyboard.press('Tab')
    check('Tab reaches Save and visible focus',act('save').evaluate('e=>e===document.activeElement && e.matches(":focus-visible") && getComputedStyle(e).outlineStyle==="solid"'))
    page.screenshot(path=str(EVIDENCE/'desktop-focus.png'),full_page=True,animations='disabled')
    page.keyboard.press('Enter');idle('save')
    check('Enter performs Save',text('#action-name')=='Save' and page.evaluate("JSON.parse(localStorage.getItem('glimmer-toolbar-demo-v1')).selected")== 't2')
    press('favorite');idle('favorite');check('Favorite persists after motion',row('t2').get_attribute('data-favorite')=='true' and act('favorite').get_attribute('data-active')=='true')
    press('complete');idle('complete');check('Complete updates status',row('t2').get_attribute('data-done')=='true' and text('#open-total')=='2')
    page.screenshot(path=str(EVIDENCE/'desktop-active.png'),full_page=True,animations='disabled')
    press('filter');idle('filter');check('Filter hides completed tasks',row('t2').is_hidden() and row('t4').is_hidden() and text('#list-count')=='2 of 4 shown')
    press('filter');idle('filter');check('Filter off restores list',row('t2').is_visible() and row('t4').is_visible())
    press('search');idle('search');check('Search opens and focuses input',page.locator('#search-input').is_visible() and page.locator('#search-input').evaluate('e=>e===document.activeElement'))
    page.locator('#search-input').fill('keyboard');check('Search filters task list',text('#list-count')=='1 of 4 shown' and row('t3').is_visible())
    page.locator('#search-input').fill('unmatched task');check('no match disables task-relative commands',act('favorite').is_disabled() and act('complete').is_disabled() and page.locator('#empty-list').is_visible())
    page.locator('#clear-search').click();check('Clear search restores all',text('#list-count')=='4 of 4 shown')
    page.keyboard.press('Escape');idle('search');check('Escape closes and focuses Search',page.locator('#search-panel').is_hidden() and act('search').evaluate('e=>e===document.activeElement'))
    act('sync').focus();page.keyboard.press('Space');idle('sync');check('Space activates simulated Sync',text('#live-status').startswith('Simulated local sync #1'))
    page.locator('#reset-demo').click()
    # Timing: actual browser animationstart events provide computed CSS duration.
    page.evaluate("""()=>{window.qaMotion=[];document.addEventListener('animationstart',e=>{let b=e.target.closest('button.action');if(b)qaMotion.push({id:b.dataset.id,name:e.animationName,duration:getComputedStyle(e.target).animationDuration});});}""")
    for icon in spec['icons']:
        press(icon['id'])
        page.wait_for_function('(x)=>qaMotion.some(e=>e.id===x.id&&e.name===x.motion)',arg={'id':icon['id'],'motion':icon['motion']})
        observed=page.evaluate('(x)=>qaMotion.find(e=>e.id===x.id&&e.name===x.motion)',{'id':icon['id'],'motion':icon['motion']})
        ms=float(observed['duration'].split(',')[0][:-1])*1000;timings.append({'id':icon['id'],'animation':observed['name'],'declaredMs':icon['durationMs'],'computedMs':round(ms)})
        check('actual animationstart + computed duration '+icon['id'],abs(ms-icon['durationMs'])<1,f"{ms:.0f}ms")
        idle(icon['id']);check('animation cleared '+icon['id'],act(icon['id']).get_attribute('aria-busy')=='false')
        if icon['id']=='search':page.keyboard.press('Escape');idle('search')
    page.locator('#reset-demo').click()
    # Rapid repeat intentionally synchronous to test the same event path without automation delays.
    page.evaluate("()=>{let b=document.querySelector('[data-id=sync]');b.click();b.click();b.click();}")
    idle('sync');check('rapid Sync repeats clear correctly',text('#live-status').startswith('Simulated local sync #3') and act('sync').get_attribute('data-active')=='false')
    page.evaluate("()=>{document.querySelector('[data-id=sync]').click();document.querySelector('#disable-toggle').click();}")
    check('disable in-flight cancels animation',page.locator('button.action:disabled').count()==6 and page.locator('.action[data-animating=true]').count()==0)
    old=text('#event-log');page.evaluate("()=>document.querySelectorAll('button.action').forEach(b=>b.click())")
    check('disabled actions do not mutate log',text('#event-log')==old)
    page.screenshot(path=str(EVIDENCE/'desktop-disabled.png'),full_page=True,animations='disabled')
    page.locator('#disable-toggle').click();check('re-enabled',page.locator('button.action:disabled').count()==0)
    page.locator('#motion-toggle').click();press('favorite')
    check('manual reduced keeps semantics and zero decoration',text('#motion-value')=='0 ms (reduced)' and act('favorite').get_attribute('aria-pressed')=='true' and page.locator('.action[data-animating=true]').count()==0)
    page.locator('#motion-toggle').click()
    page.emulate_media(reduced_motion='reduce');press('sync')
    check('OS reduced preference overrides manual off',text('#motion-value')=='0 ms (reduced)' and page.locator('#motion-toggle').get_attribute('aria-checked')=='false' and page.locator('body').get_attribute('data-reduced-motion')=='true')
    page.emulate_media(reduced_motion='no-preference');page.locator('#reset-demo').click()
    for w,h in [(1440,900),(1024,768),(820,850),(390,844),(320,720)]:
        page.set_viewport_size({'width':w,'height':h})
        geom=page.evaluate("""()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,buttons:[...document.querySelectorAll('button.action')].map(e=>{let r=e.getBoundingClientRect();return {width:r.width,height:r.height,x:r.x,right:r.right}})})""")
        check('responsive '+str(w)+'px',geom['width']==w and all(b['width']>=44 and b['height']>=44 and b['x']>=0 and b['right']<=w for b in geom['buttons']),str(geom['buttons'][0]))
    check('no uncaught JS errors or external requests',not errs and not remote,str(errs)+str(remote))
    mobile=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='no-preference')
    mp=mobile.new_page();mp.goto(url);mp.wait_for_function("document.querySelectorAll('.action').length===6")
    mp.screenshot(path=str(EVIDENCE/'mobile-initial.png'),full_page=True,animations='disabled')
    mp.locator('[data-id=favorite]').tap();check('real touch Favorite',mp.locator('[data-task=t2]').get_attribute('data-favorite')=='true')
    mp.locator('#motion-toggle').tap();mp.locator('[data-id=complete]').tap()
    check('real touch Complete in manual reduced mode',mp.locator('[data-task=t2]').get_attribute('data-done')=='true' and mp.locator('#motion-value').inner_text()=='0 ms (reduced)')
    # Test each semantic action once per modality, resetting the synthetic fixture
    # before every action. These are actual browser pointer/key/touch events.
    def matrix_expected(q,identity):
        button=q.locator('[data-id='+identity+']')
        if identity=='save':
            return q.evaluate("JSON.parse(localStorage.getItem('glimmer-toolbar-demo-v1')).selected")=='t2'
        if identity=='search':
            return button.get_attribute('aria-pressed')=='true' and q.locator('#search-panel').is_visible()
        if identity=='favorite':
            return q.locator('[data-task=t2]').get_attribute('data-favorite')=='true'
        if identity=='sync':
            return q.locator('#live-status').inner_text().startswith('Simulated local sync #1')
        if identity=='complete':
            return q.locator('[data-task=t2]').get_attribute('data-done')=='true' and q.locator('#open-total').inner_text()=='2'
        return identity=='filter' and button.get_attribute('aria-pressed')=='true' and q.locator('[data-task=t4]').is_hidden()
    page.set_viewport_size({'width':1440,'height':900})
    for mode,q in [('mouse',page),('keyboard',page),('touch',mp)]:
        for icon in spec['icons']:
            q.locator('#reset-demo').click() if mode!='touch' else q.locator('#reset-demo').tap()
            button=q.locator('[data-id='+icon['id']+']')
            if mode=='mouse':button.click()
            elif mode=='keyboard':
                button.focus();q.keyboard.press('Enter')
            else:button.tap()
            check('one '+mode+' activation '+icon['id'],matrix_expected(q,icon['id']))
            q.wait_for_function('(id)=>document.querySelector("[data-id="+id+"]").dataset.animating==="false"',arg=icon['id'])
    browser.close()
finally:
    if server:server.shutdown()
    data={'method':'Real Chromium browser, native pointer/keyboard/touch via Playwright','total':len(results),'passed':sum(r['status']=='PASS' for r in results),'failed':sum(r['status']=='FAIL' for r in results),'tests':results,'timing':timings}
    (EVIDENCE/'browser-results.json').write_text(json.dumps(data,indent=2)+'\n')
    print(str(data['passed'])+'/'+str(data['total'])+' PASS')
