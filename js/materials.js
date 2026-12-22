// 材质：木、漆、铜、铁、石、瓦、彩绘、纸。全部为着色器程序纹理，无贴图。
import * as THREE from 'three';

// 全局共享的环境量，由 light.js 按时辰更新
export const ENV = {
  uEnvHi: { value: new THREE.Color(.6, .7, .7) }, uEnvLo: { value: new THREE.Color(.4, .4, .35) },
  uLamp: { value: 0 }, uTime: { value: 0 }, uAOPow: { value: 1.25 }, uAOView: { value: 0 },
};

export const NOISE = /* glsl */`
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.55+vn(p*2.03+7.1)*.28+vn(p*4.1+3.3)*.17; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;

// 软阴影：先估遮挡距离再定半影宽，离物越远影越虚
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /#if defined\( SHADOWMAP_TYPE_PCF \)[\s\S]*?\( 1\.0 \/ 17\.0 \);/, /* glsl */`#if defined( SHADOWMAP_TYPE_PCF )
    float ang = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;
    float avg=0.,cnt=0.,px=1./shadowMapSize.x;
    for(int i=0;i<8;i++){ float r=sqrt((float(i)+.5)/8.),a=float(i)*2.39996+ang; float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*r*shadowRadius*px*4.)); if(d<shadowCoord.z-.0006){avg+=d;cnt+=1.;} }
    if(cnt>.5){ avg/=cnt; float pen=clamp((shadowCoord.z-avg)*.085,px*1.3,px*shadowRadius*4.); shadow=0.;
      for(int i=0;i<16;i++){ float r=sqrt((float(i)+.5)/16.),a=float(i)*2.39996+ang; shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*r*pen,shadowCoord.z); }
      shadow/=16.; }`);

const SURF = {
  wood: /* glsl */`
    float wob=vn(vec3(g.x*.2,g.yz*.9)+sd*31.)*1.3, rr=length(g.yz)*8.5+wob*2.6, fw=fwidth(rr);
    float sx=fract(rr), late=smoothstep(.25,.9,sx)*(1.-smoothstep(.92,1.,sx)); late=mix(late,.36,smoothstep(.25,.9,fw));
    float ff=1.-smoothstep(.3,1.2,fwidth(g.y*44.)+fwidth(g.z*44.));
    float fib=mix(.5,vn(vec3(g.x*1.1,g.yz*44.)+sd*17.),ff), big=fbm(vec3(g.x*.13,g.yz*.35)+sd*9.);
    col*=mix(1.16,.62,late*.72)*(.8+.4*fib)*(.72+.56*big);
    col=mix(col,col*vec3(1.05,.97,.86),fib*.4);
    col=mix(col,col*1.55+.035,edge*(.35+.65*vn(vec3(g.x*2.2,g.yz*3.)))*.8);
    float dirt=(1.-ao)*(.55+.45*vn(vWP*1.7)); col*=mix(vec3(1.),vec3(.52,.42,.36),dirt*.75);
    rough=mix(.82,.6,late)-.1*edge; hgt=late*.35+fib*.75;`,
  lacq: /* glsl */`
    float big=fbm(vec3(g.x*.35,g.yz*1.2)+sd*9.), fib=vn(vec3(g.x*.9,g.yz*30.)); 
    col*=.78+.4*big; 
    float wear=smoothstep(.52,.86,edge*.55+vn(vec3(g.x*1.9,g.yz*7.)+sd*5.)*.62);
    col=mix(col,vec3(.34,.2,.11)*(.7+.6*fib),wear*.75);
    col*=mix(vec3(1.),vec3(.45,.36,.36),(1.-ao)*.6);
    rough=mix(.36,.72,wear)+.12*big; hgt=fib*.25-wear*.4;`,
  bronze: /* glsl */`
    float n1=fbm(vWP*2.1+sd*7.), n2=vn(vWP*11.);
    float pat=smoothstep(.42,.86,(1.-ao)*1.05+n1*.5+n2*.12-edge*.45);
    vec3 br=col*(.75+.5*n1); br=mix(br,br*1.5+vec3(.06,.045,.02),edge*.55);
    col=mix(br,vec3(.13,.235,.2)*(.65+.7*n2),pat*.82);
    metal=mix(1.,.12,pat); rough=mix(.3+.22*n1-.08*edge,.86,pat); hgt=n2*.3+pat*.5;`,
  azure: /* glsl */`float n1=fbm(vWP*1.4); col*=.82+.36*n1; rough=.2+.12*n1; metal=.0;`,
  gold: /* glsl */`col*=.85+.3*vn(vWP*6.); metal=1.; rough=.26;`,
  iron: /* glsl */`
    float n1=fbm(vWP*3.3+sd*7.), rust=smoothstep(.5,.8,n1+(1.-ao)*.3);
    col=mix(col*(.7+.5*n1),vec3(.16,.075,.04),rust*.6); col=mix(col,col*2.2,edge*.4); metal=mix(.85,.2,rust); rough=mix(.42,.85,rust)+.1*n1; hgt=n1;`,
  stone: /* glsl */`
    float n1=fbm(vWP*1.1+sd*20.), n2=vn(vWP*19.); col*=.78+.34*n1+.14*n2; col=mix(col,col*1.35,edge*.5); col*=mix(1.,.55,(1.-ao)*.8); rough=.86; hgt=n2*.5+n1*1.4;`,
  tile: /* glsl */`
    float n1=fbm(vWP*1.6+sd*30.), n2=vn(vWP*9.+sd*5.); col*=.62+.75*sd*.6+.3*n1; col=mix(col,vec3(.3,.31,.26),smoothstep(.62,.9,n1*.6+n2*.45)*.45); col*=mix(1.,.5,(1.-ao)); rough=.34+.3*n2; hgt=n2*.4;`,
  paint: /* glsl */`
    float n1=fbm(vWP*4.+sd*30.); col*=.8+.36*n1; col=mix(col,col*1.35+.02,edge*.4); col*=mix(1.,.6,1.-ao); rough=.68; hgt=n1*.3;`,
  water: /* glsl */`
    vec2 wq=vWP.xz*2.2; float n1=vn(vec3(wq,uTime*.9)), n2=vn(vec3(wq*2.7,uTime*1.4+9.)); col*=.8+.3*n1; rough=.06; hgt=(n1*.6+n2*.4)*2.2;`,
  paper: /* glsl */`
    float n1=fbm(vec3(g.x*2.,g.yz*14.)); col*=.82+.3*n1; rough=.9; emi=vec3(1.,.55,.2)*uLamp*(.55+.7*n1)*(.35+.65*ao);`,
};

export function makeFactory({ env, quality }) {
  const cache = {};
  const mat = (kind, uni) => {
    const m = new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: 1, roughness: .8, metalness: 0 });
    if (kind === 'paper') m.side = THREE.DoubleSide;
    if (kind === 'water') { m.transparent = true; m.opacity = .78; m.side = THREE.DoubleSide; }
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, ENV, uni);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 aGrain; attribute vec4 aTint; attribute vec4 aAO; uniform float uOpen;
        varying vec3 vG; varying vec4 vTn; varying vec2 vAE; varying vec3 vWP;`)
        .replace('#include <project_vertex>', `#include <project_vertex>
        vG=aGrain; vTn=vec4(aTint.rgb*aTint.rgb,aTint.a); vAE=vec2(mix(aAO.x,aAO.y,uOpen),aAO.z);
        vec4 wp_=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp_=instanceMatrix*wp_;
        #endif
        vWP=(modelMatrix*wp_).xyz;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uFade,uLamp,uTime,uAOPow,uAOView; uniform vec3 uEnvHi,uEnvLo;
        varying vec3 vG; varying vec4 vTn; varying vec2 vAE; varying vec3 vWP; ${NOISE}
        vec3 bumpN(vec3 N,vec3 P,float h,float k){ vec3 sx=dFdx(P),sy=dFdy(P); k*=1.-smoothstep(.02,.09,max(length(sx),length(sy))); if(k<=0.) return N; vec3 r1=cross(sy,N),r2=cross(N,sx); float d=dot(sx,r1); vec3 gr=sign(d)*(dFdx(h)*r1+dFdy(h)*r2),q=abs(d)*N-k*gr; float l=dot(q,q); return l>1e-20&&l<1e20?q/sqrt(l):N; }`)
        .replace('#include <color_fragment>', `
        if(uFade<.999 && ign(gl_FragCoord.xy)>=uFade) discard;
        vec3 g=vG, col=clamp(vTn.rgb,0.,1.), emi=vec3(0.); float sd=clamp(vTn.a,0.,1.), ao=clamp(vAE.x,0.,1.), edge=clamp(vAE.y,0.,1.), rough=.8, metal=0., hgt=0.;
        #ifdef USE_INSTANCING_COLOR
          col*=vColor;
        #endif
        ${SURF[kind]}
        diffuseColor.rgb=col;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rough,.05,1.);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal;')
        .replace('#include <normal_fragment_maps>', 'normal=bumpN(normal,-vViewPosition,hgt,.012); nonPerturbedNormal=normal;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=emi;')
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        iblIrradiance*=0.;
        { vec3 rd=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix); radiance*=mix(uEnvLo,uEnvHi,smoothstep(-.35,.45,rd.y)); }`)
        .replace('#include <aomap_fragment>', `
        { float a=pow(ao,uAOPow); vec3 c=diffuseColor.rgb; vec3 mb=max(vec3(a),((a*(2.0404*c-.3324)+(-4.7951*c+.6417))*a+(2.7552*c+.6903))*a);
          reflectedLight.indirectDiffuse*=mb; float nv=saturate(dot(geometryNormal,geometryViewDir));
          reflectedLight.indirectSpecular*=saturate(pow(nv+a,exp2(-16.*material.roughness-1.))-1.+a)*(.25+.75*a); }`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        { vec3 o=gl_FragColor.rgb; float q=o.r+o.g+o.b; gl_FragColor.rgb=q>=0.?min(o,vec3(9.)):vec3(0.); }
        if(uAOView>.5) gl_FragColor=vec4(vec3(ao),1.);`);
    };
    m.customProgramCacheKey = () => 'sy-' + kind;
    m.userData.uni = uni;
    return m;
  };
  void cache; void quality;
  return mat;
}
