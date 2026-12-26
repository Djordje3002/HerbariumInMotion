'use strict';
const T=THREE, $=s=>document.querySelector(s), tau=2*Math.PI;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const catalogue=[
  {
    name:'Dahlia', latin:'Dahlia pinnata',family:'Asteraceae',number:'I',
    paper:'#f6f3e8',accent:'#a03a49', colors:['#65092e','#e73c60','#ffb1a7','#ffe3bc'],
    caption:'Layer upon layer of curled petals, turning from deep carmine to the blush of a peach.',
    notes:'Start with the outermost row. Each petal rolls up along its edges, cupping a sliver of shadow. The next row turns just enough to put its tips between those below.',
    layers:[20,19,18,17,15,14,12], tilt:[-.44,-.28,.13], core:.22,
    seed:42, petalWidth:.46
  },{
    name:'Poppy',latin:'Papaver rhoeas',family:'Papaveraceae',number:'II',
    paper:'#f3eedc',accent:'#bd4116',colors:['#2d0d27','#e32b0b','#ff6427','#ffc280'],
    caption:'Four folds of vermilion silk surround a dark, ink-stained heart.',
    notes:'Turn the flower sideways to see its rippled rim. The two pairs of broad petals overlap at different heights. A circle of dark anthers surrounds the ribbed seed capsule.',
    layers:[2,2],tilt:[-.51,.35,-.45],core:.45,seed:52,petalWidth:2.34
  },{
    name:'Cosmos',latin:'Cosmos bipinnatus',family:'Asteraceae',number:'III',
    paper:'#f0eef6',accent:'#814a89',colors:['#76134b','#b73c8f','#ed9ed6','#fff1fc'],
    caption:'Eight violet rays, feathered at the tips, open around a sunlit centre.',
    notes:'The outer rays have tiny notches, like the teeth of a comb. Look closer at the golden disc. Its florets form a spiral that leads the eye back towards the centre.',
    layers:[8],tilt:[-.38,-.54,.2],core:.46,seed:71,petalWidth:1.21
  }
];
const garden=$('#garden'),dialog=$('dialog');
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
garden.append(renderer.domElement);
const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.1,9000);
eye.position.z=4200;
const plant=new T.Group();scene.add(plant);
const sun=new T.DirectionalLight(0xfff4d7,2.2);sun.position.set(-4,7,5);scene.add(sun);
scene.add(new T.HemisphereLight(0xfffaef,0x878463,1.42));
let seed=20;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function rgb(hex){return new T.Color(hex).convertLinearToSRGB()}
const vec=(x,y,z)=>new T.Vector3(x,y,z);
function solid(col){return new T.MeshStandardMaterial({color:col,roughness:.77,side:T.DoubleSide})}
function add(parent,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
}
// Each vertex stores its own place on the petal, the rank of the
// surrounding whorl, a radial direction, length and variation seed.
function petals(entry,kind){
  const position=[],uv=[],profile=[],indices=[];
  const columns=kind===0?12:40, rows=kind===0?20:40;
  entry.layers.forEach((count,j)=>{
    const layer=j/Math.max(1,entry.layers.length-1);
    for(let p=0;p<count;p++){
      const a=p*tau/count+j*(kind===1?1.55:2.39996)+rnd()*.066;
      const len=(kind===0?2.96-1.94*layer:2.68-.13*layer)*(.95+rnd()*.103);
      const v=rnd(),start=position.length/3;
      for(let r=0;r<=rows;r++)for(let c=0;c<=columns;c++){
        const s=r/rows,u=c/columns;
        position.push(s,u*2-1,0);uv.push(u,s);profile.push(a,layer,len,v);
        if(r===rows||c===columns)continue;
        const idx=start+r*(columns+1)+c,next=idx+columns+1;
        indices.push(idx,next,idx+1,next,next+1,idx+1);
      }
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('profile',new T.Float32BufferAttribute(profile,4));
  geo.setIndex(indices);
  const material=new T.ShaderMaterial({
    uniforms:{progress:{value:1},time:{value:0},kind:{value:kind},wide:{value:entry.petalWidth},
      colors:{value:entry.colors.map(rgb)}},
    side:T.DoubleSide,
    vertexShader:`
      attribute vec4 profile;
      uniform float progress,time,wide,kind;
      varying vec3 vPos;
      varying vec2 st;
      varying vec3 seed;
      void main(){
        float t=position.x,u=position.y,z=profile.y,id=profile.w,L=profile.z;
        float a=profile.x,phase=id*17.;
        float awake=smoothstep(.0,.86,progress-.108*z+.04*id);
        float sway=sin(time*1.14+phase)*.021;
        float angle=-.36+.98*z+.19*(id-.5);
        float warp=.07,fold=.26,drop=.1;
        float taper=pow(max(.0,sin(3.14159265*pow(t,1.14))),.63);
        if(kind==1.){
          angle=-.045+.26*z+.16*(id-.5);fold=.16;drop=.26;
          taper=pow(max(.0,sin(2.26*pow(t,1.23))),.8);
        }
        if(kind==2.){
          angle=-.09+.26*(id-.5);fold=.15;drop=.22;
          taper=pow(max(.0,sin(2.55*pow(t,1.23))),.73);
        }
        float phi=mix(1.39-.21*id,angle,awake)+sway;
        float width=wide*(1.-z*.56)*(.91+id*.19)*taper;
        if(kind==1.)width=wide*taper;
        float side=u*width*(.42+awake*.58);
        float crinkle=.33*sin(u*13.+phase+2.*t)+.17*sin(u*27.+phase)+.065*sin(57.*u+phase);
        float bend=(.18+.23*z)*sin(3.14159*t)+fold*u*u*taper+u*.125*taper;
        bend+=sin(u*4.+phase+t*2.)*warp*taper+crinkle*t*t*(kind==1.?.53:.095);
        float r=L*t;
        if(kind==0.){r+=.037*sin(phase+u*7.)*taper;r-=.055*abs(u)*t;}
        else {
          r-=.59*u*u*t*t;
          r+=t*t*t*(kind==2.?-.16*abs(sin(5.2*u)):.15*crinkle);
          bend+=.25*sin(4.*t+id)*t+.11*u*t+drop*t*t;
        }
        float arm=.16+r*cos(phi)-bend*sin(phi);
        arm-=.58*(1.-awake)*t*t;
        float height=.19*z+r*sin(phi)+bend*cos(phi)+.14*z;
        vec2 dir=vec2(cos(a),sin(a));
        vec3 flower=vec3(arm*dir+side*vec2(-dir.y,dir.x),height);
        vec4 mv=modelViewMatrix*vec4(flower,1.);
        vPos=mv.xyz;st=vec2(u,t);seed=vec3(id,z,a);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform vec3 colors[4];
      uniform float kind;
      varying vec3 vPos;
      varying vec2 st;
      varying vec3 seed;
      float hash(vec2 x){return fract(sin(dot(x,vec2(12.9898,78.233)))*43758.55);}
      void main(){
        vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
        float u=st.x,t=st.y,id=seed.x,z=seed.y;
        float fiber=u*(1.-.19*t)+.012*sin(u*7.+t*6.+id);
        float vein=sin(89.*fiber+id)+.35*sin(228.*fiber)+.16*sin(670.*fiber);
        float crimp=.5+.5*sin(36.*fiber+2.*sin(13.*fiber+id));
        float fade=smoothstep(.02,.79,t);
        float edge=pow(abs(u),3.);
        float tint=.48*t+.11*edge+.14*id+.03*vein+.036*crimp;
        vec3 col=mix(colors[0],colors[1],fade);
        if(kind==1.)col=mix(colors[0]*.51,colors[1],smoothstep(.16,.39,t+vein*.016+.04*edge));
        if(kind==2.)col=mix(colors[0],colors[1],smoothstep(.04,.44,t));
        col=mix(col,colors[2],smoothstep(.21,.82,tint));
        float tips=smoothstep(.68,1.,t)*(.26+.62*edge+.16*crimp);
        col=mix(col,colors[3],tips);
        float lum=dot(n,normalize(vec3(-.56,.65,.52)));
        float light=.68+max(0.,lum)*.33+.087*abs(lum)+.068*crimp+.029*vein;
        light*=.65+.35*smoothstep(.03,.81,t);
        light*=1.-.13*z;
        col*=light;
        col+=vec3(.16,.065,.025)*pow(1.-abs(n.z),2.3)*fade;
        col+=.029*(hash(gl_FragCoord.xy)-.5);
        gl_FragColor=vec4(col,1.);
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.frustumCulled=false;return mesh;
}
function centre(entry,kind,parent){
  const radius=entry.core;
  const poppy=kind===1;
  const core=add(parent,new T.SphereGeometry(radius*.75,34,24),solid(poppy?0x657442:0xcc6820),0,0,.22);
  core.scale.z=poppy?.73:.62;
  const n=poppy?113:256,obj=new T.Object3D();
  const heads=new T.InstancedMesh(new T.SphereGeometry(1,8,6),solid(0xffffff),n);
  const stems=new T.InstancedMesh(new T.CylinderGeometry(.009,.006,1,5),solid(poppy?0x25142c:0xcd9639),n);
  for(let i=0;i<n;i++){
    const r=Math.sqrt(i/n),a=i*2.399963;
    const offset=poppy?radius*(.84+.56*r):radius*r;
    const h=(poppy?.44:.54)-r*r*.16+.09*rnd();
    const end=vec(offset*Math.cos(a),offset*Math.sin(a),h);
    const start=vec(end.x*.58,end.y*.58,.08);
    obj.scale.set(1,start.distanceTo(end),1);
    obj.position.lerpVectors(start,end,.5);
    obj.quaternion.setFromUnitVectors(vec(0,1,0),end.clone().sub(start).normalize());
    obj.updateMatrix();stems.setMatrixAt(i,obj.matrix);
    const size=poppy?.034:.014+.017*rnd();
    obj.scale.set(size,size*1.43,size);
    obj.position.copy(end);obj.updateMatrix();heads.setMatrixAt(i,obj.matrix);
    heads.setColorAt(i,new T.Color(poppy?0x241329:0xf69d16).lerp(new T.Color(poppy?0x382039:0xffec6a),rnd()));
  }
  parent.add(heads,stems);
  if(poppy)for(let i=0;i<12;i++){
    const rib=add(parent,new T.SphereGeometry(1,10,8),solid(0xc9c290),0,0,.444);
    rib.scale.set(.282,.017,.034);rib.rotation.z=i*Math.PI/12;
  }
}
function stemAndLeaves(){
  const branch=new T.Group();plant.add(branch);
  const stemCurve=new T.CatmullRomCurve3([vec(0,0,-.58),vec(-.12,-1.8,-1.16),vec(.13,-3.27,-1.42),vec(.74,-5.37,-1.55),vec(.33,-10,-1.7)]);
  add(branch,new T.TubeGeometry(stemCurve,60,.059,14,false),solid(0x496337));
  for(let j=0;j<3;j++){
    const sign=j===1?-1:1,sz=[1,.84,1.2][j],x0=[.19,.54,.67][j],y0=-3.5-j*.94;
    const points=[],color=[],triangles=[];
    for(let i=0;i<=40;i++)for(let k=0;k<=12;k++){
      const u=k/6-1,t=i/40,b=Math.sin(t*Math.PI);
      const edge=(.44+.015*Math.sin(72*t))*b;
      const x=x0+sign*sz*(t*2.51-u*edge*.6),y=y0+sz*(2.18*t-.61*t*t+u*edge*.9+.31*b);
      const z=-1.42+.48*b+.37*u*u*b+.09*Math.sin(t*13)*u;
      points.push(x,y,z);
      const c=new T.Color(k===6?0x7b9140:0x23492b).lerp(new T.Color(0x729049),.58*t+.13*Math.sin(t*58+u*3)+.07*rnd());
      color.push(c.r,c.g,c.b);
      if(i<40&&k<12){const p=i*13+k;triangles.push(p,p+13,p+1,p+1,p+13,p+14)}
    }
    const geo=new T.BufferGeometry();geo.setIndex(triangles);
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.computeVertexNormals();
    add(branch,geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72}));
  }
  return branch;
}
const stem=stemAndLeaves();
const studies=catalogue.map((entry,i)=>{
  seed=entry.seed;
  const group=new T.Group(),petal=petals(entry,i);group.add(petal);
  centre(entry,i,group);
  const calyx=add(group,new T.SphereGeometry(.44,36,18),solid(0x46572b),0,0,-.278);calyx.scale.z=.91;
  plant.add(group);group.visible=i===0;return{group,petal};
});
// Create the collection thumbnails from the actual flower geometry.
const posterCamera=new T.OrthographicCamera(-3.45,3.45,3.45,-3.45,.1,100);
posterCamera.position.z=16;
renderer.setSize(200,200,false);
stem.visible=false;
studies.forEach(({group},index)=>{
  studies.forEach(s=>s.group.visible=false);
  group.visible=true;renderer.render(scene,posterCamera);
  catalogue[index].poster=renderer.domElement.toDataURL('image/png');
});
stem.visible=true;
let index=0,w,h,compact,scale,clock=0,elapsed=0,paused=reduced.matches;
let rotX=0,rotY=0,dx=0,dy=0,drag=null,turn=0,current=1,target=1,sequence=null;
function dimensions(){
  w=garden.clientWidth;h=garden.clientHeight;
  compact=w/h<=.8||w<=670&&h>=w;
  scale=compact?Math.min(w*.144,h*.072):Math.min(w*.081,h*.124);
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(w,h);
  Object.assign(eye,{left:-w*.5,right:w*.5,top:h*.5,bottom:-h*.5});eye.updateProjectionMatrix();
  plant.position.set(w*(compact?.045:.174),h*(compact?.19:.035),0);
  plant.scale.setScalar(scale);
  if(compact){stem.scale.set(.86,.88,.9);stem.rotation.z=.265}
  else {stem.scale.setScalar(1);stem.rotation.z=-.086}
}
function label(){
  const e=catalogue[index];
  $('h1').textContent=e.name;$('#latin').textContent=e.latin;$('#copy').textContent=e.caption;
  $('#edition').textContent='Study 0'+(index+1)+' / 03';
  $('#plate').textContent='Plate '+e.number;$('#family').textContent=e.family;
  $('#nextName').textContent='Next, '+catalogue[(index+1)%3].name;
  document.documentElement.style.setProperty('--paper',e.paper);
  document.documentElement.style.setProperty('--accent',e.accent);
}
function bloomValue(n){
  const v=Math.round(100*n);
  $('#bloom').value=v;$('output').value=v+'%';
  $('#bloom').style.setProperty('--progress',v+'%');
}
function choose(next){
  index=(next+3)%3;
  studies.forEach((s,i)=>s.group.visible=i===index);
  label();dx=dy=0;
}
function change(next){
  if(sequence||dialog.open)return;
  if(reduced.matches){choose(next);current=target=1;bloomValue(1);return}
  sequence={start:performance.now(),from:current,to:next,swapped:false};
  $('article').animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -18px',offset:.32},{opacity:0,translate:'0 27px',offset:.51},{opacity:1,translate:'0 0'}],{duration:1390,easing:'ease-in-out'});
}
function replay(){
  if(sequence)return;
  current=.018;target=1;bloomValue(current);elapsed=0;
}
function updatePause(){
  const label=paused?'Resume motion':'Pause motion';
  $('#pause').title=label;$('#pause').setAttribute('aria-label',label);
  $('#pause path').setAttribute('d',paused?'M7 5l12 7-12 7Z':'M8 5v14M16 5v14');
}
function openPage(collection){
  const e=catalogue[index];
  const el=$('#details');
  if(collection){
    el.innerHTML='<div class="legend">Three studies</div><h2>Collection</h2>';
    catalogue.forEach((item,j)=>{
      const b=document.createElement('button');b.className='choice';
      b.innerHTML='<img alt="" src="'+item.poster+'">'+item.name+'<span>'+(index===j?'Selected':'0'+(j+1))+'</span>';
      b.onclick=()=>{dialog.close();if(index!==j)change(j)};el.append(b);
    });
  }else{
    el.innerHTML='<div class="legend">Field notes / '+e.number+'</div><h2>'+e.name+'</h2><p>'+e.notes+'</p><dl>'+
      [['Botanical name',e.latin],['Family',e.family],['Modeled layers',e.layers.length],['Modeled petals',e.layers.reduce((a,b)=>a+b)]].map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl>';
  }
  dialog.showModal();
}
$('#collection').onclick=()=>openPage(true);
$('#notes').onclick=()=>openPage(false);
$('#close').onclick=()=>dialog.close();dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
$('#brand').onclick=()=>{if(index)change(0);else {dx=dy=0;replay()}};
$('#prev').onclick=()=>change(index-1);$('#next').onclick=()=>change(index+1);
$('#pause').onclick=()=>{paused=!paused;updatePause()};
$('#replay').onclick=replay;
$('#bloom').oninput=e=>{
  sequence=null;turn=0;target=current=Number(e.target.value)/100;
  bloomValue(current);elapsed=5;
};
garden.onpointerdown=e=>{drag=[e.clientX,e.clientY];garden.setPointerCapture(e.pointerId)};
garden.onpointermove=e=>{
  if(!drag)return;
  dy=clamp(dy+(e.clientX-drag[0])*.008,-1.32,1.32);
  dx=clamp(dx+(e.clientY-drag[1])*.008,-.85,1.28);
  drag=[e.clientX,e.clientY];
};
garden.onlostpointercapture=()=>drag=null;
garden.ondblclick=()=>{dx=dy=0};
addEventListener('wheel',e=>{
  if(e.ctrlKey||dialog.open||sequence)return;
  elapsed=5;target=clamp(target-(e.deltaMode===1?e.deltaY*.035:e.deltaY*.00113));
},{passive:true});
addEventListener('keydown',e=>{
  if(dialog.open||e.target.matches('input')||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight')change(index+1);if(e.key==='ArrowLeft')change(index-1);
  if(e.key.toLowerCase()==='r')replay();
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){elapsed=5;target=clamp(target+(e.key==='ArrowUp'?.1:-.1))}
});
addEventListener('resize',dimensions);dimensions();choose(0);updatePause();
let previous=performance.now();
if(!reduced.matches)current=.21;
function frame(now){
  const dt=Math.min(.064,(now-previous)/1000);previous=now;
  if(!paused)clock+=dt;
  const k=reduced.matches?1:1-Math.exp(-8*dt);
  let shrink=1;
  if(sequence){
    const t=clamp((now-sequence.start)/1920);
    if(t>=.36&&!sequence.swapped){choose(sequence.to);sequence.swapped=true}
    if(t<.36){
      const exit=smooth(t/.36);shrink=1-exit;current=sequence.from*(1-exit);turn=exit*2.58;
    }else{
      const enter=smooth((t-.36)/.64);shrink=smooth((t-.36)/.28);turn=(enter-1)*2.58;current=enter;
    }
    if(t===1){sequence=null;elapsed=5;target=1}
  }else{
    elapsed+=dt;
    if(elapsed<2.7&&target===1)current=Math.max(current,smooth(elapsed/2.65));
    else current+=(target-current)*k;
  }
  bloomValue(current);
  rotX+=(dx-rotX)*k;rotY+=(dy-rotY)*k;
  const model=studies[index],angles=catalogue[index].tilt;
  model.petal.material.uniforms.time.value=clock;
  model.petal.material.uniforms.progress.value=current;
  model.group.rotation.set(angles[0]+rotX+.036*Math.sin(clock*.86),angles[1]+rotY+.062*Math.cos(clock*.59),angles[2]+turn+.035*Math.sin(clock*.38));
  model.group.scale.setScalar(Math.max(.001,shrink));
  plant.rotation.z=.019*Math.sin(clock*.675);
  renderer.render(scene,eye);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
