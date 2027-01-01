'use strict'
// One 640 × 360 coordinate system for the original routes, weapons and replay.
function makeStageReplay({stage,fire,waves,groundVisible,emp,el,intervals}){
  const screen=el('replay'),ctx=screen.getContext('2d')
  const width=640,height=360,turn=2*Math.PI
  const paths={
    plane:new Path2D('M0 -12 L3 -5 L4 -2 L11 3 L11 6 L3 4 L2 8 L5 10 L5 12 L0 10 L-5 12 L-5 10 L-2 8 L-3 4 L-11 6 L-11 3 L-4 -2 L-3 -5 Z'),
    tank:new Path2D('M-7 -8 H-3 V-6 H3 V-8 H7 V8 H3 V6 H-3 V8 H-7 Z'),
    rocket:new Path2D('M0 -8 L3 -3 V2 L5 6 L0 4 L-5 6 L-3 2 V-3 Z'),
    cross:new Path2D('M-2 -6 H2 V-2 H6 V2 H2 V6 H-2 V2 H-6 V-2 H-2 Z'),
    turret:new Path2D('M-8 -4 L-4 -8 H4 L8 -4 V4 L4 8 H-4 L-8 4 Z'),
    star:new Path2D('M0 -8 L2 -2 L8 -2 L3 1 L5 7 L0 4 L-5 7 L-3 1 L-8 -2 L-2 -2 Z')
  }
  const background=ctx.createLinearGradient(0,0,0,height)
  background.addColorStop(0,'#103445');background.addColorStop(.6,'#092535');background.addColorStop(1,'#081f30')
  function line(x,y,x1,y1,color,width=1){
    ctx.strokeStyle=color;ctx.lineWidth=width
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.stroke()
  }
  function disk(x,y,r,color,edge,width=1){
    ctx.beginPath();ctx.arc(x,y,r,0,turn)
    if(color){ctx.fillStyle=color;ctx.fill()}
    if(edge){ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke()}
  }
  function symbol(path,fill,stroke,width=1){
    ctx.fillStyle=fill;ctx.fill(path)
    ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(path)
  }
  function field(t){
    ctx.fillStyle=background;ctx.fillRect(0,0,width,height)
    for(let x=40;x<width;x+=40)line(x,0,x,height,x===320?'#315567':'#b4edff11')
    for(let y=(t*21)%40;y<height;y+=40)line(0,y,width,y,'#b4edff12')
    for(let y=(t*21)%20;y<height;y+=20){
      line(0,y,5,y,'#93c6d35c');line(width-5,y,width,y,'#93c6d35c')
    }
    for(let j=0;j<54;j++){
      const x=(j*127.7)%width,y=(j*97.25+t*(j%3*9+14))%height
      line(x,y,x,y+1+j%3,'#aedaff42')
    }
    for(const x of [12,width-12])for(const y of [12,height-12]){
      line(x,y,x+(x>width/2?-12:12),y,'#67929f',1.5)
      line(x,y,x,y+(y>height/2?-12:12),'#67929f',1.5)
    }
  }
  function site(kind,x,y){
    ctx.save();ctx.translate(x,y)
    if(['G','M','T','D','R'].includes(kind)){
      symbol(paths.turret,'#693f39','#ffad80',1.5)
      disk(0,0,4,'#ff9b70')
      disk(0,0,2,'#7c3d36')
    }else if(kind==='H'){
      disk(0,0,9,'#103f5a','#70cbff')
      symbol(paths.cross,'#99ddff','#99ddff')
    }else if(kind==='B'||kind==='F'){
      ctx.fillStyle='#234152';ctx.fillRect(-6,-6,12,12)
      ctx.lineWidth=1.5;ctx.strokeStyle=kind==='B'?'#ccdfeb':'#daaa70';ctx.strokeRect(-6,-6,12,12)
      line(-5,-5,5,5,ctx.strokeStyle);line(-5,5,5,-5,ctx.strokeStyle)
    }else if(kind==='S'&&emp)symbol(paths.star,'#ffd068','#fff4b6')
    else if(kind==='A'||kind==='S'){
      for(let i=0;i<4;i++){ctx.rotate(Math.PI/4);line(-11,0,11,0,'#ff9ace',2)}
      disk(0,0,6,'#813f66','#ffc5e2')
    }else{
      ctx.rotate(Math.PI/4);ctx.fillStyle='#55487d';ctx.fillRect(-6,-6,12,12)
      ctx.strokeStyle='#d6b8ff';ctx.lineWidth=2;ctx.strokeRect(-6,-6,12,12)
    }
    ctx.restore()
  }
  function unit(q,i,t,point,chosen){
    const [x,y]=point,boss=q.kind==='boss'||q.e?.startsWith('Boss_')
    const vehicle=/tank|car|vehicle|坦克|车/i.test(q.kind+' '+(q.short||q.unit))
    const p=fire.pos(q,i,t-.06,false),a=p?Math.atan2(y-p[1],x-p[0]):Math.PI/2
    const color=boss?'#ffd277':chosen?'#57efd3':'#8dc6f6'
    if(el('trail').checked){
      let prev=[x,y]
      for(let j=1;j<=10;j++){
        const last=fire.pos(q,i,t-j*.075,false)
        if(!last)break
        const next=last
        if(Math.hypot(next[0]-prev[0],next[1]-prev[1])>90)break
        ctx.globalAlpha=(11-j)*(chosen?.067:.032)
        line(...prev,...next,color,chosen?2.5:1.6)
        prev=next
      }
      ctx.globalAlpha=1
    }
    ctx.save();ctx.translate(x,y)
    if(chosen&&i===0)disk(0,0,boss?26:16,null,'#6ff8dfb0',1.4)
    if(boss)ctx.scale(1.9,1.9)
    else if(!chosen)ctx.scale(.77,.77)
    ctx.rotate(p&&Math.hypot(y-p[1],x-p[0])<.01?Math.PI:a+Math.PI/2)
    symbol(vehicle?paths.tank:paths.plane,color,'#092438',1.2)
    if(vehicle)line(0,0,0,-12,'#fff3c4',2.8)
    disk(0,-2,2.2,'#204457')
    ctx.restore()
  }
  function projectile([kind,point,tip]){
    const [x,y]=point
    if(kind==='shot'){
      disk(x,y,4.6,'#ff6b3140')
      disk(x,y,2.7,'#ffdc85','#ff8549',1.1)
    }else if(kind==='rocket'){
      ctx.save();ctx.translate(x,y);ctx.rotate(tip+Math.PI/2)
      line(0,4,0,18,'#ff875479',3)
      symbol(paths.rocket,'#ff784f','#fff0cb',1.3)
      ctx.restore()
    }else{
      const end=tip
      if(kind==='warning'){
        ctx.setLineDash([6,5]);line(x,y,...end,'#ff8cad',1.6);ctx.setLineDash([])
      }else{
        line(x,y,...end,'#ff3a7650',12);line(x,y,...end,'#ff4b80',5);line(x,y,...end,'#ffedee',1.8)
      }
    }
  }
  function draw(t,ammo,selected,other){
    ctx.setTransform(screen.width/width,0,0,screen.height/height,0,0)
    ctx.lineCap='round';ctx.lineJoin='round'
    field(t)
    const aim=fire.player(t)
    for(const {q,kind,start,end} of intervals){
      if(t<start||t>=end||!groundVisible(q))continue
      if(kind==='L'&&stage==='14'){
        if(document.getElementById('beams').checked)projectile(['beam',...laserSegment(q,t).map(([u,v])=>[u*640,v*360])])
        continue
      }
      const p=emp?pos(q,t):fire.pos(q,0,t,true)
      if(fire.inside(p))site(kind,...p)
    }
    for(const q of waves){
      const chosen=selected.includes(q)
      if(!other&&!chosen||t<q.time||t>(q.exit??Infinity)+30)continue
      for(let i=0;i<q.num;i++){
        const p=fire.pos(q,i,t,false)
        if(fire.inside(p))unit(q,i,t,p,chosen)
      }
    }
    for(const item of ammo)projectile(item)
    if(document.getElementById('showTarget').checked){
      const auto=fire.automatic
      if(auto&&el('trail').checked){
        let start=aim
        for(let i=1;i<=24;i++){
          const point=fire.player(Math.max(0,t-i*.05))
          ctx.globalAlpha=.8*(1-i/25)
          line(...start,...point,'#e2ffff',1.8)
          start=point
        }
        ctx.globalAlpha=1
      }
      const prev=fire.player(Math.max(0,t-.08))
      ctx.save();ctx.translate(...aim)
      if(auto){
        disk(0,0,18,'#07243670','#bdfbff88',1.1)
        ctx.rotate(Math.max(-.36,Math.min(.36,(aim[0]-prev[0])*.025)))
        for(const offset of [-4,4]){
          line(offset,8,offset,18+2*Math.sin(t*40),'#50ead6aa',3)
          line(offset,8,offset,14,'#d6ffff',1.8)
        }
      }else{
        disk(0,0,18,'#07243699','#ffffffb0',1.4)
        for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);line(0,16,0,22,'#d7f4ff',1.5)}
      }
      ctx.scale(1.23,1.23)
      symbol(paths.plane,'#fff','#0c4652',1.4)
      disk(0,-2,2.5,'#11bfa1')
      ctx.restore()
    }
  }
  fire.bindTarget(screen)
  fire.onFrame=draw
}

