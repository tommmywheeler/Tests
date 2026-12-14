# Usage: python3 tools/build_ob.py [path/to/Outdoor-Boys/js]  (defaults to a sibling Outdoor-Boys checkout)
# Builds js/obmodels.js for The Fells from Outdoor Boys' own animal model code, in OB's load order,
# inside one closure so none of OB's names clash with The Fells' globals.
import re,pathlib
import sys
ROOT=pathlib.Path(__file__).resolve().parent.parent
OB=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else ROOT.parent/'Outdoor-Boys'/'js')
def lines(f): return (OB/f).read_text().split('\n')
def span(f,start,end,incl_end=True,after=0):
    L=lines(f); i=next(k for k,l in enumerate(L) if k>=after and l.startswith(start))
    j=next(k for k in range(i+1,len(L)) if L[k].startswith(end))
    return '\n'.join(L[i:j+1 if incl_end else j]), j
out=[]
out.append("""// ===== obmodels.js =====
// Outdoor Boys' animal models, lifted unchanged from its models.js, game.js, rangehand.js, items.js and
// forage.js (built by tools/build_ob.py) and run inside this closure. OB draws with a matrix stack (X)
// and immediate-mode boxes, blobs and lofts; here its vtx() writes into The Fells' packed vertex format
// instead of OB's own buffers, so each animal is rebuilt cheaply in local space and drawn with a transform.
const OBM=(function(){
'use strict';
const TAU=Math.PI*2,rnd=Math.random,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
function hs(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
function mkRng(seed){let s=seed|0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function rgbOf(c){if(c[0]==='#'){const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255]}const m=c.match(/\\d+/g);return[+m[0],+m[1],+m[2]]}
function shade(c,f){const[r,g_,b]=rgbOf(c),k=v=>Math.round(clamp(f>0?v+(255-v)*f:v*(1+f),0,255));return`rgb(${k(r)},${k(g_)},${k(b)})`}
const B_={OC:0,BE:1,PL:2,FO:3,AU:4,SW:5,DE:6,SN:7,HI:8,MO:9,VO:10,EN:11,RV:12,TG:13,MR:14,SV:15,JU:16};const BIO={OC:0,BE:1,PL:2,FO:3,AU:4,SW:5,DE:6,SN:7,HI:8,MO:9,VO:10,EN:11,RV:12,TG:13,MR:14,SV:15,JU:16};
const P={x:0,y:0,z:0},CAM={x:0,y:0,z:0};
// --- capture: OB's vtx() feeding a growable packed buffer (float xyz + rgb bytes + kind) ---
let CAP=new Float32Array(4*3*4000),CB=new Uint8ClampedArray(CAP.buffer),CN=0;
const BAKE=null,LIGHT=1.12;
function ensure(nv){if((CN+nv)*4>CAP.length){const b=new Float32Array(CAP.length*2);b.set(CAP);CAP=b;CB=new Uint8ClampedArray(CAP.buffer)}}
function vtx(x,y,z,col,u,v,sh){const o=CN*4,b=o*4;CAP[o]=x;CAP[o+1]=y;CAP[o+2]=z;const k=(sh>1.5?1.7:sh*LIGHT)*112;CB[b+12]=col[0]*k;CB[b+13]=col[1]*k;CB[b+14]=col[2]*k;CB[b+15]=0;CN++}
""")
gl=lines('gl.js')
def gline(prefix):
    return next(l for l in gl if l.startswith(prefix))
for p in ["let XF=","const X={"," t(x,y,z)"," r(ax,a)"," s(x,y,z)","const LDIR"]:
    out.append(gline(p))
# tri, TRI_NOISE, soft boxes, box, colours, cyl/cone/ICO/blob
s,_=span('gl.js','function tri(','let TRI_NOISE');out.append(s)
s,_=span('gl.js','let SOFTK=0;','function box(',False);out.append(s)
s,_=span('gl.js','function box(','const C=h=>',False);out.append(s)
out.append(gline('const C=h=>'));out.append(gline('const CC={};'))
s,_=span('gl.js','function cyl(','function blob(');out.append(s)
# models.js: everything from the 3D box models up to drawMob
s,_=span('models.js','/* ===================== 3D box models','function drawMob(',False);out.append(s)
# game.js: speeds and sizes
G=lines('game.js')
out.append(next(l for l in G if l.startswith('const MSPD=')))
for p in ['const mobSizeOv=','const mobSize=','const mobSize0=','const mobH=','const mobH0=']:
    l=[x for x in G if x.startswith(p)]
    if l: out.append(l[0])
# rangehand.js: roster, new models, the animal() wrapper, animPose
s,_=span('rangehand.js','const RARW=','for(const k in ANIM)');out.append(s)
s,_=span('rangehand.js','const NEWMDL={',' const mm=Object.create(m)');out.append(s)
s,_=span('rangehand.js','function animPose(',' if(m.wind>0)');out.append(s)
# items.js: goat, highland cattle, horse
s,_=span('items.js','NEWMDL.mgoat=','ANIM.goat.mdl=');out.append(s)
s,_=span('items.js','NEWMDL.hcow=','/* /kit',False);out.append(s)
s,_=span('items.js','NEWMDL.horse=','ANIM.horse.mdl=');out.append(s)
# forage.js: knees and gaits, the newer low-poly models, walking bob
s,_=span('forage.js','let LEGK=null;','/* ======',False);out.append(s)
F=lines('forage.js')
i=next(k for k,l in enumerate(F) if l.startswith('/* ===== the low-poly style for the rest'))
j=next(k for k,l in enumerate(F) if l.startswith(' for(const key of Object.keys(NEWMDL))'))
out.append('\n'.join(F[i:j+1]))
out.append("""
// --- the API The Fells uses ---
// Builds one animal at the origin facing The Fells' -z, returns {xyz,n} (n vertices, 16 bytes each).
function build(m,now){CN=0;const save=[m.x,m.y,m.z,m.yaw];m.x=0;m.y=0;m.z=0;m.yaw=0;
 try{animal(m,now,false)}finally{[m.x,m.y,m.z,m.yaw]=save}
 return {buf:CAP,n:CN}}
return {build,ANIM,mobSize,mobH,MSPD,setCam(x,y,z){CAM.x=P.x=x;CAM.y=P.y=y;CAM.z=P.z=z}}
})()
""")
(ROOT/'js'/'obmodels.js').write_text('\n'.join(out))
print(sum(len(o) for o in out))
