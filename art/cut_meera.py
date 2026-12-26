# Cuts art/meera.png into rig layers (same pixels, no new art => no drift). Output art/meera/*.png + rig.json
import numpy as np, cv2, json
from PIL import Image, ImageDraw
SRC='/workspace/work/mini-maker/art/meera.png'; OUT='/workspace/work/mini-maker/art/meera/'
im=np.array(Image.open(SRC).convert('RGBA')); H,W=im.shape[:2]
r,g,b,a=[im[...,i].astype(int) for i in range(4)]
def poly(pts):
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(pts,fill=255); return np.array(m)>0
def box(x0,y0,x1,y1): return poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
skin=(r>g)&(g>b)&(g>0.42*r)&(r>90)
dark=(r+g+b<330)&(r>=b)&(g<=r+5)          # brown hair
warm=(r>g)                                  # not teal
op=a>20
P={}
P['legL']=box(240,1250,345,1410)&warm&op
P['legR']=box(355,1250,460,1410)&warm&op
P['armUL']=poly([(232,408),(258,418),(274,470),(276,640),(178,642),(170,580),(184,500),(204,440)])&op
P['armUR']=poly([(440,405),(470,418),(502,480),(527,580),(518,642),(448,642),(423,600),(420,470)])&op
P['armLL']=poly([(180,630),(247,627),(242,662),(212,740),(204,770),(204,872),(138,872),(148,760),(163,718),(178,650)])&op&(skin|((r>g)&(g>=b-10)))
P['armLL']|=box(145,728,208,765)&op
P['armLR']=poly([(452,630),(518,627),(527,700),(537,758),(555,800),(555,878),(492,878),(493,780),(478,722),(458,662)])&op&(skin|((r>g)&(g>=b-10)))
P['braid']=poly([(240,372),(322,372),(320,560),(304,648),(282,650),(258,565),(240,450)])&dark&op
P['head']=(np.arange(H)[:,None]<398)&op
# upper arms must not include braid/forearm pixels
for k in ('armUL','armUR'): P[k]&=~P['braid']
for k in ('armUL',): P[k]&=~P['armLL']
P['armUR']&=~P['armLR']
# head keeps the braid root pixels (braid draws over it), so a head turn never opens a gap
# joints: wrist (hand for slap/wave), ankle (foot for kick); knees sit hidden under the skirt
Y=np.arange(H)[:,None]
P['handL']=P['armLL']&(Y>=760); P['armLL']=P['armLL']&(Y<772)
P['handR']=P['armLR']&(Y>=756); P['armLR']=P['armLR']&(Y<768)
P['footL']=P['legL']&(Y>=1300); P['shinL']=P['legL']&(Y<1310); del P['legL']
P['footR']=P['legR']&(Y>=1300); P['shinR']=P['legR']&(Y<1310); del P['legR']
rem=np.zeros((H,W),bool)
for k in P: rem|=P[k]
body=im.copy()
hull=poly([(250,398),(446,398),(446,614),(252,614)])
# inpaint holes in hull (what is behind arms/braid)
hole=(rem&hull&~P['head']).astype(np.uint8)*255
bgr=cv2.cvtColor(im[...,:3],cv2.COLOR_RGB2BGR)
known=op&~rem&~P['head']
fill=cv2.inpaint(bgr,((~known)&hull).astype(np.uint8)*255,7,cv2.INPAINT_TELEA)
fill=cv2.cvtColor(fill,cv2.COLOR_BGR2RGB)
body[...,:3]=np.where((rem&hull)[...,None],fill,im[...,:3])
remd=cv2.dilate(rem.astype(np.uint8),np.ones((5,5),np.uint8))>0
body[...,3]=np.where(remd&~hull&~P['head'],0,np.where(rem&hull,255,a))
body[...,3]=np.where(P['head']|(np.arange(H)[:,None]>1300),0,body[...,3])  # head separate
L={}
def save(name,arr,mask=None):
    A=arr.copy()
    if mask is not None: A[...,3]=np.where(mask,A[...,3],0)
    ys,xs=np.where(A[...,3]>0); x0,y0,x1,y1=xs.min(),ys.min(),xs.max()+1,ys.max()+1
    Image.fromarray(A[y0:y1,x0:x1]).save(OUT+name+'.png'); L[name]=[int(x0),int(y0),int(x1-x0),int(y1-y0)]
save('body',body)
for k in P: save(k,im,P[k])
rig={'w':W,'h':H,'feet':1405,'cx':348,'layers':L,
 'order':['shinL','footL','shinR','footR','body','armUL','armLL','handL','armUR','armLR','handR','head','braid'],
 'extra':['thighL','thighR'],
 'names':{'shinL':'Left shin (knee)','footL':'Left foot (ankle)','shinR':'Right shin (knee)','footR':'Right foot (ankle)','thighL':'Left thigh (hip)','thighR':'Right thigh (hip)','body':'Body + skirt','armUL':'Left upper arm (shoulder)','armLL':'Left forearm (elbow)','handL':'Left hand (wrist)','armUR':'Right upper arm (shoulder)','armLR':'Right forearm (elbow)','handR':'Right hand (wrist)','head':'Head + hair (neck)','braid':'Braid'},
 'te':{'shinL':'ఎడమ మోకాలు కింద','footL':'ఎడమ పాదం','shinR':'కుడి మోకాలు కింద','footR':'కుడి పాదం','thighL':'ఎడమ తొడ','thighR':'కుడి తొడ','body':'బాడీ + స్కర్ట్','armUL':'ఎడమ భుజం','armLL':'ఎడమ మోచేయి','handL':'ఎడమ చేయి (మణికట్టు)','armUR':'కుడి భుజం','armLR':'కుడి మోచేయి','handR':'కుడి చేయి (మణికట్టు)','head':'తల + జుట్టు','braid':'జడ'},
 'bones':{'body':{'p':[348,600],'parent':None},'head':{'p':[348,392],'parent':'body'},'braid':{'p':[282,380],'parent':'head'},
   'armUL':{'p':[245,450],'parent':'body'},'armLL':{'p':[212,632],'parent':'armUL'},'handL':{'p':[180,760],'parent':'armLL'},
   'armUR':{'p':[452,450],'parent':'body'},'armLR':{'p':[486,632],'parent':'armUR'},'handR':{'p':[512,756],'parent':'armLR'},
   'thighL':{'p':[305,820],'parent':None},'shinL':{'p':[298,1120],'parent':'thighL'},'footL':{'p':[292,1312],'parent':'shinL'},
   'thighR':{'p':[395,820],'parent':None},'shinR':{'p':[405,1120],'parent':'thighR'},'footR':{'p':[410,1312],'parent':'shinR'}}}
json.dump(rig,open(OUT+'rig.json','w'),indent=1); print(L)
