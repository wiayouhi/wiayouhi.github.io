// 3D decorations made of the characters $ - : ; ' _ on 2D canvases
const art=(()=>{
const T=Math.PI*2,R=(a=1,b=-a)=>b+Math.random()*(a-b),cache={},built={},state={},shapes={};
const norm=v=>{const l=Math.hypot(...v);return v.map(n=>n/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function sprite(c,g){const k=c+g;if(cache[k])return cache[k];const o=document.createElement('canvas');o.width=o.height=32;const x=o.getContext('2d');x.fillStyle=x.strokeStyle=c;x.globalAlpha=.16;x.beginPath();x.arc(16,16,11,0,T);x.fill();x.globalAlpha=1;x.font='900 29px monospace';x.textAlign='center';x.textBaseline='middle';x.lineWidth=1.6;x.fillText(g,16,17);x.strokeText(g,16,17);return cache[k]=o}
let P,fresh=true,leaving=0;
const add=(x,y,z,c,g,more)=>P.push({x,y,z,s:sprite(c,g),d:R(.5,0),o:[R(1.3),R(1.3),R(1.3)],...more});
function flower(c,n,k,type){
  n=norm(n);const u=norm(cross([0,0,1],n)),v=cross(n,u),put=(x,y,z,col,g)=>add(...[0,1,2].map(j=>c[j]+k*(u[j]*x+n[j]*y+v[j]*z)),col,g);
  if(type!=='L'){const[a,b,e]=type==='P'?['#e0527a','#c93c66','#8f1f45']:['#d9a41c','#bd880c','#7d5a05'];
    for(let p=0;p<10;p++){const f=(p+1)/10,rad=.27*(.12+.88*f);
      for(let m=0;m<8;m++)for(let l=0;l<3;l++){const w=m/7*2-1,t=p*2.4+w*1.15,h=l/2,r=rad*(.72+.28*h);
        put(r*Math.cos(t),.15*(1-f)-.04+h*.13*(1-.5*w*w),r*Math.sin(t),l>1?e:p%2?b:a,m%2&&l<2?';':'$')}}
  }else for(let p=0;p<6;p++){const t=p*Math.PI/3+.3,cs=Math.cos(t),sn=Math.sin(t);
    for(let m=1;m<=8;m++)for(let l=-2;l<=2;l++){const s=m/8,x=s*.36,z=l/2*.1*Math.sin(Math.PI*Math.min(s,.94)**.8),rim=l*l>3||m>7;
      put(x*cs-z*sn,.2*s-.17*s*s,x*sn+z*cs,rim?'#b8487e':s<.3?'#e09600':p%2?'#ff4d97':'#f0287c',rim?':':'$')}
    for(let m=1;m<=5;m++)put(cs*m*.024,.04+m*.03,sn*m*.024,m>3?'#d9660a':'#e09600',"'")}
}
function wings(k,orbit){for(const[cu,cv,ru,rv]of[[.15,.06,.14,.085],[.1,-.07,.085,.065]])for(let i=0;i<60;i++){const a=R(T,0),q=Math.sqrt(R(1,0));
  for(const side of[-1,1])add(0,0,0,i%3?'#1e8fdb':'#48b6ff',i%3?'$':':',{side,orbit,u:k*(cu+ru*q*Math.cos(a)),v:k*(cv+rv*q*Math.sin(a))})}}
shapes.bouquet=()=>{const keep={keep:1};
  for(let i=0;i<=22;i++){const t=i/22,n=Math.round(16+70*t);for(let j=0;j<n;j++){const a=j/n*T,c=Math.cos(a)**8,r=(.16+.84*t)*(1+.14*c*t**3),top=.38+.06*Math.sin(6*a)+.24*c;
    add(r*Math.cos(a),-.92+(top+.92)*t,r*Math.sin(a),i>20?'#ff6fab':i%4?'#e0579b':'#c2417f',i>20?'$':i%2?':':';',keep)}}
  for(let i=1;i<=9;i++){const t=i/9;for(let j=0;j<44;j++){const a=j/44*T,r=.16+.36*t+.04*Math.sin(8*a)*t;add(r*Math.cos(a),-.95-t*(.5+.05*Math.sin(6*a)),r*Math.sin(a),i%3?'#c94b8b':'#f07db4',i%2?'_':'-',keep)}}
  for(let i=0;i<3;i++)for(let j=0;j<40;j++){const a=j/40*T;add(.21*Math.cos(a),-.86-i*.055,.21*Math.sin(a),'#9a7f92','-',keep)}
  for(let i=0;i<14;i++){for(const d of[1,1.7])add(.18+i/13*.22*d,-.95-i/26/d*1,.17,'#9a7f92','_',keep);add(.4+.15*Math.cos(i/14*T),-.9+.1*Math.sin(i/14*T),.1,'#9a7f92',';',keep)}
  [...'PLYLPLYLPLPLYL'].forEach((t,i)=>{const h=1-(i+.5)/14*.92,q=Math.sqrt(1-h*h),a=i*2.4+.6,x=q*Math.cos(a),z=q*Math.sin(a);flower([x*.76,.4+h*.74,z*.76],[x,h+.35,z],1,t)});
  for(let i=0;i<260;i++){const a=R(T,0),h=R(1,0),q=Math.sqrt(1-h*h),r=R(.72,.5);add(r*q*Math.cos(a),.36+r*h*.95,r*q*Math.sin(a),i%2?'#2f8a4b':'#1d6b3a',i%3?';':':')}
  wings(1,1)};
shapes.rose=()=>flower([0,-.15,0],[0,.75,.66],3,'P');
shapes.sunny=()=>flower([0,-.15,0],[0,.75,.66],3,'Y');
shapes.lily=()=>flower([0,-.1,0],[0,.6,.8],2.6,'L');
shapes.butterfly=()=>wings(3.2);
shapes.heart=()=>{for(let i=0;i<60;i++){const t=i/60*T,x=Math.sin(t)**3,y=(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16;
  for(let j=1;j<=5;j++){const s=j/5*.95,z=.38*Math.sqrt(1-s*s);for(const d of[-1,1])add(x*s,y*s+.1,d*z,j>4?'#a3123f':'#e8336b',j>4?':':'$')}}};
shapes.globe=()=>{for(let i=0;i<260;i++){const h=1-(i+.5)/130,q=Math.sqrt(1-h*h),a=i*2.4;add(.62*q*Math.cos(a),.62*h,.62*q*Math.sin(a),i%4?'#3b82c4':'#2aa58a',i%4?':':'$')}
  for(let i=0;i<80;i++){const a=i/80*T;add(.96*Math.cos(a),.22*Math.cos(a),.96*Math.sin(a),'#e0579b',i%2?'-':'_',{keep:1})}};
shapes.tulip=()=>{for(let p=0;p<6;p++)for(let m=0;m<=8;m++)for(let l=-3;l<=3;l++){const s=m/8,w=l/3,a=p*Math.PI/3+w*.62*(1-s*s*.8),r=.14+.36*Math.sin(s*2.2);
    add(r*Math.cos(a),-.1+s*.95*(1-.18*w*w),r*Math.sin(a),p%2?'#e8336b':'#ff6f91',m>7?':':'$')}
  for(let i=0;i<20;i++)add(0,-.12-i*.045,0,'#2f8a4b',';',{keep:1});
  for(let i=1;i<12;i++)for(const d of[-1,1])add(d*i*.045,-.9+i*.05,0,'#1d6b3a',':',{keep:1})};
function run(cv){
  if(cv.live)return;cv.live=true;
  const name=cv.dataset.art,big=name==='bouquet',fly=cv.matches('.fly');
  if(!built[name]){P=[];shapes[name]();built[name]=P}
  const pts=built[name],x=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  // state survives quiet re-renders, so the art does not restart
  const S=fresh||!state[name]?state[name]={born:performance.now(),ang:.4,scatter:0,target:0}:state[name];
  let drag=null,moved=0,last=performance.now();
  cv.onpointerdown=e=>{drag=e.clientX;moved=0;cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{if(drag===null)return;S.ang+=(e.clientX-drag)*.01;moved+=Math.abs(e.clientX-drag);drag=e.clientX};
  cv.onpointerup=()=>{if(moved<6)S.target=1-S.target;drag=null};cv.onpointercancel=()=>drag=null;
  requestAnimationFrame(function frame(now){
    if(!cv.isConnected)return;requestAnimationFrame(frame);
    const w=cv.clientWidth,h=cv.clientHeight,k=Math.min(devicePixelRatio,2);if(!w)return;
    const W=Math.round(w*k),H=Math.round(h*k);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
    const time=now/1000+(+cv.dataset.p||0),grow=still?1:Math.max(0,Math.min(1,(now-S.born)/1400)),out=fly?0:leaving;
    S.scatter+=((out||S.target)-S.scatter)*Math.min(1,dt*(out?12:2.5));
    if(drag===null&&!still)S.ang=name==='butterfly'?.6*Math.sin(time*.6):S.ang+dt*.35;
    const U=big?Math.min(h/3.05,w/2.4):Math.min(w,h)/2.15,cs=Math.cos(S.ang),sn=Math.sin(S.ang),co=Math.cos(time*.7),so=Math.sin(time*.7),flap=.9*Math.sin(time*9);
    for(const p of pts){
      let{x:px,y:py,z:pz}=p;
      if(p.side){const l=p.side*p.u*Math.cos(flap),f=p.u*Math.sin(flap);
        if(p.orbit){px=(1.02+l)*co-p.v*so;py=1.12+f;pz=(1.02+l)*so+p.v*co}else{px=l;py=p.v;pz=f}}
      const e=Math.max(0,Math.min(1,grow*1.6-p.d)),m=1-e*e*(3-2*e)+(p.keep?0:S.scatter);
      px+=p.o[0]*m;py+=p.o[1]*m*.8;pz+=p.o[2]*m;
      const Z=pz*cs-px*sn;p.X=px*cs+pz*sn;p.Y=py*.96-Z*.28;p.Z=Z*.96+py*.28;
    }
    pts.sort((a,b)=>a.Z-b.Z);x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,w,h);
    const g=Math.max(9,U*(big?.11:.17));
    for(const p of pts){const s=4.5/(4.5-p.Z),d=g*s;x.globalAlpha=Math.min(1,Math.max(.35,.75+p.Z*.3));x.drawImage(p.s,w/2+p.X*s*U-d/2,h*(big?.46:.5)-p.Y*s*U-d/2,d,d)}
  });
}
return{mount(){leaving=0;document.querySelectorAll('canvas[data-art]').forEach(run);fresh=false},leave(){leaving=1;fresh=true}};
})();
