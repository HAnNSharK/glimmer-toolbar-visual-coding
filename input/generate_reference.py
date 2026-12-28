"""Render the original SVG state board from motion-spec.json.
Standard library; this file is an independent design input, not a screenshot."""
import json,xml.sax.saxutils as xml
from pathlib import Path
root=Path(__file__).parent;s=json.loads((root/'motion-spec.json').read_text())
out=['<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1050" viewBox="0 0 1200 1050" role="img" aria-labelledby="title desc">',
'<title id="title">Glimmer Toolbar — original icon state reference</title><desc id="desc">Six original vector icons with default, keyboard focus, active and disabled states, plus their timings.</desc>',
'<style>text{font-family:Arial,Helvetica,sans-serif;fill:#e5e8f2}.mono{font-family:monospace}</style>']
def rect(x,y,w,h,color,stroke='none',rx=0,sw=1):
    out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{color}" stroke="{stroke}" stroke-width="{sw}"/>')
def text(x,y,t,size=14,fill='#e5e8f2',weight=400,anchor='start',extra=''):
    out.append(f'<text x="{x}" y="{y}" fill="{fill}" style="fill:{fill}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" {extra}>{xml.escape(t)}</text>')
def icon(x,y,art,color,bg,state):
    out.append(f'<g transform="translate({x} {y}) scale(1.65)" fill="none" stroke="{color}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">')
    for p in art['paths']:
        if p.get('circle'):
            c=p['circle'];fill=(color if state=='active' else bg) if 'knob' in p['part'] else 'none'
            out.append(f'<circle cx="{c["cx"]}" cy="{c["cy"]}" r="{c["r"]}" fill="{fill}"/>')
        else:
            fill=color if state=='active' and art['id']=='favorite' else 'none'
            out.append(f'<path d="{p["d"]}" fill="{fill}"/>')
    out.append('</g>')
rect(0,0,1200,1050,'#101522')
rect(34,32,1132,986,'#182033','#344058',24)
text(69,81,'GLIMMER  /  INTERACTION STUDIES 01',12,'#c5b7ff',700,extra='letter-spacing="2.4"')
text(69,131,'Small gestures. Clear intent.',38,'#e5e8f2',700)
text(69,163,'Original vector reference · 24-unit viewBox · rounded 1.65 stroke · four visual states',14,'#a7b2cc')
rect(948,60,184,82,'#242d44','#4b5779',12)
text(963,87,'6 ICON TYPES',12,'#c5b7ff',700)
text(963,113,'200–350 ms',20,'#76dbbd',700)
cols=[392,535,678,821]
for xx,heading,sub in zip(cols,['DEFAULT','FOCUS','ACTIVE','DISABLED'],['Available','Keyboard ring','Semantic / in motion','Unavailable']):
    text(xx+55,210,heading,12,'#a7b2cc',700,'middle',extra='letter-spacing="1"')
    text(xx+55,229,sub,10,'#a7b2cc',400,'middle')
text(69,212,'ACTION',12,'#a7b2cc',700,extra='letter-spacing="1"');text(1013,212,'MOTION',12,'#a7b2cc',700,extra='letter-spacing="1"')
for r,art in enumerate(s['icons']):
    y=247+104*r
    rect(58,y,1084,92,'#141c2d','#303b52',10)
    text(76,y+32,art['label'],19,'#e5e8f2',700)
    state='Command · returns to idle' if art['kind']=='command' else 'Toggle · persistent state'
    text(76,y+54,state,12,'#a7b2cc')
    text(76,y+75,art['motion'].replace('-',' ').title(),11,'#c5b7ff')
    for xx,st in zip(cols,['default','focus','active','disabled']):
        bg='#202a40';border='#3d4965';color='#e5e8f2'
        if st=='active':
            bg='#234339' if art['id']=='complete' else '#383354';border='#569f8a' if art['id']=='complete' else '#8e79d5';color='#76dbbd' if art['id']=='complete' else '#c5b7ff'
        if st=='disabled':bg='#192235';border='#303b52';color='#a1acc4'
        if st=='focus':rect(xx-3,y+7,116,76,'none','#f4c778',14,2)
        rect(xx,y+10,110,70,bg,border,12)
        icon(xx+35.2,y+15,art,color,bg,st)
        text(xx+55,y+69,art['label'],11,color,600,'middle')
        if st=='active':out.append(f'<circle cx="{xx+101}" cy="{y+19}" r="2.5" fill="{color}"/>')
    text(1013,y+35,str(art['durationMs'])+' ms',20,'#76dbbd',700)
    text(1013,y+57,'0 ms reduced',10,'#a7b2cc')
text(69,906,'STATE CONTRACT',12,'#c5b7ff',700,extra='letter-spacing="1.2"')
text(69,930,'Focus: amber outline · Active: violet (completion mint) · Disabled: muted native button',14,'#e5e8f2')
text(69,954,'Command motion returns to idle; toggles keep their semantic state. Reduced motion keeps meaning and feedback.',12,'#a7b2cc')
text(69,984,'Original design input, not a screenshot or third-party asset. Timing and geometry in motion-spec.json.',11,'#a7b2cc')
out.append('</svg>')
(root/'reference-board.svg').write_text('\n'.join(out)+'\n')
