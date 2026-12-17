const paletteGL=`

uniform vec3 weather;
uniform vec4 climate2;
// Night vision (developer view): x on, y drawing something warm-blooded.
uniform vec2 nightv;
// The scene in brightened black and white, lifted out of the dark the way an image intensifier does.
vec3 nvGrey(vec3 c){float l=dot(c,vec3(.299,.587,.114));l=pow(clamp(l*(1.5+2.2*weather.x),0.,1.),.8);return vec3(.16,.62,.22)*l*1.15+vec3(.01,.04,.015);}
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
vec3 atmosphere(vec3 c,float d,float clock){
 float night=weather.x,storm=weather.y;
 vec3 dusk=mix(vec3(.53,.60,.69),vec3(.76,.8,.86),weather.z*.5);
 float grey=dot(c,vec3(.25,.63,.12));
 c=mix(c,vec3(grey)*vec3(.81,.89,1.),storm*.64);
 c=mix(c,dusk,(1.-exp(-d*.006*storm*storm))*storm);
 c*=mix(vec3(1.),vec3(.21,.29,.48),night)*(1.-.22*storm);
 // Fog and mist close in with the weather; dawn and dusk warm the light; lightning lights everything.
 float fogK=climate2.y;
 vec3 fogC=mix(vec3(.74,.77,.8),vec3(.6,.64,.7),storm)*mix(vec3(1.),vec3(.18,.22,.33),night);
 c=mix(c,fogC,(1.-exp(-d*fogK*.011))*min(1.,fogK*1.6));
 c*=mix(vec3(1.),vec3(1.13,.9,.74),climate2.x*.55*(1.-night));
 c+=climate2.w*vec3(.55,.58,.72);
 return c;
}
float drift(vec2 p){
 vec2 i=floor(p),v=fract(p);v=v*v*(3.-2.*v);
 return mix(mix(hash(i),hash(i+vec2(1,0)),v.x),mix(hash(i+vec2(0,1)),hash(i+1.),v.x),v.y);
}
vec3 finishColor(vec3 c){

 float l=dot(c,vec3(.26,.61,.13));
 {
  // Warm paper highlights, ink-blue half tones and a restrained pigment texture.
  c=mix(vec3(l),c,.99);
  c=c*(1.135-.118*c)-.038;
  c+=vec3(.072,.056,.099)*pow(1.-clamp(l,0.,1.),3.);
  c+=vec3(.027,.012,.009)*smoothstep(.5,1.,l);
  c=mix(c,floor(c*19.+.5)/19.,.13);

 }
 return c+.016*(hash(gl_FragCoord.xy)-.5);
}
const vec3 sunRay=vec3(-.273,.333,-.902);
// What the surface told the looks (v2.38): LI facet edge, depth edge, height, sunlit; LJ contour line,
// ground grid line, water, vegetation. The sky sets LI.z to its ray's height and LJ.x to its distance from the sun.
vec4 LI=vec4(0.),LJ=vec4(0.),LK=vec4(0.);
// --- Looks (v2.36) ---------------------------------------------------------------------------------------
// look: x which (0 off · 2 gouache · 3 canvas · 4 field journal · 5 expedition film · 6 storybook ·
// 7 woodblock · 8 watercolour), y strength 0–1, z screen scale (pixels to a 900-line screen), w unused.
// Paper (1) is ChatGPT's CSS finish in prints.js and never reaches the shaders.
uniform vec4 look;
float lum(vec3 c){return dot(c,vec3(.26,.62,.12));}
// Screen texture coordinates, steady at any resolution.
vec2 sq(){return gl_FragCoord.xy*look.z;}
// The screen textures, baked once (engine.js): r paper, g canvas fibres, b fine grain, a broad mottle.
uniform sampler2D grain;
vec4 grainAt(vec2 q){return texture2D(grain,q/512.)-.5;}
vec3 lookGrade0(vec3 c,float d,float lit,float sky,float w){
 float k=look.y;vec2 q=sq();float l=lum(c);vec4 G=grainAt(q);
 if(w<2.5){
  // Gouache: colour held in a few soft tonal groups, cool half-tones, warm lights, a little more body.
  float n=8.,g=l*n,lq=(floor(g)+smoothstep(.25,.75,fract(g)))/n;
  c*=mix(1.,lq/max(l,.02),.42*k);
  c=mix(vec3(lum(c)),c,1.+.14*k*smoothstep(.08,.3,l));
  c+=k*(vec3(.035,.02,-.02)*smoothstep(.55,.95,l)-vec3(.012,.0,-.03)*(1.-smoothstep(.1,.5,l)));
  c*=1.+k*.035*G.r;
 }else if(w<3.5){
  // Linen canvas: gentle S-curve, warmer lights, and the weave catching the light in the mid-tones.
  vec3 cc=clamp(c,0.,1.);c=mix(c,c+(cc*cc*(3.-2.*cc)-cc),.32*k);
  c+=k*vec3(.04,.022,-.008)*smoothstep(.5,1.,l);
  float mid=1.-abs(l-.55)*1.3;
  c*=1.+k*(.06*G.g*(.6+.4*mid)+.02*G.a);
 }else if(w<4.5){
  // Field journal: muted, a little warm, on old paper; pencil lives in the surface pass.
  c=mix(vec3(l),c,1.-.32*k);
  c=mix(c,c*vec3(1.04,1.0,.9)+vec3(.035,.03,.01),.8*k);
  c=mix(c,vec3(.93,.89,.8),.06*k*smoothstep(.6,1.,l));
  c*=1.+k*(.055*G.r-.03*smoothstep(-.15,.35,G.a));
  // Faint age at the margins.
  vec2 u=gl_FragCoord.xy*look.z/vec2(look.w,900.);u=u*2.-1.;
  c*=1.-k*.05*smoothstep(.6,1.4,length(u*vec2(.8,1.)));
 }else if(w<5.5){
  // Expedition film: soft shoulder on the highlights, blacks lifted a touch, sunlight warm and the
  // shadows blue-grey, a little less saturation, restrained static grain and the gentlest vignette.
  vec3 hi=max(c-.62,0.);c=c-hi+hi/(1.+hi*1.9);
  c=mix(c,c*.93+vec3(.045,.05,.06),k);
  float s=smoothstep(.15,.75,l);
  c*=mix(vec3(1.),mix(vec3(.93,.97,1.05),vec3(1.045,1.01,.94),s*(1.-.6*sky)),k);
  c=mix(vec3(lum(c)),c,1.-.12*k);
  c+=k*.032*G.b*(1.-abs(l-.5)*1.2);
  vec2 u=gl_FragCoord.xy*look.z/vec2(look.w,900.)*2.-1.;
  c*=1.-k*.09*smoothstep(.45,1.5,dot(u*vec2(.85,1.),u*vec2(.85,1.)));
 }else if(w<6.5){
  // Storybook: rich near, the distance washing into lavender blue, the two kept apart.
  float far=sky>.5?1.:smoothstep(60.,700.,d);
  c=mix(vec3(lum(c)),c,1.+k*.22*(1.-far));
  c=mix(c,mix(c,vec3(.66,.72,.88)*(.55+.6*l),.32),k*far);
  c+=k*vec3(.03,.018,-.01)*smoothstep(.6,1.,l)*(1.-far);
  c*=1.+k*.02*G.r;
 }else if(w<7.5){
  // Woodblock: a few printed tones, ink that sits thicker and thinner, on warm paper.
  float n=5.,g=l*n,lq=(floor(g)+smoothstep(.3,.7,fract(g)))/n;
  c*=mix(1.,lq/max(l,.02),(.6-.45*sky)*k);
  c=mix(vec3(lum(c)),c,1.-.18*k);
  c=mix(c,c*vec3(1.03,1.,.92)+vec3(.02,.015,0.),k);
  c*=1.+k*(.07*G.a+.03*G.r);
 }else{
  // Watercolour: paper shows through the lights, the distance thins to a wash, pigment granulates in
  // the darker passages.
  float far=sky>.5?.6:smoothstep(50.,650.,d);
  c=mix(c,mix(c,vec3(.93,.92,.88),.35)+.03,k*far*.6);
  c=mix(c,vec3(.97,.95,.9),k*.35*smoothstep(.72,1.05,l));
  c*=1.-k*(1.-l)*(.09*G.r+.07*G.b)*(1.-far*.5);
  c=mix(vec3(lum(c)),c,1.+.08*k);
 }
 return c;
}

float bayer2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bayer4(vec2 a){return bayer2(.5*a)*.25+bayer2(a);}
// Halftone dots of one ink: density 0–1, cell size in pixels, screen angle, and a misregistered offset.
float dots(float dens,vec2 q,float cell,float ang,vec2 off){
 vec2 p=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*(q+off)/cell,f=fract(p)-.5;
 float r=sqrt(clamp(dens,0.,1.))*.62;
 return 1.-smoothstep(r-.09,r+.09,length(f));
}
vec3 lookGrade(vec3 c,float d,float lit,float sky){
 float w=look.x,k=look.y;
 if(w<8.5)return lookGrade0(c,d,lit,sky,w);
 vec2 q=sq();float l=lum(c);vec4 G=grainAt(q);vec3 o=c;
 vec2 u=gl_FragCoord.xy*look.z/vec2(look.w,900.)*2.-1.;
 float far=sky>.5?1.:smoothstep(60.,900.,d);
 if(w<9.5){
  // Painted canvas: the gouache, laid on linen.
  c=lookGrade0(c,d,lit,sky,2.);
  float mid=1.-abs(lum(c)-.55)*1.3;
  c*=1.+k*(.06*G.g*(.6+.4*mid)+.015*G.a);
  return c;
 }
 if(w<10.5){
  // Cyanotype blueprint: Prussian-blue paper, the land in two washes, and every facet, silhouette and
  // contour drawn in white, over a faint drafting grid.
  vec3 paper=vec3(.06,.19,.42)+.025*G.r;
  vec3 s=mix(paper,vec3(.2,.42,.7),smoothstep(.1,.95,mix(l*.6+LI.w*.55,l*.4,sky))*(1.-.6*sky)*(1.-far*.5));
  float line=max(LI.x*.9,LI.y)*(1.-far*.7)+LJ.x*.55*(1.-far);
  vec2 g=abs(fract(q/36.)-.5)*36.;float grid=(1.-smoothstep(.4,1.2,min(g.x,g.y)))*.12;
  s=mix(s,vec3(.88,.94,1.),clamp(line,0.,1.)*.85+grid);
  return mix(o,s,k);
 }
 if(w<11.5){
  // Risograph: three spot inks (fluoro pink, teal, yellow) in coarse halftone, each a little off register,
  // on warm paper with the ink's own grain.
  vec3 cc=clamp(c,0.,1.);
  float dp=1.-cc.g*1.05,dt=1.-cc.r*1.02,dy=(1.-cc.b)*.85;
  vec3 paper=vec3(.97,.95,.9);
  float ip=dots(dp,q,7.,.26,vec2(0.)),it=dots(dt,q,7.,1.31,vec2(2.2,-1.4)),iy=dots(dy,q,7.,.79,vec2(-1.6,2.));
  vec3 s=paper*mix(vec3(1.),vec3(1.,.29,.6),ip*(.9+.2*G.b))*mix(vec3(1.),vec3(0.,.52,.72),it*(.9+.2*G.r))*mix(vec3(1.),vec3(1.,.9,.15),iy*.9);
  return mix(o,s,k);
 }
 if(w<12.5){
  // Survey map: the land tinted by height, hill-shaded, contoured every 10 m (every 50 m in brown ink),
  // water in pale blue, woods in green, on a cream sheet ruled with a graticule.
  if(sky>.5){
   vec2 g=abs(fract(q/90.)-.5)*90.;float gr=1.-smoothstep(.4,1.1,min(g.x,g.y));
   return mix(o,vec3(.93,.9,.82)*(1.+.03*G.r)-gr*vec3(.25,.2,.14)*.5,k);
  }
  float h=LI.z;
  vec3 t=mix(vec3(.58,.72,.48),vec3(.86,.8,.6),smoothstep(60.,320.,h));
  t=mix(t,vec3(.72,.58,.44),smoothstep(320.,560.,h));t=mix(t,vec3(.96,.96,.97),smoothstep(560.,700.,h));
  if(LJ.w>.5)t=mix(t,vec3(.38,.56,.36),.75);
  if(LJ.z>.5)t=vec3(.62,.8,.92);
  t*=.68+.42*LI.w+.08*G.r;
  t=mix(t,vec3(.45,.3,.2),clamp(LJ.x,0.,1.)*(1.-far*.6));
  t=mix(t,vec3(.93,.9,.82),far*.55);
  return mix(o,t,k);
 }
 if(w<13.5){
  // Synthwave: a dark world drawn in neon. A magenta grid on the ground, cyan along every facet and
  // silhouette, under a striped sunset sun.
  if(sky>.5){
   float y=LI.z,r=LJ.x;
   vec3 s=mix(vec3(1.,.38,.42),vec3(.13,.03,.28),smoothstep(-.02,.45,y));
   s=mix(s,vec3(.03,.01,.1),smoothstep(.45,.9,y));
   float disc=1.-smoothstep(.2,.21,r),cut=y<.36?step(.38+.4*(.36-y)*4.,fract(y*70.)):1.;
   s=mix(s,mix(vec3(1.,.25,.6),vec3(1.,.9,.3),smoothstep(.15,.5,y)),disc*cut);
   s+=vec3(.25,.05,.2)*exp(-6.*r);
   s+=step(.996,G.b+.5)*vec3(.7,.8,1.)*smoothstep(.4,.8,y);
   return mix(o,s,k);
  }
  vec3 s=vec3(.04,.015,.09)+o*vec3(.12,.07,.2);
  s+=vec3(1.,.15,.75)*LJ.y*(1.-far*.5)*1.3;
  s+=vec3(.15,.85,1.)*max(LI.x,LI.y)*(1.-far*.4);
  if(LJ.z>.5)s+=vec3(.1,.0,.25)+vec3(.3,.1,.5)*smoothstep(.5,1.,l);
  s=mix(s,vec3(.35,.08,.35),far*.35);
  return mix(o,s,k);
 }
 if(w<14.5){
  // Pixel art: rendered small and shown blocky (engine.js), then held to a few levels per channel with
  // an ordered dither, like an old adventure game.
  float b=bayer4(gl_FragCoord.xy)-.5;
  vec3 cc=clamp(c,0.,1.);cc=mix(vec3(lum(cc)),cc,1.15);
  vec3 s=floor(cc*6.+.5+b*.45)/6.;
  return mix(o,s,k);
 }
 if(w<15.5){
  // Noir: hard black and white, deep shadows, heavy grain and vignette, and only red keeps its colour.
  float m=smoothstep(.1,.78,l);m=m*m*(3.-2.*m);
  vec3 s=vec3(m)*vec3(1.,.985,.96);
  float red=smoothstep(.08,.25,c.r-max(c.g,c.b))*(1.-sky);
  s=mix(s,clamp(c*vec3(1.35,.6,.6),0.,1.),red);
  s+=.07*G.b*(1.-abs(m-.5));
  s*=1.-.42*smoothstep(.25,1.6,dot(u,u));
  return mix(o,s,k);
 }
 if(w<16.5){
  // Infrared colour film (Aerochrome): leaves and grass burn magenta-red, the sky goes deep teal, water black.
  vec3 s;
  if(sky>.5)s=vec3(.04,.2,.36)*(.6+.8*smoothstep(.0,.6,1.-LI.z))+vec3(.3,.25,.2)*exp(-5.*LJ.x);
  else{
   float ir=l*.55+max(0.,c.g-max(c.r,c.b))*3.4+LJ.w*.25;
   s=vec3(ir*1.15+.04,c.r*.88,c.g*.62+c.b*.35);
   if(LJ.z>.5)s=vec3(.03,.05,.12)+s*.25;
   s=mix(s,vec3(.55,.62,.75),far*.5);
  }
  return mix(o,s,k);
 }
 if(w<17.5){
  // Ink wash (sumi-e): black ink on rice paper, a few washes, edges laid with the brush, and the distance
  // dissolving into the paper as mist.
  vec3 paper=vec3(.94,.91,.84)*(1.+.035*G.r);
  if(sky>.5)return mix(o,mix(paper,paper*.86,smoothstep(.35,.0,LI.z)*.5),k);
  float v=1.-smoothstep(.06,.85,l);
  v=(floor(v*4.)+smoothstep(.3,.7,fract(v*4.)))/4.;
  v=max(v,max(LI.x,LI.y)*.7);
  v*=1.-smoothstep(25.,420.,d)*.88;
  v*=.85+.3*G.a;
  vec3 s=mix(paper,vec3(.09,.09,.11),clamp(v,0.,.95));
  s=mix(s,o,.1);
  return mix(o,s,k);
 }
 if(w>18.5){
  // --- the drawn looks (v2.39) ---
  float night=weather.x,t=clamp(1.-l/(1.-.75*night),0.,1.);
  float edge=clamp(max(LI.x,LI.y)*(1.-far*.8),0.,1.),iso=LK.w;
  float fadeF=1.-far*.75;
  // A line drawn on paper is broken by the paper's tooth.
  float tooth=.7+.6*(G.b+.5);
  vec2 qb=q;
  if(w>25.5)qb+=floor(time*7.)*vec2(37.,91.);
  vec4 Gb=w>25.5?grainAt(qb):G;
  if(w<19.5||w>25.5){
   // Graphite (and its boiling twin): pencil on cream paper, hatch laid in by darkness, light outlines.
   vec3 paper=vec3(.96,.95,.91)*(1.+.04*Gb.r);
   if(sky>.5)return mix(o,mix(paper,vec3(.55,.56,.6),t*.22),k);
   float ink=LK.x*smoothstep(.34,.5,t)+LK.y*smoothstep(.56,.72,t)+LK.z*smoothstep(.76,.92,t);
   ink=max(ink*.8,max(edge*.85,iso*.45))*fadeF*(.7+.6*(Gb.b+.5));
   ink+=t*.18*fadeF+far*.06;
   vec3 s=mix(paper,vec3(.24,.24,.27),clamp(ink,0.,.92));
   return mix(o,s,k);
  }
  if(w<20.5){
   // Ink pen: black ink, crosshatch and stipple, crisp edges, white paper.
   vec3 paper=vec3(.98,.97,.94);
   if(sky>.5)return mix(o,paper-step(G.b+.5,t*.18)*.85,k);
   float st=step(G.b+.5,t*.55);
   float ink=max(LK.x*step(.45,t),max(LK.y*step(.66,t),LK.z*step(.84,t)));
   ink=max(max(ink,st),max(edge,iso*.6))*fadeF;
   return mix(o,mix(paper,vec3(.05,.05,.08),clamp(ink,0.,1.)),k);
  }
  if(w<21.5){
   // Coloured pencil: the scene's own colours laid in strokes, paper showing through, darker strokes
   // where it's deeper.
   vec3 paper=vec3(.97,.95,.9)*(1.+.03*G.r);
   vec3 pig=clamp(mix(vec3(lum(c)),c,1.35)*1.08,0.,1.);
   float cover=sky>.5?.55+.3*G.b:clamp(.35+.5*t+(LK.x+LK.y)*.35*smoothstep(.2,.7,t)+.25*(G.b+.5)-.25*smoothstep(.75,1.,l),0.,1.);
   cover*=tooth;
   vec3 s=mix(paper,pig*(1.-.25*LK.z*smoothstep(.6,.9,t)),clamp(cover,0.,1.));
   s=mix(s,pig*.45,max(edge,iso*.5)*.7*fadeF);
   return mix(o,s,k);
  }
  if(w<22.5){
   // Charcoal: smudged, grainy and dramatic, rubbed along the stroke, on grey toothy paper.
   vec3 paper=vec3(.86,.84,.8)*(1.+.06*G.r);
   float smear=drift(vec2(q.x*.012+q.y*.006,q.y*.05))-.5;
   float ink=smoothstep(.12,.85,t+smear*.25);
   ink=ink*(.55+.9*(G.r+.5))*(sky>.5?.35:1.);
   ink=max(ink,max(edge,iso*.5)*.9*fadeF);
   ink=mix(ink,ink*.4,far*.6);
   return mix(o,mix(paper,vec3(.08,.08,.09),clamp(ink,0.,.97)),k);
  }
  if(w<23.5){
   // Chalkboard: chalk on a dark green board, lights hatched in white, outlines in pastel, all dusty.
   vec3 board=vec3(.12,.19,.16)*(1.+.12*G.a);
   float dust=.65+.7*(G.b+.5);
   if(sky>.5)return mix(o,board+vec3(.6)*smoothstep(.6,1.,l)*.25*dust,k);
   float lt=1.-t;
   float chalk=(LK.x*smoothstep(.45,.65,lt)*.8+LK.y*smoothstep(.68,.85,lt)+smoothstep(.85,1.,lt)*.6)*fadeF;
   vec3 tint=mix(vec3(.93),clamp(c*1.4,0.,1.),.4);
   vec3 s=board+tint*clamp(chalk*dust,0.,1.)*.8;
   s+=mix(vec3(.95,.85,.55),vec3(.9),.5)*max(edge,iso*.6)*fadeF*dust*.8;
   s+=vec3(.06)*far;
   return mix(o,s,k);
  }
  if(w<24.5){
   // Markers: a few flat, saturated tones, laid in overlapping strokes that darken where they cross, white
   // paper left for the lights, and a fine black liner.
   vec3 paper=vec3(.99,.98,.96);
   float n=4.,g=l*n,lq=(floor(g)+.5)/n;
   vec3 fill=clamp(mix(vec3(lum(c)),c,1.5)*lq/max(l,.03),0.,1.);
   float strokes=drift(vec2((q.x+q.y)*.018,(q.y-q.x)*.42));
   fill*=1.-.12*smoothstep(.45,.7,strokes);
   vec3 s=mix(fill,paper,smoothstep(.82,.95,l)*(1.-sky*.5));
   s=mix(s,vec3(.04),max(edge,iso*.7)*fadeF);
   return mix(o,s,k);
  }
  // Notebook doodle: blue ballpoint on ruled paper, red margin, scribbled shading.
  vec3 paper=vec3(.98,.98,.95);
  float row=abs(fract(q.y/26.)-.5)*26.;
  paper=mix(paper,vec3(.62,.75,.92),(1.-smoothstep(.4,1.1,row))*.7);
  float mx=gl_FragCoord.x*look.z-70.;
  paper=mix(paper,vec3(.92,.45,.45),(1.-smoothstep(.5,1.4,abs(mx)))*.8);
  if(sky>.5)return mix(o,paper,k);
  float ink=max(LK.x*smoothstep(.4,.6,t),LK.y*smoothstep(.66,.86,t));
  ink=max(ink,max(edge,iso*.6))*fadeF*(.7+.6*(G.b+.5));
  return mix(o,mix(paper,vec3(.1,.17,.52),clamp(ink,0.,.95)),k);
 }
 // Comic book: flat colour in three tones, inked edges, and halftone dots in the shade.
 float n=3.,g=l*n,lq=(floor(g)+smoothstep(.42,.58,fract(g)))/n;
 vec3 s=clamp(c*(lq+.12)/max(l,.03),0.,1.);
 s=mix(vec3(lum(s)),s,1.35);
 float dark=1.-smoothstep(.15,.55,l);
 s*=1.-.55*dots(dark*.8,q,5.,.785,vec2(0.))*(1.-sky);
 s*=1.-.9*clamp(max(LI.x,LI.y),0.,1.)*(1.-far);
 return mix(o,s,k);
}
`
const vs=`precision highp float;
attribute vec3 pos, color;
attribute float kind;
uniform vec3 eye,rightV,upV,ahead,weather;
uniform vec2 focal;
uniform float time,shadowPass,mirrorPass,plane,objOn,shadowS,animS;
uniform mat3 objRot;
uniform vec3 objPos,shadowC,animC;
varying vec3 paint,loc,shade,shade2,surf;
varying float type;
void main(){
 surf=pos;
 vec3 p=objOn>.5?objRot*pos+objPos:pos;vec3 pigment=color/112.;
 // The material is in the low 4 bits; 16 marks a tree canopy, which sways more than scrub and grass do,
 // swinging further the higher it is in the crown.
 float kd=mod(kind,16.);bool crown=kind>15.5;
 if(kd>1.5&&kd<2.5){
  // In a storm the crowns lash quickly, with a fast shiver over the sway, rather than swaying slowly further.
  // v2.55: g runs 0 (calm) to 1 (weather 10). The swing gets wider with it, but its speed goes with g², so
  // a level-6 wind bends the trees well over at a moderate pace and only the worst storms make them thrash.
  if(crown){float g=clamp((weather.y-.3)/1.1,0.,1.),f=g*g*.8+g*.2,w=.07*(1.+g*2.2+g*g*3.5);p.x+=w*sin(time*(.6+f*5.)+p.z*.07+p.x*.05)+w*(.25+f*.75)*sin(time*(1.8+f*14.)+p.y*.6+p.z*.4);p.z+=w*.5*sin(time*(.5+f*4.4)+p.x*.06)+w*f*.45*sin(time*(2.3+f*12.)+p.y*.5);}
  else p.x+=.02*(1.+weather.y*1.4)*sin(time*(.9+weather.y*.6)+p.z*.51+p.y*.53);
 }
 if(kd>2.5&&kd<3.5){
  p.x+=.014*sin(time*1.7+p.x*.92+p.z*.7+p.y*2.);
  if(shadowPass<.5)p.y-=.94*smoothstep(67.,99.,length(pos-eye));
 }
 if(kd>7.5&&kd<8.5){float k=fract(time*(.82+pigment.z*.4)+pigment.x);p.y+=4.*k*(1.-k)*pigment.y;p.z+=k*1.4;}
 if(kd>5.5&&kd<6.5)p.y+=.045*sin(time*4.+pos.x*4.+pos.z*6.);
 loc=p;paint=pigment;type=kd;
 // Two sun-aligned shadow maps that follow the player: the world, and a small one for animals.
 vec3 q=p-shadowC,q2=p-animC;
 shade=vec3(dot(q,vec3(.784,0.,-.621)),dot(q,vec3(.332,.845,.419)),dot(q,vec3(-.524,.534,-.662)))/vec3(shadowS,shadowS,2100.);
 shade2=vec3(dot(q2,vec3(.784,0.,-.621)),dot(q2,vec3(.332,.845,.419)),dot(q2,vec3(-.524,.534,-.662)))/vec3(animS,animS,2100.);
 if(shadowPass>.5){gl_Position=vec4(shade.xy,-shade.z,1.);return;}
 if(mirrorPass>.5)p.y=plane*2.-p.y;
 vec3 delta=p-eye;float z=dot(delta,ahead);
 gl_Position=vec4(dot(delta,rightV)*focal.x,dot(delta,upV)*focal.y,z*1.000124-.52,z);
}`
const fs=`precision highp float;
varying vec3 paint,loc,shade,shade2,surf;
varying float type;
uniform vec3 eye;
uniform float time,shadowPass,mirrorPass,plane,fade;
uniform vec2 viewport;
uniform vec4 tint,fires[4];
uniform sampler2D shadows,mirror,animShadows;
uniform float shadowS,animS;
${paletteGL}
float testShadow(sampler2D map,vec2 uv,float z){
 vec3 sampleRG=texture2D(map,uv).rgb;
 // Ground receiving object shadows only needs a sub-metre offset.
 if(type>8.5&&sampleRG.b<.5)z+=.00077;
 return smoothstep(-.00012,.00012,sampleRG.x+sampleRG.y/255.-z);
}
float shadowIn(sampler2D map,vec3 s,float texel){
 float e=max(abs(s.x),abs(s.y));
 if(e>.999)return 1.;
 vec2 uv=s.xy*.5+.5;
 float z=.5-s.z*.5-.00084,l=0.;
 // 3x3 filtered lookup, rotated a little per pixel so edges stay soft rather than stepped.
 float r=hash(gl_FragCoord.xy)*6.283;
 mat2 rot=mat2(cos(r),sin(r),-sin(r),cos(r));
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)l+=testShadow(map,uv+rot*vec2(float(i),float(j))*texel*1.25,z);
 return mix(l/9.,1.,smoothstep(.8,.99,e));
}
// --- the looks' surface pass: marks fixed to the surface (the model's own space for animals and people),
// fading as they shrink below a pixel so nothing crawls or shimmers.
#ifdef GL_OES_standard_derivatives
vec3 facetN(vec3 p){return normalize(cross(dFdx(p),dFdy(p)));}
float foot(vec3 p){return length(fwidth(p));}
#else
vec3 facetN(vec3 p){return vec3(0.,1.,0.);}
float foot(vec3 p){return .002*length(p-eye);}
#endif
float fbm(vec2 p){return drift(p)*.65+drift(p*2.37+7.)*.35;}
// Hatching that keeps its spacing on screen: two octaves of world-fixed lines, blended by distance.
float hatch(vec2 uv,vec2 dir,float fw,float base){
 float lv=log2(max(fw*5.,base)/base),i=floor(lv),f=fract(lv);
 float s0=base*exp2(i),s1=s0*2.,t0=dot(uv,dir)/s0,t1=dot(uv,dir)/s1;
 float wob=.12*(drift(uv*3.1)-.5);
 float h0=1.-smoothstep(.08,.24,abs(fract(t0+wob)-.5)),h1=1.-smoothstep(.08,.24,abs(fract(t1+wob)-.5));
 return mix(h0,h1,f);
}
vec3 lookSurface0(vec3 col,float lit,float d,vec3 ray,float w){
 float k=look.y;
 // Past where the marks have faded, only the broad pigment drift and the light are left to do.
 if(d>(w<2.5?75.:w<4.5?210.:w<6.5?1e9:w<7.5?210.:300.)){
  if(w<2.5){float pv=drift(surf.xz*.021+surf.y*.017);col*=1.+k*(pv-.5)*vec3(.13,.05,-.09);col=mix(col,col*mix(vec3(.84,.9,1.1),vec3(1.07,1.,.9),smoothstep(.15,.85,lit)),.55*k);}
  return col;
 }
 vec3 Nl=facetN(surf),N=facetN(loc);
 if(dot(N,ray)>0.)N=-N;
 vec3 a=abs(Nl);
 vec2 uv=a.y>a.x&&a.y>a.z?surf.xz:a.x>a.z?surf.zy:surf.xy;
 float fw=foot(surf),l=lum(col);
 float sun=clamp(dot(N,normalize(sunRay)),0.,1.)*lit;
 if(w<2.5){
  // Gouache: dry-brush strokes laid along the surface, paper catching on their ridges; pigment drifting
  // warm and cool across a hillside; cool, rich shadows and warm lit faces.
  float near=1.-smoothstep(.06,.3,fw);
  vec2 st=vec2(uv.x*.62+uv.y*.21,(uv.y-uv.x*.34)*2.4);
  near*=1.-smoothstep(20.,70.,d);
  float b=fbm(st*1.6),dry=smoothstep(.58,.8,b),wet=1.-smoothstep(.22,.48,b);
  col=mix(col,col*1.1+.02,dry*.55*k*near);
  col*=1.-.08*wet*k*near;
  float pv=fbm(surf.xz*.021+surf.y*.017);
  col*=1.+k*(pv-.5)*vec3(.13,.05,-.09);
  col=mix(col,col*mix(vec3(.84,.9,1.1),vec3(1.07,1.,.9),smoothstep(.15,.85,lit*.7+sun*.3)),.55*k);
 }else if(w<3.5){
  // Canvas: only a faint warmth on the sunlit faces; the cloth is on the screen.
  col*=1.+k*.04*sun*vec3(1.,.6,.1);
 }else if(w<4.5){
  // Field journal: soft graphite in the shade, laid in two directions as it deepens; a whisper of line
  // where facets meet and along silhouettes. About a sixth of a real sketch.
  float ln=l/(1.-.8*weather.x);
  float shade=(1.-lit)*.7*(1.-weather.x)+(1.-smoothstep(.15,.62,ln))*.75*smoothstep(.95,.6,a.y);
  float h=hatch(uv,normalize(vec2(.8,.6)),fw,.07)*smoothstep(.15,.55,shade);
  h+=hatch(uv,normalize(vec2(-.5,.86)),fw,.09)*smoothstep(.55,.95,shade)*.7;
  h*=1.-smoothstep(60.,200.,d);
  float e=0.;
  #ifdef GL_OES_standard_derivatives
  e=clamp(length(fwidth(N))*1.2,0.,1.)*(1.-smoothstep(25.,120.,d));
  e=max(e,smoothstep(.04,.18,fwidth(d)/max(d,1.))*(1.-smoothstep(80.,300.,d)));
  #endif
  vec3 lead=vec3(.32,.31,.33);
  col=mix(col,col*.58+lead*.24,k*min(1.,.5*h+.5*e));
 }else if(w<6.5){
  // Storybook: light laid on in two soft bands, like a painted illustration, and the lit side warmed.
  float band=smoothstep(.28,.42,sun)*.55+smoothstep(.62,.74,sun)*.45;
  col*=mix(1.,mix(.9,1.07,band),k*mix(1.,.35,smoothstep(.7,.95,a.y)));
  col=mix(col,col*vec3(1.04,1.,.94),k*band*.6);
 }else if(w<7.5){
  // Woodblock: the grain of the block in the ink, and fine parallel cuts in the darker passages.
  float near=1.-smoothstep(.05,.25,fw);
  float wood=drift(vec2(uv.x*.35+uv.y*.1,uv.y*5.5))-.5;
  col*=1.+k*.07*wood*near;
  float ln=l/(1.-.8*weather.x);
  float shade=(1.-lit)*.6*(1.-weather.x)+(1.-smoothstep(.1,.42,ln))*.8*smoothstep(.95,.6,a.y);
  float h=hatch(uv,normalize(vec2(.94,.34)),fw,.06)*smoothstep(.45,.85,shade)*(1.-smoothstep(70.,210.,d));
  col=mix(col,col*.6,k*.4*h);
 }else{
  // Watercolour: washes that bloom unevenly across a surface, and pigment gathering where facets meet.
  float bloom=fbm(surf.xz*.07+surf.y*.05+7.)-.5;
  col*=1.+k*bloom*vec3(.12,.09,.06)*(1.-smoothstep(120.,300.,d));
  float e=0.;
  #ifdef GL_OES_standard_derivatives
  e=clamp(length(fwidth(N))*.9,0.,1.)*(1.-smoothstep(20.,90.,d));
  #endif
  col*=1.-k*.14*e;
 }
 return col;
}
// Thin pencil hatching for the drawn looks: about one line every six pixels, fixed to the surface.
float fineHatch(vec2 uv,vec2 dir,float fw,float base){
 float lv=log2(max(fw*6.,base)/base),i=floor(lv),f=fract(lv);
 float s0=base*exp2(i),t0=dot(uv,dir)/s0,t1=t0*.5;
 float wob=.1*(drift(uv*2.3)-.5);
 return mix(1.-smoothstep(.05,.16,abs(fract(t0+wob)-.5)),1.-smoothstep(.05,.16,abs(fract(t1+wob)-.5)),f);
}
// The same on the paper, a line every sp pixels, a little wavering.
float paperHatch(vec2 q,vec2 dir,float sp){
 float t=dot(q,dir)/sp+.12*(drift(q*.02)-.5);
 return 1.-smoothstep(.07,.2,abs(fract(t)-.5));
}
// The surface facts the later looks draw with (v2.38).
void lookInfo(vec3 col,float lit,float d,vec3 ray,float wet,float veg){
 vec3 N=facetN(loc);if(dot(N,ray)>0.)N=-N;
 float e=0.,de=0.,fy=.02*d,fg=.02*d;
 #ifdef GL_OES_standard_derivatives
 e=clamp(length(fwidth(N))*1.4,0.,1.)*(1.-smoothstep(40.,220.,d));
 de=smoothstep(.03,.12,fwidth(d)/max(d,1.))*(1.-smoothstep(150.,600.,d));
 fy=max(fwidth(loc.y),.002);fg=max(length(fwidth(loc.xz)),.002);
 #endif
 float sun=clamp(dot(N,normalize(sunRay)),0.,1.)*lit;
 float dy=abs(fract(loc.y/10.+.5)-.5)*10.,dY=abs(fract(loc.y/50.+.5)-.5)*50.;
 float con=(1.-smoothstep(fy*.6,fy*1.6,dy))*.6+(1.-smoothstep(fy*.9,fy*2.4,dY));
 vec2 gq=abs(fract(loc.xz/20.+.5)-.5)*20.;
 float grid=(1.-smoothstep(fg*.7,fg*2.,min(gq.x,gq.y)))*(1.-smoothstep(150.,700.,d))*step(.75,N.y);
 LI=vec4(e,de,loc.y,sun);LJ=vec4(con,grid,wet,veg);
 // The drawn looks (v2.39): three layers of hatching fixed to the surface, and lines where the tone steps.
 if(look.x>18.5){
  vec3 Nl=facetN(surf),a=abs(Nl);
  vec2 uv=a.y>a.x&&a.y>a.z?surf.xz:a.x>a.z?surf.zy:surf.xy;
  float fw=foot(surf);
  // The boiling-line sketch redraws itself seven times a second.
  if(look.x>25.5)uv+=(vec2(hash(vec2(floor(time*7.),1.)),hash(vec2(floor(time*7.),2.)))-.5)*.35;
  float fade=1.-smoothstep(90.,260.,d);
  // Upright surfaces carry fine hatching that follows them; flat ground and water are hatched on the
  // paper instead (water in level strokes), so the lines never converge into a ploughed field.
  float level=max(smoothstep(.72,.86,a.y),wet);
  vec2 q=sq();if(look.x>25.5)q+=floor(time*7.)*vec2(13.,7.);
  vec3 wh=vec3(fineHatch(uv,normalize(vec2(.83,.56)),fw,.05),fineHatch(uv,normalize(vec2(-.6,.8)),fw,.06),fineHatch(uv,normalize(vec2(.99,-.12)),fw,.04))*fade;
  vec3 sh=wet>.5?vec3(paperHatch(q,vec2(0.,1.),5.),paperHatch(q,vec2(.2,.98),7.),paperHatch(q,vec2(0.,1.),3.))
                 :vec3(paperHatch(q,normalize(vec2(.83,.56)),6.),paperHatch(q,normalize(vec2(-.6,.8)),6.5),paperHatch(q,normalize(vec2(.99,-.12)),4.5));
  LK.xyz=mix(wh,sh,level);
  float t=lum(col)/(1.-.8*weather.x)*4.;
  #ifdef GL_OES_standard_derivatives
  float fl=max(fwidth(t),.001);LK.w=(1.-smoothstep(fl*.5,fl*1.6,abs(fract(t+.5)-.5)))*(1.-smoothstep(30.,160.,d));
  #endif
 }
}
vec3 lookSurface(vec3 col,float lit,float d,vec3 ray){
 float w=look.x;
 if(w>8.5&&w<9.5)return lookSurface0(col,lit,d,ray,2.);
 if(w>8.5)return col;
 return lookSurface0(col,lit,d,ray,w);
}
vec3 water(vec3 ray,float dist,float light){
 float lake=paint.y,deep=smoothstep(.0,.96,paint.x);
 vec2 p=loc.xz;
 float t=time*mix(.94,.21,lake);
 // Low frequency swell under longer broken strokes, running downstream.
 float roll=drift(p*vec2(.23,.76)+vec2(.12,-.64)*t);
 vec2 current=p*vec2(.6,3.)+vec2(.1,-1.41)*t+roll*1.83;
 float chop=drift(current);
 float ripple=drift(current*vec2(1.8,2.7)+vec2(.21*t,-.75*t));
 float fade=1.-smoothstep(17.,122.,dist);
 float phase=sin(9.*p.y+roll*11.+p.x*.8-2.*t);
 vec2 offset=vec2(.009*(chop-.5),.022*(roll-.5)+.008*phase+.004*(ripple-.5));
 offset*=mix(.87,.21,lake)*(.1+.9*fade);
 vec2 uv=clamp(gl_FragCoord.xy/viewport+offset,.003,.997);
 vec3 reflected=texture2D(mirror,uv).rgb;
 float grazing=pow(1.-abs(ray.y),3.);
 float fresnel=(.08+.71*grazing+.06*lake)*(.62+.38*deep);
 float local=(1.-smoothstep(.5,5.,abs(loc.y-plane)))*(1.-smoothstep(165.,330.,dist));
 vec3 bed=mix(vec3(.45,.45,.34),vec3(.144,.242,.211),deep);
 bed*=.64+.39*light+.075*roll;
 vec3 c=mix(bed,mix(mix(vec3(.27,.37,.37),vec3(.65,.69,.76),grazing),reflected*vec3(.94,.96,.91),local),fresnel);
 float gold=pow(max(0.,dot(vec3(ray.x,-ray.y,ray.z),normalize(sunRay))),53.);
 float strokes=smoothstep(.67,.85,chop*.63+ripple*.37);
 c+=vec3(.99,.75,.46)*gold*(.17+strokes*.73)*light;
 float line=sin(23.*p.y-3.*t+roll*8.+chop*2.);
 c+=vec3(.52,.66,.72)*strokes*smoothstep(.67,.93,line)*fade*(.25-.19*lake);
 float edge=1.-smoothstep(.009,.066,abs(deep-.08-.025*phase));
 c=mix(c,vec3(.68,.81,.84),edge*smoothstep(.3,.72,roll)*(.36-.24*lake)*fade);
 // Elevation is a downstream phase coordinate on sloping water.
 if(paint.z>.01){
  float surge=drift(vec2(.47*p.x+.33*p.y,loc.y*2.1+time*2.5+chop));
  float foam=smoothstep(.53,.84,.55*surge+.3*roll+.15*ripple);
  c=mix(c,vec3(.78,.87,.86),paint.z*(.1+.71*foam));
 }
 return c;
}
void main(){
 if(shadowPass>.5){
  float f=gl_FragCoord.z*255.;
  gl_FragColor=vec4(floor(f)/255.,fract(f),step(8.5,type),1.);return;
 }
 if(mirrorPass>.5&&(loc.y<plane-.035||abs(type-1.)<.4))discard;
 vec3 dp=loc-eye;float d=length(dp);vec3 ray=dp/d;
 vec3 col=paint;float lit=1.;
 lit=min(shadowIn(shadows,shade,1./3072.),shadowIn(animShadows,shade2,1./1024.));
 lit=mix(lit,1.,clamp(weather.x*.9+climate2.z*.35+climate2.y*.4,0.,.95));
 col*=mix(vec3(.606,.664,.84),vec3(1.085,.955,.83),lit);
 col+=vec3(.061,.059,.109)*(1.-smoothstep(.09,.65,col.g));
 if(type>1.5&&type<2.5&&paint.r>paint.b*1.7){
  col=mix(col,paint*vec3(1.23,1.19,1.)+vec3(.07,.048,.05),.41);
 }
 if(type>2.5&&type<3.5){
  col=mix(col,paint*vec3(1.15,1.11,1.)+vec3(.08,.07,.06),.53);
 }
 if(type>3.5&&type<4.5)col=mix(col,paint*vec3(1.24,1.12,1.)+vec3(.084,.066,.053),.59);
 if(type>4.5&&type<5.5){
  float u=loc.x+loc.z*.45;
  float swell=drift(vec2(.29*u,loc.y*.092+time*.94));
  float strands=drift(vec2(u*2.2+.52*swell,loc.y*.27+time*3.));
  float air=smoothstep(.28,.93,swell*.53+strands*.47);
  col=mix(col,vec3(.82,.92,.93),.17+.62*air);
 }
 if(type>7.5&&type<8.5)col=vec3(.79,.913,1.);
 if(type>6.5&&type<7.5){if(mirrorPass>.5)discard;col=mix(vec3(.236,.405,.49),vec3(.58,.735,.79),.5+.5*sin(time*2.+loc.x*3.+loc.z*4.));}
 if(type>5.5&&type<6.5)col=mix(col,vec3(.9,.97,1.),.37+.25*drift(loc.xz*4.+time*2.));
 if(type>.5&&type<1.5)col=water(ray,d,lit);
 // Cool bounce in the snow and soft reflected light in the valley.
 float white=smoothstep(.52,.83,min(paint.r,paint.b));
 if(type>8.5||type<.5||abs(type-2.)<.2){
  col=mix(col,col*vec3(.88,.915,1.015),white);
  col+=vec3(.17,.16,.14)*smoothstep(480.,790.,loc.y)*smoothstep(.39,.72,paint.b);
  col*=.9+.1*smoothstep(0.,26.,d);
 }
 if(look.y>0.&&look.x>9.5&&mirrorPass<.5)lookInfo(col,lit,d,ray,step(abs(type-1.),.4),step(abs(type-2.5),.9));
 // Not on grass blades (too small to carry a mark), water, spray or particles.
 if(look.y>0.&&look.x>1.5&&abs(look.x-3.)>.5&&abs(look.x-5.)>.5&&mirrorPass<.5&&(type<.5||abs(type-2.)<.5||type>8.5||abs(type-4.)<.5))col=lookSurface(col,lit,d,ray);
 // Haze pools between slopes and thins above the summits.
 float haze=1.-exp(-.00043*d-.57*(1.-exp(-.005*d)));
 haze*=1.-.38*smoothstep(320.,860.,loc.y);
 float basin=clamp(eye.y+7.,18.,220.);
 float fogline=basin+44.*sin(loc.x*.005+loc.z*.006)+21.*sin(loc.z*.014+time*.04);
 float mist=exp(-abs(loc.y-fogline)*.027)*smoothstep(32.,365.,d);
 float wisps=drift(loc.xz*.011+time*.013);
 mist+=.76*exp(-abs(loc.y-basin-37.-wisps*34.)*.037)*smoothstep(100.,390.,d);
 float air=1.-smoothstep(145.,245.,basin);
 haze+=mist*(1.-haze)*.54;
 haze+=(1.-haze)*air*.36*smoothstep(24.,180.,d);
 vec3 fog=mix(vec3(.474,.536,.714),vec3(.895,.787,.831),smoothstep(510.,2600.,d)*.74);
 fog+=vec3(.16,.128,.115)*mist;
 col=mix(col,fog,haze);
 // Integrate a thin bank of mist over the visible part of the valley.
 if(d>42.){
  float mistLight=0.;
  for(int i=0;i<3;i++){
   float depth=(.15+float(i)*.30)*min(480.,d);
   vec3 m=eye+ray*depth;
   float curl=drift(m.xz*vec2(.008,.016)+vec2(time*.005,0.));
   float layer=abs(m.y-(basin-15.+30.*curl+10.*sin(m.z*.018)));
   mistLight+=exp(-.091*layer)*smoothstep(37.,226.,depth)*(.56+.44*curl);
  }
  col=mix(col,vec3(.735,.765,.905),min(.29,.154*mistLight));
 }
 float sunDist=distance(ray,normalize(sunRay));
 col+=vec3(1.,.64,.32)*exp(-5.3*sunDist)*(.081+.371*smoothstep(10.,380.,d));
 float opacity=1.;
 if(abs(type-1.)<.4){
  float angle=pow(1.-abs(ray.y),3.);
  opacity=mix(.13,mix(.73,.94,smoothstep(5.,18.,d)),smoothstep(.0,.99,paint.x));
  opacity=mix(opacity,1.,max(angle,smoothstep(27.,160.,d)));
 }
 if(fade>0.)opacity=fade;
 col=mix(col,tint.rgb,tint.a);
 // Firelight: warm and flickering, it matters most after dark.
 vec3 glow=vec3(0.);
 for(int i=0;i<4;i++){
  if(fires[i].w<=0.)continue;
  vec3 q=fires[i].xyz-loc;float r=length(q);
  glow+=vec3(1.,.5,.2)*fires[i].w*(1.4/(1.+r*r*.09))*(.55+.45*clamp(q.y/max(r,.01)+.6,0.,1.));
 }
 // Night vision: animals and birds glow solid green, unfogged, so they stand out at any distance and in
 // any light; everything else is grey.
 if(nightv.x>.5&&nightv.y>.5){float l=dot(col,vec3(.299,.587,.114));gl_FragColor=vec4(mix(vec3(.62,1.,.6),vec3(.95,1.,.92),l),1.);return;}
 vec3 outc=mirrorPass>.5?col:finishColor(atmosphere(col,d,time));
 if(look.y>0.&&look.x>1.5&&mirrorPass<.5)outc=lookGrade(outc,d,lit,0.);
 outc+=paint*glow*(.12+.88*weather.x);
 if(nightv.x>.5)outc=nvGrey(outc);
 gl_FragColor=vec4(outc,opacity);
}`
const skyVS=`attribute vec2 xy;varying vec2 uv;void main(){uv=xy;gl_Position=vec4(xy,0.,1.);}`
const skyFS=`precision highp float;
uniform vec3 rightV,upV,ahead;
uniform vec2 focal;
uniform float time,mirrorPass;
varying vec2 uv;
${paletteGL}
void main(){
 vec3 ray=normalize(ahead+rightV*uv.x/focal.x+upV*uv.y/focal.y);
 if(mirrorPass>.5)ray.y=-ray.y;
 float h=max(ray.y,0.);
 float dusk=climate2.x,cov=climate2.z,storm=weather.y;
 vec3 day=mix(vec3(.84,.88,.95),vec3(.38,.55,.86),smoothstep(.005,.52,h));
 vec3 eve=mix(vec3(1.,.62,.42),vec3(.43,.45,.7),smoothstep(.0,.45,h));
 vec3 col=mix(mix(vec3(1.,.786,.722),vec3(.43,.531,.772),smoothstep(.005,.52,h)),day,.35);
 col=mix(col,eve,dusk*.85);
 vec2 p=ray.xz/(h+.06)*vec2(1.8,4.9)+vec2(time*(.014+storm*.05),0.);
 float f=drift(p)+.43*drift(p*2.9)+.12*drift(p*9.);
 float cloud=smoothstep(.915-cov*.5,.968-cov*.36,f)*smoothstep(.04,.24,h)*mix(.61,.97,cov);
 vec3 cc=mix(mix(vec3(.88,.81,.87),vec3(1.,.908,.816),smoothstep(1.03,1.07,f)),vec3(.5,.52,.56)-.12*storm,cov*.8);
 cc=mix(cc,vec3(1.,.66,.5),dusk*.5*(1.-cov));
 float r=distance(ray,normalize(sunRay));
 col+=(vec3(.55,.36,.21)*exp(-5.*r)+vec3(.64,.63,.49)*(1.-smoothstep(.024,.028,r)))*(1.-cov*.85);
 col=mix(col,cc,cloud);
 col=mix(col,vec3(.62,.65,.7)-.1*storm,cov*cov*.55);
 col=mix(col,vec3(.07,.1,.2)+cloud*.07,weather.x*.94);
 float m=distance(ray,normalize(vec3(.45,.5,.74)));
 col+=weather.x*(1.-cov)*(vec3(.85,.88,.95)*(1.-smoothstep(.018,.022,m))+vec3(.12,.14,.2)*exp(-9.*m));
 col+=weather.x*(1.-cov)*step(.997,hash(floor(ray.xy*390.+ray.z*50.)))*smoothstep(.02,.45,h);
 vec3 sc=mirrorPass>.5?col:finishColor(atmosphere(col,1600.,time));
 LI.z=ray.y;LJ.x=r;
 if(look.y>0.&&look.x>1.5&&mirrorPass<.5)sc=lookGrade(sc,1600.,1.,1.);
 gl_FragColor=vec4(nightv.x>.5?nvGrey(sc)*.85:sc,1.);
}`

