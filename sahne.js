window.SAHNE=(()=>{
'use strict';
let K=null,bozuk=false;
const T=()=>window.THREE;
const ORTAK=`
uniform float uL,uT,uFogK;uniform vec3 uUst,uAlt;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float gur(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return gur(p)*.55+gur(p*2.13+7.1)*.29+gur(p*4.37+3.7)*.16;}
vec3 sisle(vec3 c,vec3 w,vec3 kam){float d=distance(kam,w),a=clamp(-w.y/55.,0.,1.);
float f=1.-exp(-pow(d*uFogK*(1.+a*1.1),1.35));return mix(c,mix(uUst,uAlt,smoothstep(3.,-34.,w.y)),f);}`;

function rasgele(t){return()=>{t|=0;t=t+0x6D2B79F5|0;let r=Math.imul(t^t>>>15,1|t);r=r+Math.imul(r^r>>>7,61|r)^r;return((r^r>>>14)>>>0)/4294967296}}
function h3(x,y,z){let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647-1274126177);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296}
function gurultu(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),s=v=>v*v*(3-2*v),a=s(x-X),b=s(y-Y),c=s(z-Z),l=(p,q,t)=>p+(q-p)*t;
return l(l(l(h3(X,Y,Z),h3(X+1,Y,Z),a),l(h3(X,Y+1,Z),h3(X+1,Y+1,Z),a),b),l(l(h3(X,Y,Z+1),h3(X+1,Y,Z+1),a),l(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),a),b),c)}
const unit=v=>Math.max(0,Math.min(1,v)),yumusak=(a,b,v)=>{const x=unit((v-a)/(b-a));return x*x*(3-2*x)},ara=(a,b,t)=>a+(b-a)*t;

