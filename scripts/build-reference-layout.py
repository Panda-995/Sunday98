"""Project the supplied RGBA front rendering onto the existing physical IDs.
Only lossless format conversion; source artwork is not redrawn or retouched.
"""
from pathlib import Path
import json, math, subprocess, sys
import cv2
import numpy as np
from scipy.optimize import linear_sum_assignment
from PIL import Image

ROOT=Path(__file__).resolve().parent.parent
source=Path(r'C:/Users/ADMINI~1/AppData/Local/Temp/codex-clipboard-dcbe7e20-35a1-4c27-ad51-fea9db76797f.png')
source=Path(sys.argv[1]) if len(sys.argv)>1 else source if source.exists() else ROOT/'src/renderer/assets/keyboard-front.webp'
im=Image.open(source).convert('RGBA');bbox=im.getchannel('A').getbbox();x0,y0,x1,y1=bbox
asset=ROOT/'src/renderer/assets/keyboard-front.webp'
im.save(asset,format='WEBP',lossless=True,quality=100,method=6,exact=True)
converted=Image.open(asset).convert('RGBA');assert np.array_equal(np.array(im),np.array(converted)), 'Lossless conversion changed pixels'
rgba=np.array(im);rgb=rgba[:,:,:3];gray=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY)
contours,hierarchy=cv2.findContours((gray<150).astype(np.uint8)*255,cv2.RETR_TREE,cv2.CHAIN_APPROX_SIMPLE)
candidates=[]
for c in contours:
 x,y,w,h=cv2.boundingRect(c);area=cv2.contourArea(c)
 if 100<w<1700 and 100<h<560 and 8000<area<500000 and 1200<y<3000 and 650<x<5900:
  candidates.append((x,y,w,h,c))
baseline=json.loads((ROOT/'research/reference-prior-layout.json').read_text(encoding='utf-8'))
data=json.loads((ROOT/'src/shared/keyboard.json').read_text(encoding='utf-8'))
physical=[k for k in baseline['keys'] if k['id'] not in ['K49','K99','K100','K101']]
body=(568,1260,5431,1917);old_scale=body[2]/676
cost=np.array([[math.hypot(x+w/2-(body[0]+(k['x']+k['right'])/2*old_scale),y+h/2-(body[1]+(k['y']+k['bottom'])/2*old_scale)) for x,y,w,h,c in candidates] for k in physical])
rows,cols=linear_sum_assignment(cost);assert len(rows)==97;assert max(cost[a,b] for a,b in zip(rows,cols))<18
scale=676/(x1-x0);by_id={k['id']:k for k in data['keys']};source_rects={}
def box(x,y,w,h):return dict(x=round((x-x0)*scale,5),y=round((y-y0)*scale,5),width=round(w*scale,5),height=round(h*scale,5))
for a,b in zip(rows,cols):
 key=by_id[physical[a]['id']];x,y,w,h,c=candidates[b];r=box(x,y,w,h);key.update(x=r['x'],y=r['y'],right=round(r['x']+r['width'],5),bottom=round(r['y']+r['height'],5));source_rects[key['id']]=dict(x=x,y=y,width=w,height=h)
# Keep useful semantic regions aligned with the original artwork. These never become remappable keys.
layout=dict(width=676,height=round((y1-y0)*scale,5),source=dict(width=im.width,height=im.height,crop=dict(x=x0,y=y0,width=x1-x0,height=y1-y0),asset='assets/keyboard-front.webp',lossless=True),sourceRects=source_rects,
 nameplate=box(4821,1436,1000,260),emblem=box(4494,2512,307,205),navSurround=box(4480,1409,324,1315),ear=box(502,1682,132,320))
# A mask for the actual heart cutout; used only for the independently controlled LED preview.
hsv=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV);heart=((hsv[:,:,1]>65)&(hsv[:,:,2]>60)).astype(np.uint8)*255
roi=np.zeros(heart.shape,dtype=np.uint8);roi[2500:2655,4560:4710]=heart[2500:2655,4560:4710]
cs,_=cv2.findContours(roi,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);c=max(cs,key=cv2.contourArea);assert cv2.contourArea(c)>200
points=cv2.approxPolyDP(c,.8,True).reshape(-1,2);layout['heartPath']='M'+' L'.join(f'{(x-x0)*scale:.5f},{(y-y0)*scale:.5f}' for x,y in points)+' Z'
layout['wells']=[];layout['mainWell']=''
layout['defaultBindings']=json.loads(subprocess.check_output(['node','-e',"const P=require('./src/main/protocol.cjs');process.stdout.write(JSON.stringify(Object.fromEntries(P.PHYSICAL.map(k=>[k.id,[...P.defaultBinding(k)]]))))"],cwd=ROOT,text=True))
data['layout']=layout
(ROOT/'src/shared/keyboard.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(ROOT/'src/renderer/assets/keyboard-data.js').write_text('window.KEYBOARD_DATA='+json.dumps(dict(keys=data['keys'],effects=data['effects'],layout=layout),ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
(ROOT/'artifacts/reference-layout.json').write_text(json.dumps(dict(crop=bbox,losslessPixelsVerified=True,matchedKeys=97,maxCenterDeltaPixels=float(max(cost[a,b] for a,b in zip(rows,cols))),layout=layout),ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(dict(crop=bbox,matchedKeys=97,losslessPixelsVerified=True,assetBytes=asset.stat().st_size)))
