# Writes the baked mountain path (from tools/summit-bake.js) into js/summitpath.js.
import json,re,sys
pts=json.load(open(sys.argv[1] if len(sys.argv)>1 else '/home/claude/mtn/baked.json'))
data=','.join('%g,%g,%g'%tuple(p) for p in pts)
f='js/summitpath.js';s=open(f).read()
s=re.sub(r'const SUMMIT_ROUTE=\(d=>\{.*?\}\)\(\[.*?\]\)',lambda m:'const SUMMIT_ROUTE=(d=>{let o=[];for(let i=0;i<d.length;i+=3)o.push([d[i],d[i+1],d[i+2]]);return o})(['+data+'])',s,flags=re.S)
open(f,'w').write(s)
print(len(pts))