function kur(canvas,{L,strips,forkA,forkB}){
  const t=T(),R=rasgele(20261217),az=Math.min(innerWidth,innerHeight)<600;
  const ren=new t.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  ren.toneMapping=t.ACESFilmicToneMapping;ren.toneMappingExposure=1.2;
  ren.shadowMap.enabled=true;ren.shadowMap.type=t.PCFShadowMap;
  const sahne=new t.Scene(),kam=new t.Camera();kam.matrixAutoUpdate=true;
  const U={uL:{value:L},uT:{value:0},uFogK:{value:.0145},uUst:{value:new t.Color()},uAlt:{value:new t.Color()}};

  function tasMat(opt){
    const m=new t.MeshStandardMaterial({color:opt.renk,roughness:.93,metalness:0});
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,U,{uKop:{value:opt.kopru?1:0}});
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;')
        .replace('#include <project_vertex>','#include <project_vertex>\nvec4 w_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw_=instanceMatrix*w_;\n#endif\nvW=(modelMatrix*w_).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float uKop;\n'+ORTAK)
        .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 sp=vW*(uKop>.5?1.:.2);
        float n1=fbm(sp*1.9),n2=gur(sp*11.)*.6+gur(sp*23.)*.4;
        float cz=abs(gur(sp*1.9+n1*2.2+n2*.18)-.5),fw=fwidth(cz)+.0001;
        float catlak=(1.-smoothstep(.006,.016+fw*1.4,cz))*smoothstep(.4,.6,gur(sp*.9+9.))*min(1.,.02/fw)*(uKop>.5?1.:.35);
        float yol=clamp(-vW.z/uL,0.,1.),isi=uKop*smoothstep(.3,.82,yol),nur=uKop*smoothstep(.76,.95,yol);
        diffuseColor.rgb*=(uKop>.5?.2+.95*n1*n1*1.6:.42+.95*n1)*(.6+.8*n2);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.94,.76),gur(sp*.6+2.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.085,.05),uKop*smoothstep(.56,.72,fbm(sp*.8+4.))*(1.-isi)*.55);
        diffuseColor.rgb*=1.-catlak*.85;`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {float yk=uKop>.5?n1*.12+n2*.045-catlak*.03:n1*.8+n2*.2;
        vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);
        vec3 gr=sign(dt)*(dFdx(yk)*r1+dFdy(yk)*r2);normal=normalize(abs(dt)*normal-gr*.85);}`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float nabiz=.75+.25*sin(uT*1.3-vW.z*.6);
        totalEmissiveRadiance+=vec3(1.,.42,.1)*catlak*isi*2.6*nabiz+vec3(1.,.46,.14)*isi*isi*.06+vec3(1.,.78,.42)*nur*(.35+.5*n1);`)
        .replace('#include <fog_fragment>','gl_FragColor.rgb=sisle(gl_FragColor.rgb,vW,cameraPosition);');
    };
    m.customProgramCacheKey=()=>'tas'+(opt.kopru?1:0);
    return m;
  }

  function kaya(det,kose,genlik,sik,tohum,bicim){
    const g0=new t.IcosahedronGeometry(1,det),p=g0.attributes.position,esle=new Map(),v=[],idx=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=Math.round(x*1e4)+','+Math.round(y*1e4)+','+Math.round(z*1e4);
      let j=esle.get(k);
      if(j===undefined){
        j=v.length/3;esle.set(k,j);
        const r=Math.pow(Math.abs(x)**kose+Math.abs(y)**kose+Math.abs(z)**kose,-1/kose);
        const n=(gurultu(x*sik+tohum,y*sik+3,z*sik+9)-.5)*2*genlik+(gurultu(x*sik*2.6+tohum,y*sik*2.6,z*sik*2.6)-.5)*genlik;
        let q=[x*r*(1+n),y*r*(1+n),z*r*(1+n)];
        if(bicim)q=bicim(q,x,y,z);
        v.push(...q);
      }
      idx.push(j);
    }
    const g=new t.BufferGeometry();g.setAttribute('position',new t.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();return g;
  }

  const kopMat=tasMat({kopru:true,renk:0x8d8577}),dagMat=tasMat({kopru:false,renk:0x5d5664});
  const D=new t.Object3D(),C=new t.Color();

  const taslar=[0,1,2,3].map(i=>kaya(az?4:6,9,.13,2.3,i*17+2,q=>{const kn=Math.max(Math.abs(q[0]),Math.abs(q[2]));return[q[0]*1.02,q[1]>0?.8+(gurultu(q[0]*2.2+i*9,3,q[2]*2.2)-.5)*.42-yumusak(.84,1.04,kn)*.5:q[1]*1.1,q[2]*1.02]}));
  const PARCA=20,kova=new Map(),kenar=[];
  const koy=(geo,z,o)=>{const k=Math.floor(z/PARCA)+'|'+geo;if(!kova.has(k))kova.set(k,[]);kova.get(k).push(o)};
  for(let z=-5,sira=0;z<L*.955;sira++){
    const q=unit(z/L),boy=ara(.5,.36,q)*(.82+R()*.4),m=z+boy/2;
    for(const s of strips(m)){
      const w=s.w,n=Math.max(1,Math.round(2*w/.66)),pay=[];let top=0;
      for(let k=0;k<n;k++){const a=.7+R()*.6;pay.push(a);top+=a}
      let x=s.c-w;
      for(let k=0;k<n;k++){
        const en=2*w*pay[k]/top,cx=x+en/2;x+=en;
        const uc=k===0||k===n-1,orta=Math.abs(cx-s.c)<.34||n<3;
        let eksik=z<4?0:uc?.13+.3*q:orta?0:.05+.12*q;
        if(n===1&&q>.8)eksik=(q-.8)*3.6;
        if(R()<eksik)continue;
        const sy=.1+R()*.1+(uc?.05:0);
        koy(Math.floor(R()*4),z,{x:cx+(uc?(R()-.4)*.16*(k?1:-1)*Math.min(1,w):(R()-.5)*.03),y:-sy+(R()-.5)*.035,z:m+(R()-.5)*.07,
          sx:en*.492,sy,sz:boy*.487,rx:(R()-.5)*.07,ry:(R()-.5)*(uc?.2:.07),rz:(R()-.5)*.06,c:.72+R()*.5,uc:uc&&n>2});
      }
    }
    z+=boy;
  }
  const alt=[0,1].map(i=>kaya(3,3,.34,1.5,i*31+50,q=>[q[0]*(q[1]<0?1+q[1]*.38:1),q[1]*(q[1]<0?1.5:.5),q[2]]));
  for(let z=-5;z<L*.66;z+=.95){
    const q=z/L;for(const s of strips(z)){
      if(s.w<.16||R()<.1+q*.75)continue;
      const en=s.w*(.5+R()*.28);
      koy(4+Math.floor(R()*2),z,{x:s.c+(R()-.5)*s.w*.3,y:-.46-R()*.22,z,sx:en,sy:.35+R()*.6*(1-q),sz:.72+R()*.4,rx:(R()-.5)*.2,ry:R()*.5,rz:(R()-.5)*.2,c:.5+R()*.22});
    }
  }
  const geolar=[...taslar,...alt],parcalar=[];
  for(const [k,l] of kova){
    const geo=+k.split('|')[1],im=new t.InstancedMesh(geolar[geo],kopMat,l.length);
    l.forEach((o,i)=>{
      D.position.set(o.x,o.y,-o.z);D.rotation.set(o.rx,o.ry,o.rz);D.scale.set(o.sx,o.sy,o.sz);D.updateMatrix();
      im.setMatrixAt(i,D.matrix);im.setColorAt(i,C.setScalar(o.c));
      if(o.uc)kenar.push({im,i,o,durum:0,t:0,vy:0,d:0});
    });
    im.receiveShadow=true;im.castShadow=geo<4;im.computeBoundingSphere();im.boundingSphere.radius+=1;
    im.userData.z=+k.split('|')[0]*PARCA;sahne.add(im);parcalar.push(im);
  }
  kenar.sort((a,b)=>a.o.z-b.o.z);

  const asili=[0,1,2].map(i=>kaya(4,2.2,.5,1.35,i*13+90,q=>[q[0]*(q[1]<0?1+q[1]*.42:1.08),q[1]>0?q[1]*.42:q[1]*1.35,q[2]*(q[1]<0?1+q[1]*.42:1.08)]));
  const yuzen=[];
  asili.forEach(g0=>{
    const n=az?16:26,im=new t.InstancedMesh(g0,dagMat,n);
    for(let i=0;i<n;i++){
      const yan=R()<.5?-1:1,b=.5+Math.pow(R(),2.4)*5.2,o={x:yan*(4.6+b*1.5+R()*24),y:-13+R()*25,z:-4+R()*(L+50),b,f:R()*6.28,ry:R()*6.28};
      if(R()<.22){o.b=.16+R()*.3;o.x=yan*(3+R()*3.5);o.y=-3+R()*5.5}
      yuzen.push({im,i,o});im.setColorAt(i,C.setScalar(.75+R()*.5));
    }
    im.frustumCulled=false;sahne.add(im);
  });

  for(let i=0;i<(az?16:30);i++){
    const yan=i%2?1:-1,uz=9+Math.pow(R(),1.3)*44,ust=-16+R()*34+uz*.12,h=ust+80,r=2+R()*4.6+uz*.05;
    const g0=new t.CylinderGeometry(1,1.7,1,az?18:30,az?24:44),p=g0.attributes.position,tk=i*7.7;
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j),a=Math.atan2(z,x),yy=y*h,ca=Math.cos(a),sa=Math.sin(a);
      let k=1+(gurultu(ca*1.6+tk,yy*.085,sa*1.6)-.5)*.95+(gurultu(ca*4+tk,yy*.3,sa*4)-.5)*.32;
      k*=1-.75*Math.pow(unit((y-.36)/.14),2);
      p.setXYZ(j,x*r*k,yy+(y>.49?(gurultu(x*2+tk,1,z*2)-.5)*3:0),z*r*k);
    }
    g0.computeVertexNormals();
    const m=new t.Mesh(g0,dagMat);m.position.set(yan*(uz+r),ust-h/2,-(i/(az?16:30))*(L+60)-R()*8+6);m.rotation.y=R()*6;sahne.add(m);
  }

  const N=128,nd=new Uint8Array(N*N*4);
  const per=(x,y,f,s)=>{const X=Math.floor(x*f),Y=Math.floor(y*f),q=v=>v*v*(3-2*v),a=q(x*f-X),b=q(y*f-Y),h=(i,j)=>h3(((i%f)+f)%f+s,((j%f)+f)%f,s*3);return ara(ara(h(X,Y),h(X+1,Y),a),ara(h(X,Y+1),h(X+1,Y+1),a),b)};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0,a=.5;for(let k=0,f=4;k<5;k++,f*=2,a*=.5)v+=per(x/N,y/N,f,k*19+5)*a;const i=(y*N+x)*4;nd[i]=nd[i+1]=nd[i+2]=v*262;nd[i+3]=255}
  const nt=new t.DataTexture(nd,N,N);nt.wrapS=nt.wrapT=t.RepeatWrapping;nt.magFilter=t.LinearFilter;nt.minFilter=t.LinearMipmapLinearFilter;nt.generateMipmaps=true;nt.needsUpdate=true;

  const UQ={value:0},duzV=`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const gok=new t.Mesh(new t.SphereGeometry(480,32,24),new t.ShaderMaterial({side:t.BackSide,depthWrite:false,uniforms:{...U,uQ:UQ,tN:{value:nt}},
    vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`varying vec3 vD;uniform float uQ;uniform sampler2D tN;${ORTAK}
    void main(){vec3 d=normalize(vD);float y=d.y;
    vec3 c=mix(uUst,vec3(.012,.014,.04)+uQ*vec3(.05,.025,.03),pow(clamp(y*1.7,0.,1.),.55));
    vec2 s=vec2(atan(d.x,-d.z)*.32,y*.9);
    float b=texture2D(tN,s*1.1+uT*.0012).r*texture2D(tN,s*2.7-uT*.0008).r;
    c+=mix(vec3(.10,.09,.22),vec3(.42,.2,.09),uQ)*smoothstep(.2,.48,b)*smoothstep(-.02,.2,y)*.7;
    vec3 k=d*190.,h=floor(k);float r=h31(h);
    float yl=step(.9962,r)*smoothstep(.45,.0,length(fract(k)-.5))*(.55+.45*sin(uT*(1.+r*40.)+r*900.));
    c+=vec3(.85,.9,1.)*yl*smoothstep(.02,.25,y)*(1.-uQ*.85)*1.3;
    float g=max(0.,dot(d,normalize(vec3(0.,.035,-1.))));
    c+=vec3(1.,.66,.3)*(pow(g,mix(420.,26.,uQ))*.75+pow(g,mix(26.,5.,uQ))*(.16+.34*uQ));
    c=mix(c,uAlt,smoothstep(.015,-.1,y));
    gl_FragColor=vec4(c,1.);}`}));
  gok.frustumCulled=false;gok.renderOrder=-10;sahne.add(gok);

  const duz=new t.CircleGeometry(700,64);duz.rotateX(-Math.PI/2);
  const kor=new t.Mesh(duz,new t.ShaderMaterial({uniforms:{...U,uQ:UQ,tN:{value:nt}},vertexShader:duzV,
    fragmentShader:`varying vec3 vW;uniform float uQ;uniform sampler2D tN;${ORTAK}
    void main(){vec2 p=vW.xz*.011;float w=texture2D(tN,p*.6+uT*.002).r;
    float a=abs(texture2D(tN,p+w*.22+uT*.0016).r-.5),b=abs(texture2D(tN,p*2.7-w*.2).r-.5);
    float d=smoothstep(.085,.0,a)+smoothstep(.05,.0,b)*.45;
    float n=.7+.3*sin(uT*.6+w*18.);
    vec3 c=vec3(.05,.018,.02)+vec3(1.,.3,.05)*d*n*1.15+vec3(1.,.75,.3)*pow(min(d,1.),5.)*.6;
    float m=distance(vW.xz,cameraPosition.xz);
    gl_FragColor=vec4(mix(c,uAlt,smoothstep(20.,230.,m)),1.);}`}));
  kor.position.y=-64;sahne.add(kor);

  const bulutlar=(az?[[-13,.5],[-34,.62]]:[[-8,.34],[-19,.5],[-38,.62]]).map(([y,op],i)=>{
    const m=new t.Mesh(duz,new t.ShaderMaterial({transparent:true,depthWrite:false,side:t.DoubleSide,uniforms:{...U,uQ:UQ,tN:{value:nt},uO:{value:op},uI:{value:i}},vertexShader:duzV,
      fragmentShader:`varying vec3 vW;uniform float uQ,uO,uI;uniform sampler2D tN;${ORTAK}
      void main(){vec2 p=vW.xz*(.0085+.002*uI);vec2 r=vec2(uT*.0035,uT*.0021)*(1.+uI*.4);
      float n=texture2D(tN,p+r+uI*.37).r*.62+texture2D(tN,p*2.9-r*1.6).r*.38;
      float m=distance(vW.xz,cameraPosition.xz);
      float a=smoothstep(.43,.72,n)*uO*smoothstep(190.,70.,m)*smoothstep(1.5,9.,m+abs(vW.y)*.6);
      vec3 c=mix(mix(vec3(.2,.19,.3),vec3(.62,.36,.2),uQ*.85),uAlt*1.35,clamp(uI*.36,0.,1.));
      c+=vec3(.16,.14,.17)*smoothstep(.55,.85,n);
      gl_FragColor=vec4(c,a);}`}));
    m.position.y=y;m.renderOrder=2+(3-i);sahne.add(m);return m});

  const yumak=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new t.CanvasTexture(c)})();
  function noktalar(n,yer,boy,renk,op){
    const a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(yer(),i*3);
    const g0=new t.BufferGeometry();g0.setAttribute('position',new t.BufferAttribute(a,3));
    const m=new t.Points(g0,new t.PointsMaterial({map:yumak,size:boy,color:renk,transparent:true,opacity:op,depthWrite:false,blending:t.AdditiveBlending}));
    m.frustumCulled=false;sahne.add(m);return m;
  }
  noktalar(90,()=>[(R()<.5?-1:1)*(6+R()*46),-52+R()*34,-R()*(L+60)],1.5,0xff9a48,.8);
  const TOZ=az?150:300,toz=noktalar(TOZ,()=>[-9+R()*18,-5+R()*10,-R()*36],.035,0xffdcae,.7);
  const kivilcim=noktalar(az?50:110,()=>[-16+R()*32,-26+R()*28,-R()*44],.085,0xff7a2c,.9);

  const isik=new t.ShaderMaterial({transparent:true,depthWrite:false,blending:t.AdditiveBlending,uniforms:{...U,uQ:UQ},
    vertexShader:`varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec2 vU;varying vec3 vW;${ORTAK}
    void main(){float x=abs(vU.x-.5)*2.,y=clamp(-vW.z/uL,0.,1.);
    float g=smoothstep(.7,.9,y),c=smoothstep(.07,.015,x)*1.2+pow(1.-x,4.)*.34;
    c*=g*(.86+.14*sin(vW.z*3.+uT*3.));gl_FragColor=vec4(vec3(1.,.82,.5)*c,c);}`});
  const ip=new t.Mesh(new t.PlaneGeometry(.62,L*.36,1,40),isik);ip.rotation.x=-Math.PI/2;ip.position.set(0,.012,-L*.88);ip.renderOrder=7;sahne.add(ip);

  const kapi=new t.Mesh(new t.PlaneGeometry(26,30),new t.ShaderMaterial({transparent:true,depthWrite:false,blending:t.AdditiveBlending,uniforms:{...U,uQ:UQ},
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vU;uniform float uQ,uT;
    void main(){vec2 p=(vU-vec2(.5,.24))*vec2(26.,30.);float w=2.1,h=5.6;
    vec2 q=vec2(abs(p.x),p.y);float d=q.y>h?length(vec2(q.x,q.y-h))-w:max(q.x-w,-q.y-.4);
    float ic=smoothstep(.25,-.5,d),hl=exp(-max(d,0.)*.62)*.6,iz=exp(-abs(p.x)*.9)*exp(-max(0.,p.y-h)*.16)*.35;
    float a=(ic*(.5+.28*smoothstep(0.,h+w,p.y))+hl*.6+iz*.6)*(.92+.08*sin(uT*.9))*smoothstep(-1.6,1.4,p.y);
    a*=smoothstep(13.,7.,abs(p.x))*smoothstep(22.,13.,p.y)*smoothstep(-7.,-1.,p.y);
    gl_FragColor=vec4(mix(vec3(1.,.56,.22),vec3(1.,.86,.6),ic)*a,a);}`}));
  kapi.position.set(0,7.6,-L-16);kapi.renderOrder=6;sahne.add(kapi);

  const hemi=new t.HemisphereLight(0x8d9dd8,0x7a2c14,.75);sahne.add(hemi);
  const ay=new t.DirectionalLight(0xa9bcff,2.6);ay.castShadow=true;ay.shadow.mapSize.set(az?1024:2048,az?1024:2048);
  Object.assign(ay.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:2,far:60});ay.shadow.bias=-.0006;ay.shadow.normalBias=.025;sahne.add(ay,ay.target);
  const fener=new t.PointLight(0xffb066,5,9,1.8);sahne.add(fener);
  const altIsik=new t.DirectionalLight(0xff5a1c,.55);altIsik.position.set(0,-10,3);sahne.add(altIsik,altIsik.target);

  const KIR=44,kirik=new t.InstancedMesh(kaya(1,2.6,.5,1.6,7),kopMat,KIR),kr=[];kirik.frustumCulled=false;
  for(let i=0;i<KIR;i++){kr.push({on:false});D.position.set(0,-900,0);D.scale.setScalar(.001);D.updateMatrix();kirik.setMatrixAt(i,D.matrix)}sahne.add(kirik);
  let krI=0,sonraki=2.5;
  function sac(x,y,z,n){for(let i=0;i<n;i++){const p=kr[krI++%KIR];Object.assign(p,{on:true,x:x+(Math.random()-.5)*.3,y:y-.05,z:z+(Math.random()-.5)*.3,vx:(Math.random()-.5)*.5+Math.sign(x)*.35,vy:.3+Math.random()*.4,vz:(Math.random()-.5)*.4,s:.014+Math.random()*.05,r:Math.random()*6,w:(Math.random()-.5)*9})}}

  const YU=new t.Vector3(0,1,0),V3=(x,y,z)=>new t.Vector3(x,y,z);
  const bez=(renk)=>{const m=new t.MeshStandardMaterial({color:renk,roughness:1,side:t.DoubleSide});
    m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;\n'+ORTAK.replace(/uniform[^;]*;/g,'').replace(/vec3 sisle[\s\S]*$/,'')).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.5+.75*fbm(vO*9.)+.06*sin(vO.y*520.)*sin(vO.x*470.+vO.z*430.)+.22*(gur(vO*vec3(60.,9.,60.))-.5);')};
    m.customProgramCacheKey=()=>'bez';return m};
  const kumas=bez(0x544c4a),deri=new t.MeshStandardMaterial({color:0xa9744f,roughness:.75});
  function elYap(){
    const e=new t.Group(),av=new t.Mesh(kaya(3,3,.07,1.4,3),deri);av.scale.set(.041,.052,.017);av.position.y=.05;e.add(av);
    [[-.029,.093,.062,.12],[-.0095,.1,.07,.03],[.0105,.098,.066,-.04],[.029,.09,.053,-.14]].forEach(p=>{
      const b=new t.Group();b.position.set(p[0],p[1]-.006,0);b.rotation.z=p[3];
      const a1=new t.Mesh(new t.CapsuleGeometry(.0095,p[2]*.5,6,12),deri);a1.position.y=p[2]*.28;b.add(a1);
      const u=new t.Group();u.position.y=p[2]*.6;u.rotation.x=.38;const a2=new t.Mesh(new t.CapsuleGeometry(.0084,p[2]*.45,6,12),deri);a2.position.y=p[2]*.24;u.add(a2);b.add(u);b.rotation.x=.16;e.add(b)});
    const bp=new t.Mesh(new t.CapsuleGeometry(.0115,.042,6,12),deri);bp.position.set(.05,.052,.008);bp.rotation.z=-.75;e.add(bp);
    const bl=new t.Mesh(new t.CylinderGeometry(.0235,.028,.09,16),deri);bl.position.y=-.03;bl.scale.z=.78;e.add(bl);
    e.traverse(m=>{if(m.isMesh)m.castShadow=true});return e;
  }
  function kolYap(mat,boy,r1,r2){
    const g=new t.Group(),k=new t.CylinderGeometry(r1,r2,boy,26,14,true),v=k.attributes.position;
    for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i),a=Math.atan2(z,x),s=1+(Math.sin(a*3+y*31)*.07+Math.sin(y*47+a)*.05+(gurultu(x*30,y*18,z*30)-.5)*.22);v.setXYZ(i,x*s,y,z*s)}
    k.computeVertexNormals();const m=new t.Mesh(k,mat);m.position.y=boy/2;m.castShadow=m.receiveShadow=true;g.add(m);
    const e=elYap();e.position.y=boy+.045;g.add(e);g.userData.el=e;return g;
  }
  const yon=(g,x,y,z,don)=>{g.quaternion.setFromUnitVectors(YU,V3(x,y,z).normalize());if(don)g.rotateY(don)};
  const yoksul=new t.Group(),govde=new t.Group(),yIsik=new t.PointLight(0xffc488,0,6,1.6);let uzatan;
  {
    const ort=(pr,tohum,kv)=>{const g0=new t.LatheGeometry(pr.map(a=>new t.Vector2(a[0],a[1])),84),v=g0.attributes.position;
      for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i),a=Math.atan2(z,x),e=unit(1.05-y*1.05),k=1+(Math.sin(a*11+y*7+tohum)*.055+Math.sin(a*5+1.3+tohum)*.07+(gurultu(x*8+tohum,y*6,z*8)-.5)*.26)*e*kv;v.setXYZ(i,x*k,y,z*k)}
      g0.computeVertexNormals();const c=new t.Mesh(g0,kumas);c.castShadow=c.receiveShadow=true;return c};
    govde.add(ort([[.11,.84],[.19,.79],[.235,.7],[.23,.56],[.215,.44],[.25,.3],[.33,.14],[.4,.04],[.42,0]],1,1));
    const bas=new t.Group();bas.position.set(0,.82,.02);
    const kuk=new t.SphereGeometry(.15,40,30,0,6.2832,0,2.5),v=kuk.attributes.position;
    for(let i=0;i<v.count;i++){let x=v.getX(i),y=v.getY(i),z=v.getZ(i);if(z>.07&&y<.1&&Math.abs(x)<.1){z=.07-(z-.07)*1.2}if(z<0)z*=1.22;y*=1.12;const n=1+(gurultu(x*18,y*18,z*18)-.5)*.14;v.setXYZ(i,x*n,y+.06,z*n)}
    kuk.computeVertexNormals();const km=new t.Mesh(kuk,kumas);km.castShadow=true;bas.add(km);
    const yz=new t.Mesh(new t.SphereGeometry(.118,24,18),new t.MeshBasicMaterial({color:0x040305}));yz.scale.set(.95,1.12,.8);yz.position.set(0,.05,.012);bas.add(yz);
    const pl=ort([[.09,.9],[.17,.85],[.255,.77],[.31,.66],[.335,.54],[.35,.45]],4,.8);pl.scale.x=1.14;govde.add(pl);
    govde.add(bas);govde.userData.bas=bas;
    uzatan=kolYap(kumas,.4,.048,.085);uzatan.position.set(-.2,.72,.05);govde.add(uzatan);
    const dayanan=kolYap(kumas,.42,.045,.08);dayanan.position.set(.22,.7,.03);govde.add(dayanan);govde.userData.day=dayanan;
    yoksul.add(govde);sahne.add(yIsik);yoksul.visible=false;sahne.add(yoksul);
  }
  const benim=kolYap(bez(0x39424f),.95,.05,.115),kamG=new t.Group();kamG.add(benim);kamG.visible=false;sahne.add(kamG);
  const deste=new t.Group();
  {
    const c=document.createElement('canvas');c.width=256;c.height=112;const x=c.getContext('2d');
    x.fillStyle='#b9c4a0';x.fillRect(0,0,256,112);x.strokeStyle='#3f5a3c';x.lineWidth=5;x.strokeRect(9,9,238,94);x.lineWidth=1.5;for(let i=0;i<9;i++)x.strokeRect(16+i*2,16+i*2,224-i*4,80-i*4);
    x.fillStyle='#3f5a3c';x.beginPath();x.ellipse(128,56,30,36,0,0,6.3);x.fill();x.fillStyle='#d5dcc0';x.font='bold 52px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillText('$',128,58);
    x.fillStyle='#3f5a3c';x.font='bold 24px Georgia';for(const p of[[34,30],[222,30],[34,84],[222,84]])x.fillText('$',p[0],p[1]);
    const tx=new t.CanvasTexture(c);tx.colorSpace=t.SRGBColorSpace;tx.anisotropy=4;
    const m=new t.MeshStandardMaterial({map:tx,roughness:.9,side:t.DoubleSide});
    for(let i=0;i<4;i++){const g0=new t.PlaneGeometry(.15,.066,10,3),v=g0.attributes.position;for(let j=0;j<v.count;j++)v.setZ(j,Math.sin(v.getX(j)*22+i)*.004);g0.computeVertexNormals();const q=new t.Mesh(g0,m);q.rotation.set(0,0,Math.PI/2+(i-1.5)*.2);q.position.set((1.5-i)*.016,.15,.016+i*.0015);deste.add(q)}
    deste.visible=false;benim.userData.el.add(deste);
  }
  const UA={value:0},UKAP={value:0},UPX={value:1},EB=58;
  const avuc=new t.Group();
  function* avucKur(){
    const top=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
    const iskelet=k=>{
      const s=[],kap=(a,b,r1,r2,ag=1)=>s.push({a,b,r1,r2,ag});
      [[-.0375,.08,.0105,[.033,.021,.019],.0079,.24],[-.0135,.092,.0115,[.044,.028,.022],.0088,.075],[.0125,.091,.0115,[.042,.027,.022],.0088,-.075],[.037,.081,.011,[.036,.023,.02],.0085,-.23]].forEach((p,n)=>{
        const bas=[p[0],p[1],Math.abs(p[0])*.16];
        kap([p[0]*.55,.004,0],bas,.0165,p[2]+.0015,1.5);
        let q=bas,ac=.1+k*(.34+(3-n)*.035);const kat=[0,.1+k*.5,.07+k*.36];
        p[3].forEach((u,m)=>{ac+=kat[m];const y=[-Math.sin(p[5])*Math.cos(ac)*u,Math.cos(p[5])*Math.cos(ac)*u,Math.sin(ac)*u],e=top(q,y);kap(q,e,p[4]*(1.08-m*.1),p[4]*(.98-m*.11));q=e});
      });
      const b0=[.026,.014,.008],b1=top(b0,[.028-.004*k,.026,.012+.006*k]),b2=top(b1,[.017-.01*k,.027,.004+.012*k]),b3=top(b2,[.006-.012*k,.024,.002+.011*k]);
      kap(b0,b1,.019,.0135,1.4);kap(b1,b2,.0125,.0112);kap(b2,b3,.0112,.0088);
      kap([-.027,.008,.005],[-.033,.052,.005],.0165,.013,1.2);kap([0,.004,0],[0,-.02,-.001],.027,.0235,1.2);kap([0,-.02,-.001],[0,-.17,-.004],.0235,.033,1.6);
      return s;
    };
    const uz=(p,c)=>{const x=p[0]-c.a[0],y=p[1]-c.a[1],z=p[2]-c.a[2],u=c.b[0]-c.a[0],v=c.b[1]-c.a[1],w=c.b[2]-c.a[2],h=unit((x*u+y*v+z*w)/(u*u+v*v+w*w));return Math.hypot(x-u*h,y-v*h,z-w*h)-(c.r1+(c.r2-c.r1)*h)};
    const alan=(p,s)=>{let d=1;for(const c of s){const e=uz(p,c),h=Math.max(.006-Math.abs(d-e),0)/.006;d=Math.min(d,e)-h*h*.006*.25}return d};
    const oturt=(p,s)=>{let n=[0,1,0];for(let m=0;m<4;m++){const d=alan(p,s),e=.0012;n=[alan([p[0]+e,p[1],p[2]],s)-d,alan([p[0],p[1]+e,p[2]],s)-d,alan([p[0],p[1],p[2]+e],s)-d];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);p=[p[0]-n[0]*d*.95,p[1]-n[1]*d*.95,p[2]-n[2]*d*.95]}return[p,n]};
    const A=iskelet(.8),B=A,say=az?5000:11000,pa=[],pb=[],na=[],nb=[],ra=[],agr=A.map(c=>(Math.hypot(c.b[0]-c.a[0],c.b[1]-c.a[1],c.b[2]-c.a[2])+c.r1)*(c.r1+c.r2)*c.ag),tp=agr.reduce((x,y)=>x+y,0);
    const nokta=(c,h,th,uc)=>{const u=[c.b[0]-c.a[0],c.b[1]-c.a[1],c.b[2]-c.a[2]],l=Math.hypot(...u),y=u.map(v=>v/l),e1=Math.abs(y[0])<.9?[1,0,0]:[0,0,1],d=e1[0]*y[0]+e1[1]*y[1]+e1[2]*y[2];let m=e1.map((v,i)=>v-y[i]*d);const ml=Math.hypot(...m);m=m.map(v=>v/ml);
      const n=[y[1]*m[2]-y[2]*m[1],y[2]*m[0]-y[0]*m[2],y[0]*m[1]-y[1]*m[0]],r=c.r1+(c.r2-c.r1)*h,rr=r*Math.sqrt(1-uc*uc);return[0,1,2].map(i=>c.a[i]+u[i]*h+y[i]*uc*r+(m[i]*Math.cos(th)+n[i]*Math.sin(th))*rr)};
    while(pa.length<say*3){if(pa.length%60===0)yield;
      let w=R()*tp,q=0;while(q<A.length-1&&(w-=agr[q])>0)q++;
      let h=R()*1.25,uc=0;if(h>1){uc=R();h=1}const th=R()*6.2832,p0=nokta(A[q],h,th,uc);
      if(alan(p0,A)<-.0045)continue;
      const[a,n1]=oturt(p0,A);pa.push(...a);pb.push(...a);na.push(...n1);nb.push(...n1);ra.push(R());
    }
    const g0=new t.BufferGeometry(),f=(x,n)=>new t.Float32BufferAttribute(x,n);
    g0.setAttribute('position',f(pa,3));g0.setAttribute('pb',f(pb,3));g0.setAttribute('na',f(na,3));g0.setAttribute('nb',f(nb,3));g0.setAttribute('ra',f(ra,1));
    const m=new t.Points(g0,new t.ShaderMaterial({transparent:true,depthWrite:false,blending:t.AdditiveBlending,uniforms:{...U,uA:UA,uK:UKAP,uP:UPX},
      vertexShader:`attribute vec3 pb,na,nb;attribute float ra;uniform float uA,uK,uP,uT;varying float vA,vF;
      void main(){vec3 p=mix(position,pb,uK),n=normalize(mix(na,nb,uK));
      float h=fract(ra*7.31+uT*(.05+ra*.09)),kop=step(.86,ra);
      p+=n*(kop*h*h*.02+sin(uT*1.3+ra*40.)*.0004);p+=n*(1.-uA)*(.02+ra*.09);
      vec4 w=modelMatrix*vec4(p,1.);vec3 N=normalize(mat3(modelMatrix)*n),V=normalize(cameraPosition-w.xyz);
      float f=1.-abs(dot(N,V)),on=smoothstep(-.35,.5,dot(N,V));vF=f;
      vA=uA*(.16+.62*f*f+.22*step(.93,fract(ra*91.7)))*mix(.22,1.,on)*(1.-kop*h)*smoothstep(-.15,-.03,position.y)*(.75+.25*sin(uT*(1.+ra*3.)+ra*60.));
      vec4 v=viewMatrix*w;gl_Position=projectionMatrix*v;gl_PointSize=clamp(uP*(.05+.06*ra*ra)/max(.3,-v.z),1.2,uP*.018);}`,
      fragmentShader:`varying float vA,vF;void main(){vec2 c=gl_PointCoord-.5;float d=smoothstep(.5,.0,length(c));vec3 k=mix(vec3(1.,.62,.26),vec3(1.,.93,.76),vF);gl_FragColor=vec4(k*d*d*vA*1.5,1.);}`}));
    m.frustumCulled=false;
    const h=az?.0036:.0027,o=[-.072,-.125,-.032],nx=Math.ceil(.16/h),ny=Math.ceil(.325/h),nz=Math.ceil(.135/h),gr=new Float32Array((nx+1)*(ny+1)*(nz+1)),ix=(x,y,z)=>x+(nx+1)*(y+(ny+1)*z);
    for(let z=0;z<=nz;z++)for(let y=0;y<=ny;y++){yield;for(let x=0;x<=nx;x++)gr[ix(x,y,z)]=alan([o[0]+x*h,o[1]+y*h,o[2]+z*h],A);}
    const kn=new Int32Array(nx*ny*nz).fill(-1),kx=(x,y,z)=>x+nx*(y+ny*z),vs=[],ns=[],fs=[];
    for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){if(x===0)yield;
      let n=0,sx=0,sy=0,sz=0;const c=[];for(let i=0;i<8;i++)c.push(gr[ix(x+(i&1),y+(i>>1&1),z+(i>>2&1))]);
      for(const[i,j]of[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]){if(c[i]<0===c[j]<0)continue;const u=c[i]/(c[i]-c[j]);sx+=ara(i&1,j&1,u);sy+=ara(i>>1&1,j>>1&1,u);sz+=ara(i>>2&1,j>>2&1,u);n++}
      if(!n)continue;kn[kx(x,y,z)]=vs.length/3;const[q,nn]=oturt([o[0]+(x+sx/n)*h,o[1]+(y+sy/n)*h,o[2]+(z+sz/n)*h],A);vs.push(...q);ns.push(...nn);
    }
    const dort=(a,b,c,d,ters)=>{if(a<0||b<0||c<0||d<0)return;ters?fs.push(a,c,b,b,c,d):fs.push(a,b,c,b,d,c)};
    for(let z=1;z<nz;z++)for(let y=1;y<ny;y++)for(let x=1;x<nx;x++){const a=gr[ix(x,y,z)]<0;
      if(a!==gr[ix(x+1,y,z)]<0)dort(kn[kx(x,y-1,z-1)],kn[kx(x,y,z-1)],kn[kx(x,y-1,z)],kn[kx(x,y,z)],!a);
      if(a!==gr[ix(x,y+1,z)]<0)dort(kn[kx(x-1,y,z-1)],kn[kx(x,y,z-1)],kn[kx(x-1,y,z)],kn[kx(x,y,z)],a);
      if(a!==gr[ix(x,y,z+1)]<0)dort(kn[kx(x-1,y-1,z)],kn[kx(x,y-1,z)],kn[kx(x-1,y,z)],kn[kx(x,y,z)],!a)}
    const g1=new t.BufferGeometry();g1.setAttribute('position',f(vs,3));g1.setAttribute('normal',f(ns,3));g1.setIndex(fs);
    const govdeEl=new t.Mesh(g1,new t.ShaderMaterial({transparent:true,side:t.DoubleSide,uniforms:{...U,uA:UA},
      vertexShader:`varying vec3 vN,vW,vO;void main(){vO=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`varying vec3 vN,vW,vO;uniform float uA;${ORTAK}
      void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float f=1.-clamp(abs(dot(N,V)),0.,1.);
      float n=fbm(vO*34.+vec3(0.,-uT*.06,0.)),d=abs(fbm(vO*vec3(52.,17.,52.)+vec3(n*1.6,-uT*.05,0.))-.5);
      float damar=smoothstep(.05,.0,d);
      float on=clamp(dot(N,normalize(vec3(0.,.35,-1.)))*.5+.5,0.,1.),ust=clamp(N.y*.5+.5,0.,1.);
      vec3 c=mix(vec3(.22,.07,.035),vec3(.93,.58,.29),pow(clamp(on*.5+ust*.55,0.,1.),1.9));
      c*=.82+.36*n;c+=vec3(1.,.74,.42)*damar*.22;c+=vec3(1.,.80,.5)*pow(f,3.2)*.8;
      float ac=smoothstep(-.1,-.02,vO.y),es=uA*1.25-n*.6;
      float a=smoothstep(0.,.28,es)*ac;c+=vec3(1.,.7,.3)*(1.-smoothstep(0.,.45,es))*.6;
      gl_FragColor=vec4(c,a*.97);}`}));
    govdeEl.frustumCulled=false;govdeEl.renderOrder=8;m.add(govdeEl);
    return m;
  }
  const avKur=avucKur();let avBitti=false,avHazir=false;
  function avucIlerle(ms){if(avBitti)return;const b=performance.now();do{const n=avKur.next();if(n.done){avBitti=true;n.value.renderOrder=9;avuc.add(n.value);avuc.visible=true;const son=()=>{avHazir=true};avuc.visible=false;ren.compileAsync(n.value,kam,sahne).then(son,son);return}}while(performance.now()-b<ms)}
  avuc.scale.setScalar(EB);avuc.rotation.x=-Math.PI/2;avuc.visible=false;avuc.renderOrder=9;sahne.add(avuc);
  const avIsik=new t.PointLight(0xffc27a,0,40,1.4);sahne.add(avIsik);
  const ustA=new t.Color(.085,.08,.15),ustB=new t.Color(.5,.3,.17),altA=new t.Color(.15,.055,.05),altB=new t.Color(.36,.15,.07);
  let eskiEl=null,en=0,boyut='',ort=16,kalite=1,kare=0,eski=0,golge=true;
  let hazir=false;{const son=()=>{hazir=true};ren.compileAsync(sahne,kam).then(son,son)}
  canvas.style.opacity='0';canvas.style.transition='opacity .9s';let acildi=false;
  return s=>{
    if(!hazir)return;
    if(!acildi){acildi=true;requestAnimationFrame(()=>{canvas.style.opacity='1'})}
    avucIlerle(s.el?1e4:s.yuru?2.5:1.2);
    const {W,H,DPR,F,HY,camX,camY,camZ,roll,time,motion,yuru,d}=s,q=unit(camZ/L),simdi=performance.now();
    if(eski&&!document.hidden)ort=ort*.95+.05*Math.min(90,simdi-eski);eski=simdi;
    if(++kare%100===0){
      if(ort>24&&kalite>.5)kalite=Math.max(.5,kalite-.15);else if(ort<17.5&&kalite<1)kalite=Math.min(1,kalite+.05);
      if(ort>30&&kalite<=.55&&golge){golge=false;ay.castShadow=false}
    }
    const id=[W,H,DPR,kalite].join();
    if(id!==boyut){boyut=id;ren.setPixelRatio(Math.min(DPR,az?1.6:1.5)*kalite);ren.setSize(W,H,false)}
    U.uT.value=time%3600;UQ.value=Math.pow(q,1.35);
    U.uUst.value.copy(ustA).lerp(ustB,Math.pow(q,1.5));U.uAlt.value.copy(altA).lerp(altB,Math.pow(q,1.7));
    const n0=.04,k=n0/F;kam.projectionMatrix.makePerspective(-W/2*k,W/2*k,HY*k,-(H-HY)*k,n0,900);kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert();
    kam.position.set(camX,camY,-camZ);kam.rotation.order='YXZ';kam.rotation.set(s.egim||0,0,roll*Math.PI/180);
    kor.position.x=0;kor.position.z=-camZ-60;for(const b of bulutlar)b.position.z=-camZ-70;

    const zz=-Math.round(camZ*2)/2;
    ay.position.set(-11,ara(17,9,q),zz-17);ay.target.position.set(0,0,zz-6);
    ay.color.setRGB(ara(.62,1,q),ara(.72,.72,q),ara(1,.4,q));ay.intensity=ara(2.9,3.6,q);
    hemi.intensity=ara(.7,1.15,q);
    fener.position.set(camX+.35,1.25,-camZ-.9);fener.intensity=(4.2+Math.sin(time*7)*.25+Math.sin(time*11.3)*.2)*(1-q*.5);

    for(const p of parcalar)p.visible=p.userData.z>camZ-24&&p.userData.z<camZ+110;
    if(kare%2===0||d>.2){
      const im=new Set();
      for(const y of yuzen){
        const o=y.o;if(o.z<camZ-12||o.z>camZ+170)continue;
        D.position.set(o.x,o.y+Math.sin(time*.28+o.f)*.3*Math.min(1,o.b),-o.z);D.rotation.set(Math.sin(time*.1+o.f)*.08,o.ry+time*.012,Math.cos(time*.13+o.f)*.08);D.scale.setScalar(o.b);D.updateMatrix();y.im.setMatrixAt(y.i,D.matrix);im.add(y.im);
      }
      im.forEach(m=>{m.instanceMatrix.needsUpdate=true});
    }

    const yo=s.yoksul;yoksul.visible=!!yo&&yo.z+yo.yol-camZ>.15&&yo.yol<46;
    kapi.visible=!s.kapali;ip.visible=!s.kapali&&!(s.el&&s.el.sondu);
    const e0=s.el;avuc.visible=!!e0&&e0.a>.003;avIsik.intensity=0;
    if(avuc.visible){
      UA.value=e0.a;UKAP.value=e0.kapan;UPX.value=F*ren.getPixelRatio();
      avuc.position.set(e0.x,e0.y-1.75,-e0.z+EB*.004);
      avIsik.position.set(e0.x,e0.y+3,-e0.z-3);avIsik.intensity=e0.a*60;
    }
kamG.visible=false;yIsik.intensity=0;
    if(yoksul.visible){
      const k=yo.k,u=yo.uz,ks=yo.kus||0,uzk=yo.z-camZ,tt=Math.sin(time*2.1)*.03*(1-k);
      const ad=yo.yol*4.2,gt=Math.min(1,yo.yol);yoksul.position.set(yo.x*(1-yumusak(0,5,yo.yol)),Math.abs(Math.sin(ad*.5))*.03*gt,-yo.z-yo.yol);yoksul.rotation.y=-.3*(1-k)-k*.12+yo.don*3.26;yoksul.rotation.z=Math.sin(ad*.5)*.03*gt;
      govde.rotation.set(.3*(1-k),0,.2*(1-k));govde.scale.set(1.02+k*.14,.8+k*.66,1.02+k*.1);govde.position.y=-.02;
      yoksul.updateMatrixWorld(true);yoksul.localToWorld(yIsik.position.set(-.5,1.15,.9));
      const bas=govde.userData.bas;bas.scale.set(1,1.1/(.8+k*.66),1);bas.rotation.set(ara(.28,.05,k)-(1-k)*.45*yumusak(11,5,uzk)*(1-ks)+.42*ks,.1*(1-k)+.5*ks,-.16*(1-k));
      {const a=Math.max(yumusak(.55,1,k),ks);yon(uzatan,ara(ara(-.32,-.22,k),-.05,ks),ara(.16+tt*(1-ks),-.95,a),ara(1,ara(.12,.5,ks),a),Math.PI*.9)}uzatan.scale.set(1,1,1);
      yon(govde.userData.day,ara(.55,.2,k),-1,ara(.22,.06,k),0);
      yIsik.intensity=ara(2.6,.7,k)*yumusak(22,7,uzk)*ara(.3,1,yumusak(1.2,3.4,uzk))*(1-yo.don*.5);fener.intensity*=1-.8*k*(1-yumusak(3,7,uzk+yo.yol));
      if(u>.001){
        kamG.visible=true;deste.visible=!!yo.para;yoksul.updateMatrixWorld(true);
        if(ks<.02||!eskiEl)eskiEl=uzatan.userData.el.getWorldPosition(V3(0,0,0));const h=eskiEl,om=V3(camX+.27,camY-.46,-camZ+.12),yd=h.clone().sub(om),uzun=yd.length();
        yd.normalize();
        kamG.position.copy(om).addScaledVector(yd,ara(-1.2,Math.min(.1,uzun-1.06-(yo.para?.13:0)),u));kamG.position.y-=(1-u)*.45;
        benim.quaternion.setFromUnitVectors(YU,yd);benim.rotateY(Math.PI+.5);
      }
    }
    if(yuru){
      sonraki-=d;
      if(sonraki<=0){
        sonraki=1.6+Math.random()*3.2;
        const aday=kenar.filter(e=>!e.durum&&e.o.z>camZ+2.1&&e.o.z<camZ+6.5);
        if(aday.length){const e=aday[Math.floor(Math.random()*aday.length)];e.durum=1;e.t=0;sac(e.o.x,0,-e.o.z,5);if(s.catirti)s.catirti()}
      }
    }
    for(const e of kenar){
      if(e.durum!==1&&e.durum!==2)continue;
      e.t+=d;const o=e.o;let tit=0;
      if(e.durum===1){tit=.012;if(e.t>.75){e.durum=2;sac(o.x,-.05,-o.z,7)}}
      else{e.vy-=9.2*d;e.d+=e.vy*d;if(e.d<-70)e.durum=3}
      const dus=e.durum>=2?e.t-.75:0,y=Math.sign(o.x)||1;
      D.position.set(o.x+(Math.random()-.5)*tit+y*dus*.28,o.y+e.d+(Math.random()-.5)*tit-(e.durum===1?e.t*.03:0),-o.z);
      D.rotation.set(o.rx+dus*.9,o.ry,o.rz-y*(dus*1.7+(e.durum===1?e.t*.06:0)));
      if(e.durum===3)D.scale.setScalar(.0001);else D.scale.set(o.sx,o.sy,o.sz);
      D.updateMatrix();e.im.setMatrixAt(e.i,D.matrix);e.im.instanceMatrix.needsUpdate=true;
    }
    for(let i=0;i<KIR;i++){const p=kr[i];if(!p.on)continue;
      p.vy-=9.2*d;p.x+=p.vx*d;p.y+=p.vy*d;p.z+=p.vz*d;p.r+=p.w*d;if(p.y<-60)p.on=false;
      D.position.set(p.x,p.y,p.z);D.rotation.set(p.r,p.r*.7,0);D.scale.setScalar(p.on?p.s:.0001);D.updateMatrix();kirik.setMatrixAt(i,D.matrix)}
    kirik.instanceMatrix.needsUpdate=true;

    const a=toz.geometry.attributes.position,b=kivilcim.geometry.attributes.position,r=(s.ruzgar||0);
    for(let i=0;i<a.count;i++){let x=a.getX(i)+(.12+r*3.2)*d*(1+i%3*.3),y=a.getY(i)+Math.sin(time*.5+i)*.05*d,z=a.getZ(i);if(x>9)x-=18;while(z>-camZ+1)z-=36;while(z<-camZ-36)z+=36;a.setXYZ(i,x,y,z)}
    for(let i=0;i<b.count;i++){let x=b.getX(i)+Math.sin(time*.7+i)*.2*d,y=b.getY(i)+(.5+i%5*.22)*d,z=b.getZ(i);if(y>3.5)y-=29;while(z>-camZ+1)z-=44;while(z<-camZ-44)z+=44;b.setXYZ(i,x,y,z)}
    a.needsUpdate=b.needsUpdate=true;
    ren.render(sahne,kam);
  };
}
return{
  ciz(canvas,s){
    if(bozuk||!window.THREE)return false;
    try{if(!K)K=kur(canvas,s);K(s);return true}
    catch(e){console.error('SAHNE 3D',e);bozuk=true;canvas.style.display='none';return false}
  }
};
})();
