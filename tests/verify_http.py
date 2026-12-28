"""Test the real static HTTP entry point and runtime resources without Chromium."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
import threading,urllib.request,json
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
results=[]
try:
    for suffix,expected in [('solution/','Glimmer Toolbar'),('solution/style.css','@keyframes sync-spin'),('solution/app.js','function dispatch(id)'),('input/motion-spec.json','"schemaVersion":1')]:
        with urllib.request.urlopen('http://127.0.0.1:'+str(server.server_port)+'/'+suffix,timeout=5) as r:
            text=r.read().decode('utf8');assert r.status==200 and expected in text
            results.append({'path':suffix,'status':'PASS','httpStatus':r.status});print('PASS',suffix,'HTTP 200')
finally:
    server.shutdown()
(root/'evidence/http-results.json').write_text(json.dumps(results,indent=2)+'\n')
