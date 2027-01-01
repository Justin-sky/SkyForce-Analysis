/* Shared deterministic timeline. Events keep their emitting unit and shot time,
   so switching a route or scrubbing backwards never integrates stale positions. */
function makeStageFire({stage,cfg,waves,ground,early,emp,fleet,scene,screen,jump,selection,groundVisible}){

  const el=k=>document.getElementById(k),rad=Math.PI/180,tau=Math.PI*2
  const inside=p=>p&&p[0]>=0&&p[0]<=640&&p[1]>=0&&p[1]<=360
  const pixels=p=>p&&[640*p[0],360*p[1]]
  const scale=360/(2*11.568911*Math.tan(17.5*rad))*cfg.mult*.75
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
  const point=(p,a,r)=>[p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r]
  let target=null,time=0,drag=false,onFrame=null
  // Weapons query the player's position at launch, or at each 60 Hz
  // guidance step. Rewinding uses the very same track as forward playback.
  const origin=[320,297]
  let flight=[],stepSeconds=.08
  function startFlight(dt){
    stepSeconds=dt
    flight=[origin]
  }
  function player(t){
    if(target)return target
    if(emp)return aim(t)
    const u=Math.max(0,t/stepSeconds),i=Math.floor(u)
    const a=flight[i],b=flight[i+1]
    if(!b)return flight.at(-1)||origin
    return [a[0]+(b[0]-a[0])*(u-i),a[1]+(b[1]-a[1])*(u-i)]
  }
  function setAutomatic(on){
    target=on?null:player(time)
    stagePlayer.render(time)
  }
  const angle=(p,t)=>{const q=player(t);return Math.atan2(q[1]-p[1],q[0]-p[0])}
  function pos(q,i,t,g){
    if(g){
      if(emp)return proj(q.piv,t)
      if(scene)return pixels(positions(q,t)[0]?.[0])
      return pixels(fleet?groundAt(q,t):groundPos(q,t))
    }
    if(scene){
      const route=pathAt(q,i),u=t-q.time-i*q.interval
      return hit(route.win,u)?pixels(loc(route,u)):null
    }
    if(fleet)return pixels(atW(q,i,t))
    const age=t-q.time-i*q.interval,du=stage==='01'?dur[q.n-1]:q.du
    if(age<0||age>(stage==='01'||stage==='02'?life(q):du))return null
    const f=Math.min(1,age/du)*(q.uv.length-1),j=Math.min(q.uv.length-2,Math.floor(f))
    return pixels(q.uv[j].map((v,k)=>v+(q.uv[j+1][k]-v)*(f-j)))
  }
  const empSource=emp&&ground.find(q=>q.key==='emp')
  const buckets=new Map(),examples=new Map()
  function remember(label,e,at,priority=0){
    const old=examples.get(label)
    if(!old||old.priority<priority)examples.set(label,{index:e.m.index,time:+at.toFixed(2),priority,death:e.m.mode==='death'})
  }
  function schedule(e){
    const p=e.at(e.t)
    if(!inside(p)&&!e.poolAt)return
    const w=e.w
    const life=w.type==='beam'?w.time:w.ttl>0?Math.min(22,w.ttl):Math.min(24,745/(scale*Math.max(.1,Math.min(w.v,w.end||w.v))))
    e.life=life
    for(let j=Math.floor(e.t-(e.warn||0));j<=Math.floor(e.t+life);j++){
      if(!buckets.has(j))buckets.set(j,[])
      buckets.get(j).push(e)
    }
    if(e.round||e.slot)return
    let name=e.m.mode==='death'?'击毁反击':e.m.mode==='pool'?'导弹池':e.m.mode==='drone'?'无人机激光':
      w.type==='beam'?(w.script==='Flamer'?'火焰':e.m.mode==='snow'?'雪人激光':e.g?'地面激光':'机载激光'):
      w.type==='rocket'?'导弹':w.count>=3?(w.spin||w.sweep?'旋转弹幕':'环射'):w.count===2?'双联炮':w.rounds>1?'连射':'点射'
    const dt=w.type==='beam'?Math.min(.27,w.time*.4):Math.min(life*.3,.58,120/(scale*Math.max(w.v,1)))
    const score=e.poolAt?1:Math.min(p[0],640-p[0],p[1],360-p[1])
    remember(name,e,e.t+(e.poolAt?.52:dt),score)
    if(e.boss)remember('首领火力',e,e.t+dt,score)
    if(e.q.train)remember('列车炮',e,e.t+dt,score)
  }
  function beam(base,t,seconds,warn,dir,dx=0){
    schedule({...base,t,w:{type:'beam',time:seconds},warn,dir,dx})
  }
  for(const m of cfg.mounts){
    if(['later','event','dummy'].includes(m.mode))continue
    const g=m.index<0,q=g?ground[-m.index-1]:waves[m.index]
    const boss=!g&&(q.kind==='boss'||q.e?.startsWith('Boss_'))
    const w=fireProfiles[m.name]
    for(let i=0;i<(g?1:q.num);i++){
      const at=t=>pos(q,i,t,g),base={m,w,g,q,i,at,boss}
      const start=g?q.enter??q.entry:q.time+i*q.interval
      const stop=g?q.leave??q.exit:scene?Math.max(...absWins(q,i).map(v=>v[1])):start+(['01','02'].includes(stage)?life(q):q.du)
      const first=g?start:scene?winStart(q,i):q.entry+i*q.interval
      if(m.mode==='drone'){
        for(const [k,t] of [q.burn,q.burn2].entries())for(const side of [-1,1])beam(base,t,.75,.3,Math.PI/2+side*(k?.78:.35))
        continue
      }
      if(m.mode==='snow'){
        for(let t=start+.75;t<stop;t+=60/m.rpm+1.75)beam(base,t,1,.75,null)
        continue
      }
      if(m.mode==='pool'){
        const pool=pools.find(p=>p.id===q.id)
        pool.slots.forEach(([x,y,z],j)=>{
          const t=pool.gate+w.gap*(j+1),cz=introz(t)-3.132553
          const dx=x*11.568911/(11.568911-y),dz=z-y/(11.568911-y)*(cz-z)
          // The hatch is offscreen. Preserve the launch until the missile crosses the top edge.
          const poolAt=age=>pixels(groundAt({x:dx,y:0,z:dz-w.end*cfg.mult*age},t+age))
          schedule({...base,t,at:()=>poolAt(0),poolAt,dir:Math.PI/2,round:j})
        })
        continue
      }
      if(emp&&q.key==='emp'){remember('EMP',base,6.4);continue}
      const death=m.mode==='death'
      const spacing=60/(m.rpm||1)
      const laser=w.type==='beam'
      const duration=w.time||1
      let begin=start+(laser?0:spacing)+m.delay
      if(emp)begin=start+.18
      if(boss)begin=first+Math.min(spacing,1.5)
      if(boss&&stage==='01')begin=start+(w.rounds===3?10.65:7.617+spacing)
      if(boss&&stage==='02')begin=start+5.45+(laser?.9:w.count===14?15:spacing)
      if(death)begin=(first+stop)/2
      const cd=spacing+(laser?duration:0)+(boss&&stage==='02'&&laser?.9:0)
      if(!Number.isFinite(begin+stop)||!Number.isFinite(cd))continue
      for(let t=begin,k=1;t<stop;t+=cd+(m.clip&&k%m.clip===0?(w.script==='Sikacz'?m.reload:Math.max(0,m.reload-cd)):0),k++){
        for(let slot=0;slot<m.copies;slot++){
          const lane=slot-(m.copies-1)/2
          let dx=lane*(boss?30:6),dir=null,fan=0
          if(boss&&stage==='01'&&w.rounds===3){dx=[-58,-32,32,58][slot];dir=Math.PI/2}
          if(boss&&stage==='02')dx=lane*(laser?42:102)
          if(!g&&!boss&&m.copies>1)fan=lane*(m.copies>=5?11:16)*rad
          if(laser)dir=Math.PI/2
          if(g){
            const fixed=laser||/Tower1_45|_static|Laser|TowerEXP6_x3/.test(q.name)||q.key==='diag'||q.type==='long'
            if(fixed)dir=((q.ang??q.angle??(q.name==='TowerLaserHorizontal'?(q.x>0?-90:90):q.x>0?-135:135))-90)*rad
            if(w.script==='Flamer')dir=null
          }
          if(!g&&/Missile_L[12]$|stage1easy/.test(m.name))dir=Math.PI/2
          const event={...base,t,slot,dx,dir,fan}
          if(laser)schedule({...event,w:{...w,time:duration},warn:boss&&stage==='02'?.9:.45})
          else for(let j=0;j<w.rounds;j++){
            const when=t+j*w.gap
            if(when<stop)schedule({...event,t:when,round:j})
          }
        }
        if(death||(boss&&stage==='02'&&w.count===14))break
      }
    }
  }
  if(stage==='00'){
    const q=waves.at(-1),m={index:waves.length-1}
    beam({q,m,at:t=>pos(q,0,t,false),boss:true},q.time+24,.65,.5,null)
  }
  // Keep the hand-picked comparisons from the first two stages.
  const highlights={
    '01':[['双联炮',12,56.3],['悬停导弹',19,94.5],['交叉导弹',26,128],['首领五炮',32,156.3]],
    '02':[['横向激光',11,37.1],['斜射炮阵',26,93],['激光机',31,112],['交叉导弹',45,196],['首领双束',47,232.7],['环射',47,243]]
  }[stage]
  if(highlights){
    examples.clear()
    for(const [label,n,t] of highlights)examples.set(label,{index:n-1,time:t})
  }
  for(const [label,item] of examples){
    const b=document.createElement('button')
    b.textContent=label;b.title=item.time+' 秒'
    b.onclick=()=>jump(item.index,item.time,item.death)
    el('fireDemos').append(b)
  }
  function bearing(e,p,t){
    if(e.dir==null)return angle(p,e.t)+(e.fan||0)
    if(stage==='09'&&e.w.type==='beam'){
      if(e.g)return e.dir+50*t*rad
      if([21,22].includes(e.q.n)){
        const a=laserAngles[seq[e.q.n]||0]
        return (90-a[clamp(Math.round((t-e.q.time)/e.q.du*(a.length-1)),0,a.length-1)])*rad
      }
    }
    if(e.w.script==='Bicz')return e.dir+.65*Math.sin((t-e.t)*5)
    return e.dir+(e.fan||0)
  }
  function curve(w,r){
    if(!w.curve?.length)return 0
    const t=r/w.rounds,k=w.curve.findIndex(x=>x[0]>=t)
    if(k<=0)return w.curve[k===0?0:w.curve.length-1][1]
    const [a,v]=w.curve[k-1],[b,u]=w.curve[k]
    return v+(u-v)*(t-a)/(b-a)
  }
  function rocket(e,p,a,age,probe,cache,ammo){
    const w=e.w,dt=1/60
    let v=w.v,turn=0,tail=[]
    const n=Math.floor(age*60)
    // Analysis visits frames in order. Continue the same 60 Hz integrator.
    const prev=cache?.get(e)
    if(prev)({p,a,v,turn}=prev)
    for(let j=prev?.n||0;j<=n;j++){
      if(!probe&&j>=n-14&&j%2===0)tail.push(p.join(','))
      if(j===n)break
      if(w.crazy)a+=w.turn*rad*Math.sin(124*e.t+e.round*6.1)
      else if(j*dt<w.track&&w.limit){
        const d=angle(p,e.t+j*dt)-a
        a+=clamp(Math.atan2(Math.sin(d),Math.cos(d)),-turn,turn)
        turn=Math.min(w.limit*.75*rad,turn+w.turn*.75*dt*rad)
      }
      if(w.acc>1&&v<w.end)v=Math.min(w.end,v*(1+w.acc**30*dt))
      else if(w.acc<1&&v>w.end)v=Math.max(w.end,v*(1-w.acc**30*dt))
      p=point(p,a,v*dt*scale)
    }
    cache?.set(e,{n,p,a,v,turn})
    if(!inside(p))return ''
    if(probe){probe('rocket',p,null,Math.cos(a)*v*scale,Math.sin(a)*v*scale);return ''}
    ammo.push(['rocket',p,a])
    return '<polyline points="'+tail.join(' ')+'" stroke="#ff9a4b" stroke-width="3" opacity=".78" fill="none"/><g transform="translate('+p.join(' ')+') rotate('+a/rad+')"><path d="M-5 -3L-15 0L-5 3" fill="#ffe68c"/><path d="M10 0L2 -4H-4L-9 -7V7L-4 4H2Z" fill="#ff7957" stroke="#47182b"/><path d="M9 0L1 -3V3Z" fill="white"/></g>'
  }
  // A probe receives the same geometry as the SVG, before visual filters.
  function trace(t,probe,cache){
    const visible=!probe&&{shot:el('shots').checked,beam:el('beams').checked,rocket:el('rockets').checked}
    const other=probe||el(scene?'showOthers':stage==='01'?'others':'other').checked
    const selected=probe?null:selection?selection():scene?[sel]:emp?[current]:fleet?group():order().map(n=>waves[n-1])
    const ammo=probe?null:[]
    let h='',shots='',tail='',bullets=0,lasers=0,missiles=0
    for(const e of buckets.get(Math.floor(t))||[]){
      const w=e.w,age=t-e.t
      if(age<-(e.warn||0)||age>=e.life||(!probe&&!visible[w.type]))continue
      if(e.m.mode==='death'&&(probe||!el('counter').checked))continue
      if(!probe&&e.g&&!groundVisible(e.q))continue
      if((!e.g||emp)&&!other&&!selected.includes(e.q))continue
      if(e.poolAt){
        const pt=e.poolAt(age)
        if(inside(pt)){
          const prev=e.poolAt(Math.max(0,age-.055))||pt
          if(probe){probe('rocket',pt,null,(pt[0]-prev[0])/.055,(pt[1]-prev[1])/.055);continue}
          ammo.push(['rocket',pt,Math.PI/2])
          tail+='<path d="M'+prev.join(' ')+'L'+pt.join(' ')+'" stroke="#ffad55" stroke-width="4"/><path transform="translate('+pt.join(' ')+')" d="M0 10L-5 -6H5Z" fill="#ff8159" stroke="#fff4ce" stroke-width="1.5"/>'
          missiles++
        }
        continue
      }
      const p=e.at(w.type==='beam'?t:e.t)
      if(!inside(p))continue
      p[0]+=e.dx||0
      const a=bearing(e,p,t)
      if(w.type==='beam'){
        if(e.g&&t>=(e.q.leave??e.q.exit))continue
        const flame=w.script==='Flamer',end=point(p,a,flame?160:800)
        if(probe){probe(age<0?'warning':'beam',p,end);continue}
        ammo.push([age<0?'warning':'beam',p,end])
        const d='M'+p.join(' ')+'L'+end.join(' ')
        if(age<0)h+='<path d="'+d+'" stroke="#ff95a5" stroke-width="2.5" stroke-dasharray="6 6"/>'
        else{
          lasers++
          h+='<g stroke-linecap="round"><path d="'+d+'" stroke="'+(flame?'#54baff':'#ff2470')+'" opacity=".35" stroke-width="'+(flame?25:16)+'"/><path d="'+d+'" stroke="'+(flame?'#76e5ff':'#ff5579')+'" stroke-width="8"/><path d="'+d+'" stroke="#fff6ee" stroke-width="2.6"/></g>'
        }
      }else if(w.type==='rocket'){
        const mark=rocket(e,p,a,age,probe,cache,ammo)
        if(mark){missiles++;tail+=mark}
      }else{
        const ramp=w.ramp>0?Math.min(age,w.ramp):0
        const distance=scale*(w.v*age+(w.end-w.v)*(ramp?age-ramp+ramp*ramp/(2*w.ramp):0))
        const ring=w.script.startsWith('Prysznic')
        const origin=ring?((e.q.ang||0)-90+e.round*w.spin+(w.sweep?90+w.sweep*curve(w,e.round):0))*rad:a+w.spread*.5*rad*Math.sin(e.t*157+e.round*46)
        for(let j=0;j<w.count;j++){
          const from=ring?p:point(p,a+Math.PI/2,(j-(w.count-1)/2)*2*w.offset*scale)
          const theta=origin+(ring?tau*j/w.count:0),dest=point(from,theta,distance)
          if(!inside(dest))continue
          if(probe){
            const speed=scale*(w.v+(ramp?(w.end-w.v)*ramp/w.ramp:0))
            probe('shot',dest,null,speed*Math.cos(theta),speed*Math.sin(theta))
            continue
          }
          ammo.push(['shot',dest])
          bullets++
          shots+='M'+dest[0].toFixed(1)+' '+dest[1].toFixed(1)+'h.01'
        }
      }
    }
    if(probe)return
    if(empSource&&groundVisible(empSource)&&visible.rocket&&el('card').checked&&t>=5.85&&Math.floor((t-5.85)*60)<empTrace.length){
      missiles++
      ammo.push(['rocket',proj(empTrace[Math.floor((t-5.85)*60)],t),Math.PI/2])
    }
    if(scene&&visible.beam)lasers+=ground.filter(q=>q.cat==='L'&&groundVisible(q)&&hit(q.win,t)).length
    if(shots)h+='<g stroke-linecap="round"><path d="'+shots+'" stroke="#5e1d28" stroke-width="10"/><path d="'+shots+'" stroke="#ff6a41" stroke-width="8"/><path d="'+shots+'" stroke="#fff3a2" stroke-width="4"/></g>'
    if(el('showTarget').checked)tail+='<g transform="translate('+player(t).join(' ')+')" fill="#092535" stroke="white" stroke-width="2"><circle r="9"/><path d="M0 -15V-6M0 6V15M-15 0H-6M6 0H15"/><circle r="2" fill="white"/></g>'
    onFrame?.(t,ammo,selected,other)
    return {markup:h+tail,bullets,lasers,missiles}
  }
  function draw(t){
    time=t
    const svg=screen()
    if(!svg)return
    let layer=svg.querySelector('#ammo')
    if(!layer){
      layer=document.createElementNS('http://www.w3.org/2000/svg','g')
      layer.id='ammo';svg.append(layer)
    }
    if(scene)layer.setAttribute('transform','scale(1.25)')
    layer.style.pointerEvents='none'
    const {markup,bullets,lasers,missiles}=trace(t)
    layer.innerHTML=markup
    el('ammoCount').textContent='子弹 '+bullets+'　光束 '+lasers+'　导弹 '+missiles
  }
  function bindTarget(surface){
    function move(ev){
      const b=(surface.tagName==='CANVAS'?surface:screen()).getBoundingClientRect()
      target=[clamp((ev.clientX-b.left)*640/b.width,14,626),clamp((ev.clientY-b.top)*360/b.height,14,346)]
      draw(time)
    }
    surface.addEventListener('pointerdown',ev=>{
      if(!el('showTarget').checked||ev.button!==0||ev.target.closest('[data-mark],[data-ref]'))return
      surface.setPointerCapture(ev.pointerId);drag=true;move(ev)
    })
    surface.addEventListener('pointermove',ev=>{if(drag&&surface.hasPointerCapture(ev.pointerId))move(ev)})
    surface.addEventListener('lostpointercapture',()=>{drag=false;stagePlayer.render(time)})
  }
  bindTarget(scene?screen():el('map'))
  el('resetAim').onclick=()=>setAutomatic(true)
  for(const key of ['shots','rockets','beams','showTarget','counter']){
    if(el(key))el(key).onchange=()=>{if(scene)seek(time);else if(emp)step();else draw(time)}
  }
  return {
    draw,pos,inside,player,trace,bindTarget,startFlight,setAutomatic,
    nextPosition(p){flight.push(p)},
    set onFrame(callback){onFrame=callback},
    get automatic(){return !target},
    get aimKey(){return String(target)}
  }
}
