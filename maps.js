const prep = window.paceAtlas;
const loadedMaps = new Map();
async function loadImage(file) {
  const image=new Image();
  image.src=file;
  await image.decode();
  return image;
}
const readyMaps = prep ? Promise.all(Object.keys(prep).map(async name=>{
  loadedMaps.set(name,await loadImage('assets/atlas-'+name+'.webp'));
})) : Promise.resolve();

function drawTransport(canvas) {
  const kind=canvas.dataset.map;
  const key=['selected','incident','commute','dispatch'].includes(kind)?'east':'region';
  const view=prep[key];
  const src=loadedMaps.get(key);
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const dpr=Math.min(devicePixelRatio,2);
  if(!w||!h||!src)return;
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  const g=canvas.getContext('2d');
  g.setTransform(dpr,0,0,dpr,0,0);
  g.imageSmoothingQuality='high';
  const scale=Math.max(w/view.w,h/view.h), dx=(w-scale*view.w)/2,dy=(h-scale*view.h)/2;
  const project=([x,y])=>[x*scale+dx,y*scale+dy];
  g.drawImage(src,dx,dy,scale*view.w,scale*view.h);
  const p=Object.fromEntries(Object.entries(view.points).map(([k,v])=>[k,project(v)]));
  const road=view.roads.map(project);
  const gold='#b8793e', pine='#217359', white='#fafff7', moss='#438866';
  function drawLine(points,color,size,dashed=[]){
    if(points.length<2)return;
    g.beginPath();g.moveTo(...points[0]);points.slice(1).forEach(q=>g.lineTo(...q));g.setLineDash(dashed);
    g.lineCap='round';g.lineJoin='round';g.strokeStyle=color;g.lineWidth=size;g.stroke();g.setLineDash([]);
  }
  function circle([x,y],r,color,edge='',sw=1.4){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();
    if(edge){g.strokeStyle=edge;g.lineWidth=sw;g.stroke();}
  }
  function tag([x,y],text,{tone='#174536',offset=-25,whiteText=true,center=true}={}){
    if(x<-5||x>w+5||y<0||y>h)return;
    g.font='680 10px Inter, sans-serif';
    const tw=g.measureText(text).width+14;
    x=Math.max(7,Math.min(w-tw-7,center?x-tw/2:x+8));
    y=Math.max(8,Math.min(h-26,y+offset));
    g.beginPath();g.roundRect(x,y,tw,19,6);g.fillStyle=tone;g.fill();
    g.textBaseline='middle';g.textAlign='center';g.fillStyle=whiteText?'#fbfff6':'#24513e';g.fillText(text,x+tw/2,y+9.6);
  }
  function passengerArrow(a,b,size,bias=25,color='#267657bb'){
    const [ax,ay]=a,[bx,by]=b, mx=(ax+bx)/2,my=(ay+by)/2;
    const d=Math.hypot(bx-ax,by-ay);
    if(d<1)return;
    const c=[mx-(by-ay)/d*bias,my+(bx-ax)/d*bias];
    g.beginPath();g.moveTo(ax,ay);g.quadraticCurveTo(c[0],c[1],bx,by);g.lineWidth=size;g.lineCap='round';g.strokeStyle=color;g.stroke();
    const angle=Math.atan2(by-c[1],bx-c[0]), l=9+size*.65;
    g.beginPath();g.moveTo(bx,by);g.lineTo(bx-l*Math.cos(angle-.45),by-l*Math.sin(angle-.45));g.lineTo(bx-l*Math.cos(angle+.45),by-l*Math.sin(angle+.45));g.closePath();g.fillStyle=color;g.fill();
  }
  function zone([x,y],radius,fill,stroke){
    g.beginPath();
    for(let i=0;i<34;i++){
      const angle=i/34*Math.PI*2;
      const r=radius*(.90+.12*Math.sin(3*angle+.69)+.14*Math.cos(5*angle));
      const q=[x+Math.cos(angle)*r*1.17,y+Math.sin(angle)*r*.76];
      if(i)g.lineTo(...q);else g.moveTo(...q);
    }
    g.closePath();g.fillStyle=fill;g.fill();
    g.strokeStyle=stroke;g.lineWidth=1.2;g.setLineDash([5,4]);g.stroke();g.setLineDash([]);
  }
  function highlighted(pos,label,t='pin'){
    circle(pos,t==='warning'?15:17,t==='warning'?'#b8793e34':'#5d9d6842');
    circle(pos,t==='warning'?7:8,t==='warning'?gold:'#184b38',t==='warning'?'#fff5de':'#e5f6a8',2.1);
    tag(pos,label,{tone:t==='warning'?'#815021':'#174536',offset:-29});
  }
  if(kind==='coverage'){
    for(const id of ['shiv','yerawada','phoenix','gate','kharadi','hadapsar']){
      zone(p[id],id==='shiv'?37:id==='hadapsar'?36:30,'#79b58545','#4a8f62ac');
      circle(p[id],3.6,'#367e56',white);
    }
    zone(p.wagholi,28,'#dfb26e65','#b47b3a');
    highlighted(p.wagholi,'Wagholi · review','warning');
    tag(p.shiv,'Shivajinagar · 88%',{offset:-34});
    tag(p.hadapsar,'Hadapsar · 62%',{offset:12,tone:'#fffdf4',whiteText:false});
    return;
  }
  if(kind==='movement'){
    const points=['shiv','phoenix','kharadi','hadapsar','wagholi'];
    passengerArrow(p.wagholi,p.kharadi,3,27,'#629d76aa');
    passengerArrow(p.shiv,p.kharadi,5.5,-28,'#3b876dbd');
    passengerArrow(p.hadapsar,p.kharadi,5.3,-21,'#418a6abb');
    passengerArrow(p.phoenix,p.kharadi,6.5,-26,'#24664cde');
    for(const id of points)circle(p[id],4.7,'#1c5c42','#fafff5',1.8);
    tag(p.kharadi,'Kharadi',{offset:15});
    tag(p.phoenix,'Viman Nagar',{offset:-29,tone:'#fdfff8',whiteText:false});
    tag(p.hadapsar,'Hadapsar',{offset:12,tone:'#fdfff8',whiteText:false});
    tag(p.wagholi,'Wagholi',{offset:-28,tone:'#fdfff8',whiteText:false});
    return;
  }
  if(kind==='regional'||kind==='dispatch'){
    const all=[...view.busCities.map(project)];
    if(kind==='regional'||kind==='dispatch') {
      for(const id of ['wagholi','hadapsar','kharadi','gate','baner','yerawada','shiv']){
        const q=p[id];
        for(let index=0;index<8;index++){
          const a=(index+1)*2.39996;
          all.push([q[0]+Math.cos(a)*(8+index*3.5),q[1]+Math.sin(a)*(6+index*2.7)]);
        }
      }
    }
    all.forEach((q,i)=>circle(q,i%5===0?3.3:2.6,i%11===0?'#bf854b':'#308564','#fcfff7',1.1));
    if(kind==='dispatch'){
      const track=road;
      drawLine(track,white,6);
      drawLine(track,pine,4.3,[5,4]);
      highlighted(p.chandan,'SAMPLE-042 · 42s old');
    } else highlighted(p.kharadi,'Nagar Road · 18 min gap','warning');
    return;
  }
  const dashed = kind==='commute';
  drawLine(road,white,8);
  drawLine(road,pine,5,dashed?[6,4]:[]);
  for(const id of ['gate','chandan','bypass','eon'])circle(p[id],4.4,pine,white,2.05);
  tag(p.gate,'Ramwadi');
  tag(p.eon,'EON IT Park',{offset:11});
  if(kind==='incident'){
    drawLine([p.gate,p.chandan,p.bypass],white,8);
    drawLine([p.gate,p.chandan,p.bypass],gold,4.6,[6,4]);
    highlighted(p.chandan,'Nagar Road delay','warning');
  } else if(kind==='commute'){
    drawLine([p.shiv,p.yerawada,p.gate],'#2f8f8f',3.4,[4,4]);
    tag(p.gate,'Transfer at Ramwadi',{offset:-29});
  } else highlighted(p.chandan,'Route 165');
}
