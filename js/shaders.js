const paletteGL=`
uniform float styleMode;
uniform vec3 weather;
uniform vec4 climate2;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
vec3 atmosphere(vec3 c,float d,float clock){
 float night=weather.x,storm=weather.y;
 vec3 dusk=mix(vec3(.53,.60,.69),vec3(.76,.8,.86),weather.z);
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
 if(styleMode<.5)return c;
 float l=dot(c,vec3(.26,.61,.13));
 if(styleMode<1.5){
  // Warm paper highlights, ink-blue half tones and a restrained pigment texture.
  c=mix(vec3(l),c,.99);
  c=c*(1.135-.118*c)-.038;
  c+=vec3(.072,.056,.099)*pow(1.-clamp(l,0.,1.),3.);
  c+=vec3(.027,.012,.009)*smoothstep(.5,1.,l);
  c=mix(c,floor(c*19.+.5)/19.,.13);
 }else{
  c=mix(vec3(l),c,.79)*vec3(.83,.96,1.12)+vec3(.027,.029,.048);
 }
 return c+.016*(hash(gl_FragCoord.xy)-.5);
}
const vec3 sunRay=vec3(-.273,.333,-.902);
`
const vs=`precision highp float;
attribute vec3 pos, color;
attribute float kind;
uniform vec3 eye,rightV,upV,ahead,weather;
uniform vec2 focal;
uniform float time,shadowPass,mirrorPass,plane,objOn,shadowS,animS;
uniform mat3 objRot;
uniform vec3 objPos,shadowC,animC;
varying vec3 paint,loc,shade,shade2;
varying float type;
void main(){
 vec3 p=objOn>.5?objRot*pos+objPos:pos;vec3 pigment=color/112.;
 if(kind>1.5&&kind<2.5)p.x+=.041*(1.+weather.y*3.)*sin(time*(1.2+weather.y*1.5)+p.z*.51+p.y*.53);
 if(kind>2.5&&kind<3.5){
  p.x+=.014*sin(time*1.7+p.x*.92+p.z*.7+p.y*2.);
  if(shadowPass<.5)p.y-=.94*smoothstep(67.,99.,length(pos-eye));
 }
 if(kind>7.5&&kind<8.5){float k=fract(time*(.82+pigment.z*.4)+pigment.x);p.y+=4.*k*(1.-k)*pigment.y;p.z+=k*1.4;}
 if(kind>5.5&&kind<6.5)p.y+=.045*sin(time*4.+pos.x*4.+pos.z*6.);
 loc=p;paint=pigment;type=kind;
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
varying vec3 paint,loc,shade,shade2;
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
  if(loc.x>1100.)u=(loc.x-loc.z)*.22;
  float flow=drift(vec2(u*2.1,loc.y*.22+time*2.7))+drift(vec2(1.2*u,loc.y*.075+time))*.49;
  col=mix(col,vec3(.81,.96,1.),.1+.58*smoothstep(.48,1.13,flow)+.15*smoothstep(.71,.87,drift(vec2(u*5.,loc.y*.21+time*3.7))));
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
 vec3 outc=mirrorPass>.5?col:finishColor(atmosphere(col,d,time));
 outc+=paint*glow*(.12+.88*weather.x);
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
 gl_FragColor=vec4(mirrorPass>.5?col:finishColor(atmosphere(col,1600.,time)),1.);
}`

