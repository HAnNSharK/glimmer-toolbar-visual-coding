"""Independent static specification and contrast checks. Standard library."""
from pathlib import Path
import json,hashlib,subprocess,sys,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
spec=json.loads((root/'input/motion-spec.json').read_text())
css=(root/'solution/style.css').read_text()
report=[]
def check(name,b,detail=''):
    report.append({'test':name,'status':'PASS' if b else 'FAIL','detail':detail})
    print(report[-1]['status'],name,detail)
    if not b:raise AssertionError(name)
def lum(hex):
    channels=[int(hex[i:i+2],16)/255 for i in (1,3,5)]
    linear=[v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4 for v in channels]
    return sum(x*w for x,w in zip(linear,(.2126,.7152,.0722)))
def contrast(a,b):
    x,y=sorted([lum(a),lum(b)])
    return (y+.05)/(x+.05)
icons=spec['icons']
check('six unique icon IDs',[i['id'] for i in icons]==['save','search','favorite','sync','complete','filter'])
check('six unique motion names',len(set(i['motion'] for i in icons))==6)
check('six durations in 200–350ms',all(200<=i['durationMs']<=350 for i in icons))
check('standalone vector specification',spec['viewBox']=='0 0 24 24' and spec['strokeWidth']==1.65 and all(i['paths'] for i in icons))
for i in icons:check('CSS motion keyframe '+i['id'],'@keyframes '+i['motion'] in css)
ns={'s':'http://www.w3.org/2000/svg'}
art=root/'input/reference-board.svg'
parsed=ET.parse(art).getroot()
check('reference has 24 vector icon groups',len(parsed.findall('.//s:g',ns))==24)
original=hashlib.sha256(art.read_bytes()).hexdigest()
subprocess.run([sys.executable,str(root/'input/generate_reference.py')],check=True)
check('SVG reproducibility',hashlib.sha256(art.read_bytes()).hexdigest()==original)
for name,fg,bg,min_ratio in [('default text','#e5e8f2','#202a40',4.5),('secondary text','#a7b2cc','#182033',4.5),('active icon/text','#c5b7ff','#383354',4.5),('complete icon/text','#76dbbd','#234339',4.5),('focus ring','#f4c778','#202a40',3),('disabled label','#a1acc4','#192235',4.5)]:
    ratio=contrast(fg,bg);check('contrast '+name,ratio>=min_ratio,f'{ratio:.2f}:1 vs {min_ratio}:1')
check('OS and manual reduced motion CSS', '@media(prefers-reduced-motion:reduce)' in css and 'body[data-reduced-motion=true]' in css)
(root/'evidence/spec-results.json').write_text(json.dumps({'total':len(report),'passed':sum(x['status']=='PASS' for x in report),'tests':report},indent=2)+'\n')
print(str(len(report))+'/'+str(len(report))+' PASS')