// Print treatments operate on the antialiased scene, leaving the HUD untouched.

// --- The post looks (v2.40): one full-screen pass over the finished world, reading its colour and depth.
// The depth buffer is affine in 1/z (engine.js projection), so on any flat face it changes linearly across
// the screen: a jump in it is a silhouette, a kink in it is a crease between facets.
const postVS=`attribute vec2 xy;varying vec2 uv;void main(){uv=xy*.5+.5;gl_Position=vec4(xy,0.,1.);}`
const postFS=`precision highp float;
varying vec2 uv;
uniform sampler2D colTex,depTex,grain;
uniform vec2 res;
uniform vec4 post; // x mode (1 outline · 2 Moebius · 3 hand-drawn · 4 one-bit · 5 oil paint · 6 ink), y strength, z time, w pixel scale
uniform vec3 rightV,upV,ahead;
uniform vec2 focal;
uniform float lineW; // ink line width, ×
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lum(vec3 c){return dot(c,vec3(.26,.62,.12));}
float D(vec2 p){return texture2D(depTex,p).r;}
// Inverse depth (proportional to 1/z) and metres.
float W(float d){return max(1.000124-(d*2.-1.),1e-6);}
float Z(float d){return .52/W(d);}
// Silhouette and crease strength at p, sampling r pixels out.
vec2 edgesAt(vec2 p,float r){
 // Whole pixels only: with nearest depth sampling a fractional offset reads as a false crease.
 p=(floor(p*res)+.5)/res;r=max(1.,floor(r+.5));
 vec2 o=r/res;
 float c=D(p),l=D(p-vec2(o.x,0.)),rr=D(p+vec2(o.x,0.)),u=D(p+vec2(0.,o.y)),dn=D(p-vec2(0.,o.y));
 float wc=W(c),wl=W(l),wr=W(rr),wu=W(u),wd=W(dn);
 // A kink is measured against the slope it sits on, so a plane seen edge-on (distant water) stays clean.
 float gx=abs(wr-wl)*.5,gy=abs(wu-wd)*.5;
 float kx=abs(wl+wr-2.*wc)/(gx+wc*.004),ky=abs(wu+wd-2.*wc)/(gy+wc*.004);
 float jump=max(max(abs(wl-wc),abs(wr-wc)),max(abs(wu-wc),abs(wd-wc)))/wc;
 float far=smoothstep(.9995,1.,c);
 float z=Z(c);
 float e1=smoothstep(.25,.6,jump);
 float e2=smoothstep(.5,1.1,max(kx,ky))*(1.-smoothstep(80.,320.,z));
 return vec2(max(e1,e2)*(1.-far*(1.-e1)),z);
}
float bayer2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bayer8(vec2 a){return bayer2(.25*a)*.0625+bayer2(.5*a)*.25+bayer2(a);}
vec3 kuwahara(vec2 p,float r){
 // Four overlapping square regions round the pixel; paint with the mean of the calmest one.
 vec2 px=1./res;vec3 m[4];vec3 s[4];
 for(int k=0;k<4;k++){m[k]=vec3(0.);s[k]=vec3(0.);}
 for(int j=0;j<=3;j++)for(int i=0;i<=3;i++){
  vec2 d=vec2(float(i),float(j))*r/3.;
  vec3 a=texture2D(colTex,p+vec2(-d.x,-d.y)*px).rgb,b=texture2D(colTex,p+vec2(d.x,-d.y)*px).rgb,
       c=texture2D(colTex,p+vec2(d.x,d.y)*px).rgb,e=texture2D(colTex,p+vec2(-d.x,d.y)*px).rgb;
  m[0]+=a;s[0]+=a*a;m[1]+=b;s[1]+=b*b;m[2]+=c;s[2]+=c*c;m[3]+=e;s[3]+=e*e;
 }
 vec3 best=m[0]/16.;float bv=1e9;
 for(int k=0;k<4;k++){vec3 mu=m[k]/16.,v=s[k]/16.-mu*mu;float t=v.r+v.g+v.b;if(t<bv){bv=t;best=mu;}}
 return best;
}
void main(){
 float mode=post.x,k=post.y,t=post.z,sc=post.w;
 vec3 o=texture2D(colTex,uv).rgb,c=o;
 vec2 q=gl_FragCoord.xy*sc;
 vec4 G=texture2D(grain,q/512.)-.5;
 float l=lum(o);
 if(mode<1.5){
  // Clean outlines: an even ink line round every silhouette and crease, over the colours as they are.
  vec2 e=edgesAt(uv,1.7/sc);
  c=mix(o,o*.18+vec3(.02,.02,.03),e.x*.92);
 }else if(mode<2.5){
  // Moebius: flat, sunny colour in a few tones, crosshatched shade, white glints, firm brown-black lines.
  vec2 e=edgesAt(uv,1.8/sc);
  float n=3.,g=l*n,lq=(floor(g)+smoothstep(.4,.6,fract(g)))/n;
  vec3 flatc=clamp(o*(lq+.1)/max(l,.03),0.,1.);
  flatc=mix(vec3(lum(flatc)),flatc,1.25);
  flatc=mix(flatc,flatc*vec3(1.06,1.,.88)+vec3(.04,.03,0.),.6);
  float h1=1.-smoothstep(.12,.26,abs(fract((q.x+q.y)/6.)-.5)),h2=1.-smoothstep(.12,.26,abs(fract((q.x-q.y)/6.)-.5));
  float hatchv=h1*smoothstep(.36,.26,l)+h2*smoothstep(.2,.1,l);
  flatc=mix(flatc,flatc*.35,clamp(hatchv,0.,1.)*.8*(1.-smoothstep(150.,500.,e.y)));
  flatc=mix(flatc,vec3(1.,.99,.95),smoothstep(.82,.9,l)*step(D(uv),.9995));
  c=mix(flatc,vec3(.1,.07,.06),e.x*.95);
 }else if(mode<3.5){
  // Hand-drawn: the lines pushed about by a slow wobble and redrawn eight times a second, thicker and
  // thinner as a pen would make them, over gently papered colour.
  float step8=floor(t*8.);
  vec2 wob=vec2(texture2D(grain,(q*.35+step8*vec2(37.,11.))/512.).a,texture2D(grain,(q*.35+step8*vec2(7.,53.)+200.)/512.).a)-.5;
  vec2 e=edgesAt(uv+wob*3.2/res,(1.6+1.1*(G.a+.5))/sc);
  vec3 paper=o*(1.+.05*G.r)+vec3(.03,.025,.015);
  c=mix(paper,vec3(.12,.1,.1),e.x*(.75+.3*(G.b+.5)));
 }else if(mode<4.5){
  // One-bit: two inks, outlines, and dithering fixed to directions in the world (mapped round a sphere
  // about the camera) so it holds still as you turn.
  vec2 sp=(uv*2.-1.);
  vec3 ray=normalize(ahead+rightV*sp.x/focal.x+upV*sp.y/focal.y);
  float px=focal.y*res.y*.5;
  vec2 sph=vec2(atan(ray.x,-ray.z),asin(clamp(ray.y,-1.,1.)))*px;
  float th=bayer8(sph);
  float v=clamp(l*1.35-.12,0.,1.);
  vec2 e=edgesAt(uv,1.5/sc);
  float bit=step(th,v)*(1.-e.x);
  c=mix(vec3(.2,.2,.16),vec3(.9,.93,.82),bit);
 }else if(mode<5.5){
  // Oil paint (Kuwahara): colour gathered into calm painted patches, edges kept, on canvas.
  vec3 p=kuwahara(uv,7./sc);
  p=mix(vec3(lum(p)),p,1.12);
  c=p*(1.+.05*G.g+.025*G.r);
 }else if(mode<6.5){
  // Ink everything: every colour change inked, as well as the shapes, over flattened colour.
  vec2 px=1./res;
  float tl=lum(texture2D(colTex,uv+vec2(-px.x,px.y)).rgb),tr=lum(texture2D(colTex,uv+px).rgb),bl=lum(texture2D(colTex,uv-px).rgb),br=lum(texture2D(colTex,uv+vec2(px.x,-px.y)).rgb);
  float cl=lum(texture2D(colTex,uv-vec2(px.x,0.)).rgb),cr=lum(texture2D(colTex,uv+vec2(px.x,0.)).rgb),cu=lum(texture2D(colTex,uv+vec2(0.,px.y)).rgb),cd=lum(texture2D(colTex,uv-vec2(0.,px.y)).rgb);
  float gx=(tr+2.*cr+br)-(tl+2.*cl+bl),gy=(tl+2.*cu+tr)-(bl+2.*cd+br);
  float ce=smoothstep(.1,.32,length(vec2(gx,gy)));
  vec2 e=edgesAt(uv,1.5/sc);
  float n=5.,g=l*n,lq=(floor(g)+.5)/n;
  vec3 flatc=clamp(o*lq/max(l,.03),0.,1.);
  c=mix(flatc,vec3(.06,.05,.07),max(ce*.85,e.x)*.95);
 }
 if(mode>6.5){
  // Ink everything II: colour edges found on all three channels (a green against a brown of the same tone
  // still gets its line), lines inked in a deep shade of what they outline rather than black, heavier
  // close by and finer and fainter with distance, the sky only lightly touched; flat colour with soft steps.
  float z=Z(D(uv)),skyK=smoothstep(.9995,1.,D(uv));
  // Whole-pixel offsets from the pixel's own centre (v2.48): fractional ones read the colour through linear
  // filtering, which smeared a soft grey halo round anything small, so animals looked blurred.
  float r=max(1.,floor(mix(1.7,1.,smoothstep(8.,140.,z))*lineW+.5));
  vec2 px=r/res,pc=(floor(uv*res)+.5)/res;
  vec3 tl=texture2D(colTex,pc+vec2(-px.x,px.y)).rgb,tr=texture2D(colTex,pc+px).rgb,bl=texture2D(colTex,pc-px).rgb,br=texture2D(colTex,pc+vec2(px.x,-px.y)).rgb;
  vec3 cl=texture2D(colTex,pc-vec2(px.x,0.)).rgb,cr=texture2D(colTex,pc+vec2(px.x,0.)).rgb,cu=texture2D(colTex,pc+vec2(0.,px.y)).rgb,cd=texture2D(colTex,pc-vec2(0.,px.y)).rgb;
  vec3 gx=(tr+2.*cr+br)-(tl+2.*cl+bl),gy=(tl+2.*cu+tr)-(bl+2.*cd+br);
  float g=sqrt(dot(gx,gx)+dot(gy,gy))/(.35+lum(o));
  float ce=smoothstep(.19,.52,g);
  vec2 e=edgesAt(uv,mix(2.,1.,smoothstep(8.,140.,z))*lineW/sc);
  // Thinner than a pixel's worth: the depth lines fade rather than shrink.
  float line=max(ce*.9,e.x*min(1.,lineW*1.4));
  // A crisp line, not a soft ramp.
  line=smoothstep(.3,.6,line);
  line*=mix(1.,.3,skyK)*(1.-.65*smoothstep(90.,700.,z));
  float n=5.,gg=l*n,lq=(floor(gg)+smoothstep(.3,.7,fract(gg)))/n;
  vec3 flatc=mix(clamp(o*lq/max(l,.03),0.,1.),o,skyK*.8);
  flatc=mix(vec3(lum(flatc)),flatc,1.1)*(1.+.025*G.r);
  vec3 ink=mix(o*.22,vec3(.035,.03,.045),.58);
  c=mix(flatc,ink,clamp(line,0.,1.)*.95);
 }
 gl_FragColor=vec4(mix(o,c,k),1.);
}`