// Print treatments operate on the antialiased scene, leaving the HUD untouched.
const printFS=`precision highp float;
varying vec2 uv;
uniform sampler2D sourceImage;
uniform vec2 viewport;
${paletteGL}
float luma(vec3 c){return dot(c,vec3(.235,.66,.105));}
float linework(float p,float strength){
 float stroke=abs(fract(p)-.5);
 return (1.-smoothstep(.025,.205,stroke))*strength;
}
vec3 sampleAt(vec2 v){return texture2D(sourceImage,v).rgb;}
void main(){
 vec2 pixel=gl_FragCoord.xy;
 float scale=clamp(viewport.y/815.,.82,2.2);
 vec2 pt=pixel/scale,stepUV=scale/viewport;
 float fibre=hash(pixel)-.5;
 float paper=drift(pt*.34)-.5;
 float tooth=drift(pt*.069)-.5;
 vec2 wander=vec2(paper,drift(pt*.24+28.)-.5)+tooth*.62;
 vec2 u=uv*.5+.5+stepUV*wander*(styleMode<3.5?1.7:1.05);
 vec2 dx=vec2(stepUV.x,0.),dy=vec2(0.,stepUV.y);
 vec3 c=sampleAt(u),a=sampleAt(u+dx),b=sampleAt(u-dx),l=sampleAt(u+dy),r=sampleAt(u-dy);
 vec3 mean=(c*2.+a+b+l+r)/6.;
 float v=luma(mean),e=length(vec2(luma(a-b),luma(l-r)));
 float wide=length(vec2(luma(sampleAt(u+2.3*dx)-sampleAt(u-2.3*dx)),luma(sampleAt(u+2.3*dy)-sampleAt(u-2.3*dy))));
 float edge=smoothstep(.062,.30,e*.9+wide*.33);
 vec3 ink=vec3(.116,.126,.173),stock=vec3(.987,.935,.824);
 vec3 outColor;
 if(styleMode<3.5){
  // Broken graphite contours, crossing pencil strokes and a translucent wash.
  float tilt=dot(pt,vec2(.83,-.55))+.53*paper+1.1*tooth;
  float h=linework(tilt/4.65,.41*(1.-smoothstep(.31,.6,v)));
  h+=linework(dot(pt,vec2(.36,.93))/6.2+.17*tooth,.30*(1.-smoothstep(.19,.41,v)));
  h*=.84+.42*drift(pt*.053);
  float trace=edge*(.74+.3*paper)+.24*smoothstep(.11,.34,wide);
  vec3 wash=mix(stock,mean,.44+.33*(1.-v));
  outColor=mix(wash,ink,clamp(h+trace+.062*paper,0.,.95));
  outColor+=.047*fibre+.034*paper+.026*tooth;
 }else if(styleMode<4.5){
  // Two cool printing inks, vermilion, ochre and unprinted paper.
  float level=v+.012*paper+.006*fibre;
  vec3 deep=vec3(.069,.14,.197),teal=vec3(.115,.354,.396);
  outColor=mix(deep,teal,smoothstep(.27,.295,level));
  outColor=mix(outColor,vec3(.422,.611,.586),smoothstep(.442,.471,level));
  outColor=mix(outColor,vec3(.865,.771,.562),smoothstep(.601,.619,level));
  outColor=mix(outColor,stock,smoothstep(.738,.761,level));
  float warm=smoothstep(.055,.14,mean.r-mean.b);
  outColor=mix(outColor,mix(vec3(.69,.241,.125),vec3(.942,.583,.247),step(.54,v)),warm*.91);
  outColor=mix(outColor,deep,.59*edge)+.043*fibre+.021*tooth;
 }else{
  // Opaque washes with a dry, dragged edge. Select the less varied side.
  vec3 t=sampleAt(u+dx*3.2+dy),s=sampleAt(u-dx*3.2-dy);
  vec3 nearColor=length(t-mean)<length(s-mean)?t:s;
  vec3 pigment=mix(mean,nearColor,.47);
  pigment=mix(vec3(luma(pigment)),pigment,1.24);
  pigment=mix(pigment,floor(pigment*12.+.5+tooth*.3)/12.,.58);
  outColor=pigment*vec3(.97,.943,.91)+vec3(.051,.04,.07);
  outColor+=.032*(drift(pt*vec2(.055,.57)+tooth)-.5)+.028*fibre;
  outColor-=edge*vec3(.063,.054,.032);
 }
 gl_FragColor=vec4(mix(sampleAt(uv*.5+.5),outColor,styleMode<3.5?.24:styleMode<4.5?.19:.37),1.);
}`