// Keep every visibility window. A site can leave the field and re-enter.
function makeGroundChart({intervals,layers,layerNames,groundMaster,el,text,seekFlow,clock}){
  const colors=['#e68959','#407fc6','#489e86','#976fc4','#cc9a29','#c87598','#508fa8','#84975e']
  const names={H:'待救者',F:'可破坏物',K:'场景单位',M:'导弹台',P:'补给站',D:'无人机',L:'静态激光',S:'横移锯'}
  const timeline=el('ground-chart'),tip=el('ground-tip')
  const rows=[...layers].map(([kind,source],i)=>{
    const line=document.createElement('div'),label=document.createElement('label')
    const toggle=document.createElement('input'),track=document.createElement('div')
    toggle.type='checkbox';toggle.checked=source.checked
    toggle.onchange=()=>source.click()
    const title=layerNames.get(kind)
    label.title=title;label.append(toggle,title.length>4?names[kind]||title:title)
    line.className='sf-lane';track.className='sf-track'
    line.style.setProperty('--lane',colors[i%colors.length])
    line.append(label,track)
    timeline.append(line)
    const points=intervals.filter(v=>v.kind===kind)
    return {track,toggle,source,points,title}
  })
  const cursor=document.createElement('div')
  cursor.className='sf-ground-cursor';timeline.append(cursor)
  el('ground-master').onchange=()=>groundMaster.click()
  const total=new Set(intervals.map(v=>v.q)).size
  let scope,active=[]
  function change(range){
    scope=range
    const span=scope.end-scope.start
    const percent=t=>Math.max(0,Math.min(100,100*(t-scope.start)/span))
    active=[]
    for(const {track,points,title} of rows){
      track.replaceChildren()
      const lanes=[],items=[]
      for(const {q,start,end} of points){
        if(end<=scope.start||start>=scope.end)continue
        let k=lanes.findIndex(finish=>finish<=start)
        if(k<0)k=lanes.length
        lanes[k]=end
        const bar=document.createElement('i')
        bar.style.left=percent(start)+'%'
        bar.style.width=(percent(end)-percent(start))+'%'
        const name=q.short||q.unit||q.type||title
        const label=String(q.id||q.idx||q.n||'')
        bar.dataset.info=title+' '+label+(name!==title?' · '+name:'')+'　'+start.toFixed(2)+'–'+end.toFixed(2)+' 秒'
        active.push({bar,start,end});items.push({bar,k})
        track.append(bar)
      }
      const count=Math.max(1,Math.min(lanes.length,4))
      for(const {bar,k} of items){
        bar.style.top=(k%count)*100/count+'%'
        bar.style.height=100/count+'%'
      }
    }
    const axis=el('ground-axis')
    axis.replaceChildren()
    const ticks=Math.min(5,Math.max(2,Math.floor(span)))
    for(let i=0;i<=ticks;i++){
      const tick=document.createElement('span')
      tick.textContent=clock(scope.start+i*span/ticks+1e-7)
      tick.style.left=100*i/ticks+'%'
      axis.append(tick)
    }
  }
  function update(time){
    el('ground-master').checked=groundMaster.checked
    for(const {toggle,source} of rows){
      toggle.disabled=source.disabled;toggle.checked=source.checked
    }
    let count=0
    for(const {bar,start,end} of active){
      const on=time>=start&&time<end
      if(on)count++
      if(bar.classList.contains('on')!==on)bar.classList.toggle('on',on)
    }
    text('ground-total','同屏 '+count+' / '+total)
    const ratio=Math.max(0,Math.min(1,(time-scope.start)/(scope.end-scope.start)))
    cursor.style.left='calc(var(--lane-label) + (100% - var(--lane-label)) * '+ratio+')'
  }
  function locate(ev){
    if(!rows.length)return
    const b=rows[0].track.getBoundingClientRect()
    if(ev.clientX<b.left&&!timeline.hasPointerCapture(ev.pointerId))return
    const ratio=Math.max(0,Math.min(1,(ev.clientX-b.left)/b.width))
    const time=scope.start+ratio*(scope.end-scope.start)
    tip.hidden=false
    tip.textContent=ev.target.dataset.info||time.toFixed(2)+' 秒'
    if(timeline.hasPointerCapture(ev.pointerId))seekFlow(time)
  }
  timeline.onpointerdown=ev=>{
    if(ev.button!==0||ev.target.closest('label'))return
    timeline.setPointerCapture(ev.pointerId);locate(ev)
  }
  timeline.onpointermove=locate
  timeline.onpointerleave=timeline.onlostpointercapture=()=>{tip.hidden=true}
  return {change,update}
}
