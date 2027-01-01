'use strict'
/* Whole-stage analysis. All coordinates use the player's 640 × 360 projection. */
function makeStageFlow({stage,fire,cfg,duration,waves,ground,groundType,layers,layerNames,groundMaster,groundVisible,emp,scene,seekFlow,pause,phases,routeKey}){
  const dt=.08,cols=32,rows=18,size=cols*rows,cell=20
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
  const pad=n=>String(n).padStart(2,'0')
  const clock=t=>Math.floor(t/60)+':'+pad(Math.floor(t%60))
  const level=p=>p<30?'低压':p>70?'高压':'适压'
  const id=k=>document.getElementById(k)
  const ends=(a)=>a.map(([start,label],i)=>({start:i?start:0,end:a[i+1]?.[0]??duration,label}))
  const sections=ends(phases),all={start:0,end:duration,label:'整关'}
  const guns=ground.filter(q=>['G','M','T','D','A','R','L'].includes(groundType(q))||(!emp&&groundType(q)==='S'))
  const armed=new Set(cfg.mounts.filter(m=>!['death','later','event','dummy'].includes(m.mode))
    .map(m=>m.index<0?ground[-m.index-1]:waves[m.index]))
  const activeAt=(list,t)=>list.findLast(x=>x.start<=t&&t<x.end)
  function waveWindows(){
    return (emp?guns:waves).map(q=>{
      const start=emp?q.entry:q.time
      const end=stage==='01'?(q.estimate?q.last+life(q):Number(q.endwin.split('–').at(-1))):
        stage==='02'&&q.estimate?q.last+life(q):q.exit
      const tag=(emp?'T':'W')+pad(q.n)
      return {q,start,end:Math.min(duration,end),tag,label:tag+' · '+(q.short||q.unit)}
    }).filter(w=>w.end>w.start).sort((a,b)=>a.start-b.start)
  }

  // Store the maximum proximity at each cell centre, not a hit probability.
  function stamp(map,[x,y],r){
    const left=Math.max(0,Math.floor((x-r)/cell)),right=Math.min(cols-1,Math.floor((x+r)/cell))
    const top=Math.max(0,Math.floor((y-r)/cell)),bottom=Math.min(rows-1,Math.floor((y+r)/cell))
    for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
      const d2=((i+.5)*cell-x)**2+((j+.5)*cell-y)**2
      const k=j*cols+i
      map[k]=Math.max(map[k],Math.round(255*(1-d2/(r*r))))
    }
  }
  // Walk forward once. Each firing event sees only positions already reached.
  // Estimate the closest approach of projectiles over the next 400 ms.
  const directions=[[0,0],...Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)])]
  const speed=185,lookAhead=.4
  function steer(f,prev,goal,shots,warning){
    const [x,y]=f.point,dx0=prev?.dx||0,dy0=prev?.dy||0
    const gx=goal?clamp(goal[0],34,606):320,gy=goal?clamp(goal[1]+135,253,311):297
    const at=(u,v)=>Math.floor(v/cell)*cols+Math.floor(u/cell)
    let best=Infinity
    for(const [u,v] of directions){
      // Modest inertia softens changes of course and keeps the nose from jittering.
      const dx=dx0*.28+u*speed*dt*.72,dy=dy0*.28+v*speed*dt*.72
      const ax=x+dx,ay=y+dy
      if(ax<20||ax>620||ay<161||ay>335)continue
      const bx=clamp(ax+2*dx,20,620),by=clamp(ay+2*dy,161,335)
      const a=at(ax,ay),b=at(bx,by)
      let danger=(f.map[a]*6+f.map[b]*3)/255
      if(warning)danger+=(warning[a]*3+warning[b]*2)/255
      for(const [rx,ry,vx,vy,r] of shots){
        const wx=vx-dx/dt,wy=vy-dy/dt
        const t=clamp(-(rx*wx+ry*wy)/(wx*wx+wy*wy+.001),.04,lookAhead)
        const dist2=(rx+wx*t)**2+(ry+wy*t)**2
        if(dist2<r*r)danger+=8*(1-dist2/(r*r))*(1-t)
      }
      const travel=Math.abs(gx-ax)/51+Math.abs(gy-ay)/82
      const reversal=((dx-dx0)**2+(dy-dy0)**2)/2300
      const cost=danger+travel+reversal+(ax<38||ax>602?.33:0)
      if(cost<best){
        best=cost;f.dx=dx;f.dy=dy
        f.action=danger>.35||Math.abs(ay-gy)>28||dx*(gx-x)<-60?'避让':goal?'追踪':Math.abs(x-320)>16?'回中':'巡航'
      }
    }
    // At an edge, residual velocity can point outside the play field.
    f.dx=f.dx||0;f.dy=f.dy||0
    fire.nextPosition([x+f.dx,y+f.dy])
  }

  function sample(t,cache,prev){
    const f={t,map:new Uint8Array(size),point:fire.player(t),units:0,ground:0,armed:0,boss:0,shot:0,rocket:0,beam:0}
    const shots=[],auto=fire.automatic&&!emp
    const [x,y]=f.point
    let goal=null,priority=Infinity,warning=null
    function consider(p,armed,boss){
      if(!auto||p[1]>y-12)return
      const cost=Math.abs(p[0]-x)+.14*(y-p[1])+(armed?0:54)-(boss?44:0)
      if(cost<priority){priority=cost;goal=p}
    }
    function mark(kind,p,end,vx=0,vy=0){
      if(kind!=='warning')f[kind]++
      if(!end){
        const r=kind==='shot'?22:30
        stamp(f.map,p,r)
        if(auto&&Math.abs(p[0]-x)<(Math.abs(vx)+speed)*lookAhead+r&&Math.abs(p[1]-y)<(Math.abs(vy)+speed)*lookAhead+r)
          shots.push([p[0]-x,p[1]-y,vx,vy,r+4])
        return
      }
      const dx=end[0]-p[0],dy=end[1]-p[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/10))
      const map=kind==='warning'?(warning??=new Uint8Array(size)):f.map
      for(let i=0;i<=n;i++)stamp(map,[p[0]+i*dx/n,p[1]+i*dy/n],25)
    }
    for(const {q,start,end} of windows){
      if(emp||t<start||t>end)continue
      const boss=q.kind==='boss'||q.e?.startsWith('Boss_')
      for(let i=0;i<q.num;i++){
        const p=fire.pos(q,i,t,false)
        if(!fire.inside(p))continue
        f.units++
        if(armed.has(q))f.armed++
        if(boss)f.boss++
        consider(p,armed.has(q),boss)
        stamp(f.map,p,boss?64:30)
      }
    }
    for(const q of guns){
      if(t<(q.enter??q.entry)||t>(q.leave??q.exit))continue
      if(q.cat==='L'&&stage==='14'){
        if(hit(q.win,t))mark('beam',...laserSegment(q,t).map(([x,y])=>[640*x,360*y]))
        continue
      }
      const p=fire.pos(q,0,t,true)
      if(!fire.inside(p))continue
      f.ground++
      if(armed.has(q)&&q.key!=='emp'){f.armed++;consider(p,true,false)}
      stamp(f.map,p,26)
    }
    fire.trace(t,mark,cache)
    if(emp&&id('card').checked&&t>=5.85){
      const v=empTrace[Math.floor((t-5.85)*60)]
      if(v&&fire.inside(proj(v,t)))mark('rocket',proj(v,t))
    }
    if(auto)steer(f,prev,goal,shots,warning)
    else f.action=fire.automatic?'按航线':'手动'
    let clear=0
    for(const value of f.map)if(value<64)clear++
    f.safe=clear/size
    const near=(f.map[Math.floor(y/cell)*cols+Math.floor(x/cell)]||0)/255
    const drive=prev?Math.min(1,Math.hypot(x-prev.point[0],y-prev.point[1])/(speed*dt)):0
    const density=(f.units+f.ground?13:0)+Math.min(18,f.units*1.9+f.ground*2+f.boss*3)
    const firepower=Math.min(19,f.armed*4.2)+Math.min(26,f.shot*1.15+f.rocket*2+f.beam*5)
    const dodge=(1-f.safe)*55+near*18+drive*5
    const raw=Math.min(100,density+firepower+dodge)
    f.value=(prev?.value||0)*.76+.24*raw
    f.pressure=Math.round(f.value)
    f.driver=raw<1?'暂无威胁':firepower>=Math.max(density,dodge)?'火力密集':density>=dodge?'单位集中':'避让空间受限'
    return f
  }
  function stats(range){
    const first=Math.ceil(range.start/dt-1e-7),last=Math.min(frames.length-1,Math.floor(range.end/dt+1e-7))
    let peak=frames[first],sum=0,fit=0,high=0,run=0,longest=0
    const map=new Float32Array(size)
    for(let i=first;i<=last;i++){
      const f=frames[i]
      if(f.value>peak.value)peak=f
      sum+=f.pressure
      if(f.pressure>70){high++;run++}
      else{run=0;if(f.pressure>=30)fit++}
      longest=Math.max(longest,run)
      for(let k=0;k<size;k++)map[k]+=f.map[k]
    }
    const count=last-first+1
    for(let k=0;k<size;k++)map[k]=255*Math.sqrt(map[k]/(count*255))
    return {peak,mean:Math.round(sum/count),fit:Math.round(100*fit/count),high:Math.round(100*high/count),longest:(longest*dt).toFixed(1),map}
  }
  function summary(r){return r.stats??=stats(r)}
  function detectPeaks(){
    const found=[]
    for(let i=1;i<frames.length-1;i++){
      const f=frames[i]
      if(f.pressure>70&&f.value>frames[i-1].value&&f.value>=frames[i+1].value)found.push(f)
    }
    const peaks=[]
    for(const f of found.sort((a,b)=>b.value-a.value)){
      if(peaks.every(p=>Math.abs(f.t-p.t)>=4))peaks.push(f)
    }
    return peaks
  }
  const root=document.createElement('section')
  root.id='stage-flow'
  root.setAttribute('aria-label','动态回放与心流分析')
  root.innerHTML=`
    <div class="sf-board">
      <div class="sf-deck">
        <div class="sf-row sf-deck-top">
          <h2><span class="sf-badge">${stage==='00'?'序章':stage[0]==='T'?stage:'第 '+stage+' 关'}</span> 动态回放</h2>
          <span id="sf-action"></span>
          <button id="sf-watch">编队路线与详情 ↓</button>
        </div>
        <div id="sf-field">
          <canvas id="sf-replay" width="1280" height="720" tabindex="0" aria-label="16 比 9 动态回放，拖动飞机切到手动定位，空格播放"></canvas>
        </div>
        <div class="sf-transport">
          <div class="sf-row">
            <button id="sf-play" disabled>▶ 播放</button>
            <b id="sf-time"></b><span id="sf-interval"></span>
            <label><input type="checkbox" id="sf-loop">循环选区</label>
            <select id="sf-rate" aria-label="动态回放速度"></select>
          </div>
          <input id="sf-seek" type="range" aria-label="心流曲线定位（秒）" step=".01" disabled>

        </div>
        <div class="sf-row" id="sf-options">
          <label><input type="checkbox" id="sf-auto" checked>自动走位</label>
          <label><input type="checkbox" id="sf-trail" checked>轨迹</label>
          <div id="sf-switches"></div>
          <button id="sf-reset">恢复自动</button>
        </div>
        <div class="sf-brief">
            <div class="sf-row sf-group"><strong id="sf-wave"></strong><span id="sf-phase"></span></div>
            <div id="sf-live"></div>
            <div id="sf-observation"></div>
        </div>
      </div>
      <div id="sf-wait" role="status">正在采样全关编队与火力…</div>
      <div id="sf-content" hidden>
        <div class="sf-card sf-status">
          <div class="sf-pressure">
            <div class="sf-row sf-status-top"><h2>模拟压力</h2><span id="sf-state"></span><span id="sf-driver"></span></div>
            <div class="sf-row sf-reading"><strong id="sf-score"></strong><div class="sf-meter"><i id="sf-fill"></i></div></div>
            <div class="sf-stat-head"><span id="sf-label"></span> · 压力统计</div>
            <div class="sf-metrics">
              <span>平均压力<b id="sf-mean"></b></span><span>适压占比<b id="sf-fit"></b></span>
              <span>高压占比<b id="sf-high"></b></span><span>最长高压<b id="sf-run"></b></span>
            </div>
          </div>
          <div class="sf-heat">
            <div class="sf-row"><b id="sf-heat-label">安全区热力图</b><select id="sf-mode" aria-label="热图范围">
              <option value="live">实时热图</option><option value="wave">本波累计</option>
              <option value="phase">本段累计</option><option value="all">整关累计</option>
            </select></div>
            <canvas id="sf-map" width="640" height="360" role="img" aria-label="模拟威胁分布和玩家航迹"></canvas>
            <div class="sf-row sf-scale"><span id="sf-safe"></span><i></i>危险<label><input type="checkbox" id="sf-path" checked>航迹</label></div>
          </div>
        </div>
        <div class="sf-card sf-ground">
          <div class="sf-row">
            <h2>地面单位出场图</h2>
            <span id="sf-ground-total"></span>
            <label><input id="sf-ground-master" type="checkbox">地面点位</label>
          </div>
          <div id="sf-ground-chart" aria-label="地面单位入镜时段，拖动定位"></div>
          <div id="sf-ground-axis"></div>
          <div id="sf-ground-tip" hidden></div>
        </div>
        <div class="sf-card sf-curve">
          <div class="sf-row sf-tools">
            <h2>心流曲线</h2><span class="sf-key">适压 30–70</span>
            <div class="sf-row sf-tabs" role="group" aria-label="曲线范围">
              <button data-scope="all" aria-pressed="true">整关</button>
              <button data-scope="wave" aria-pressed="false">本波</button>
              <button data-scope="phase" aria-pressed="false">当前阶段</button>
            </div>
            <label><input type="checkbox" id="sf-guides" checked>${emp?'炮位':'编队'}线</label>
            <label><input type="checkbox" id="sf-hot">高压区间</label>
          </div>
          <div id="sf-chart">
            <canvas id="sf-line" aria-label="模拟压力随时间变化，拖动定位"></canvas>
            <div id="sf-cursor"><i></i></div>
            <div id="sf-tip" hidden></div>
          </div>
          <div class="sf-row sf-peaks" id="sf-peaks"></div>
        </div>
      </div>
    </div>
    <div class="sf-row sf-foot">
      <span>16∶9 动态回放 · 拖动飞机可手动定位 · 空格播放</span>
      <span>色条为入镜时段，红点为高压峰 · 拖动图表定位</span>

    </div>
    <details><summary>回放图例、压力算法与模拟范围</summary>
      <p>动态回放、热力图和下方路线图共用 16∶9 场地坐标。图标用于区分单位类型，大小不代表实际碰撞范围。青色表示所选编队，蓝色表示其他编队，白色飞机为模拟玩家。地面图按点位的可见时间统计，关闭图层只隐藏回放内对应目标。</p>
        <p>每 0.08 秒取样。按现有路线、炮位与武器时序估算，包含同屏所有编队和地面威胁。隐藏图层不改变结果，调整准星或切换路线后重新计算。沿用下方火力模拟的限制，不计击毁示例、伤害和续战。压力是关卡节奏的参考值，未采集玩家的实际心流或受击记录。</p>
        <p>压力由同屏密度（最高 31）、武装单位和弹道（最高 45）、危险面积与模拟避让（最高 78）相加，封顶 100。每次保留上次压力的 76%，加入本次的 24%，四舍五入后分档。低于 30 为低压，超过 70 为高压。红点间隔至少 4 秒，保留附近较高的峰。</p>
        <p>热图划分为 32 × 18 格，按敌方单位、弹体和光束的距离着色，威胁强度低于四分之一的网格计入安全区。累计图显示时段内平均威胁的平方根。白线为玩家的模拟航迹。自动走位时，飞机优先对准前方的武装目标，预测未来 0.4 秒内的来弹，比较停留和八个移动方向的风险。追瞄武器使用发射时的位置，制导导弹在跟踪期持续修正。第 5 关沿下方选定的收星或救人航线飞行。拖动飞机会切到固定位置，选择“恢复自动”可重新模拟。${emp?'本波按炮位入镜到离场划分。':'本波按编队生成到离场划分，重叠时优先显示最近开始的一波。'}阶段按本页节奏分段，统计包含跨段留场的威胁。</p>
    </details>`
  const main=id('explorer').closest('main')
  main.classList.add('sf-page')
  main.prepend(root)
  // Initial deep links set the replay time during the stage's setup.
  if(!location.hash)root.scrollIntoView({block:'start',behavior:'instant'})
  const nav=document.querySelector('nav.jump')
  if(nav){
    const link=document.createElement('a')
    link.href='#stage-flow';link.textContent='动态回放与心流'
    nav.prepend(link)
  }
  const el=key=>id('sf-'+key)
  const text=(key,value)=>{const node=el(key);if(node.textContent!==String(value))node.textContent=value}
  const canvas=el('line'),map=el('map'),scrub=el('seek')
  const tabs=[...root.querySelectorAll('[data-scope]')]
  let windows,frames,peaks,scope=all,scopeName='all',wave,phase
  let time=0,playing=false,key=null,ready=false,serial=0,frame=null
  const intervals=ground.flatMap(q=>{
    const windows=scene?q.win:[[q.enter??q.entry,q.leave??q.exit]]
    return windows.map(([start,end])=>({q,kind:groundType(q),start,end}))
  }).sort((a,b)=>a.start-b.start)
  const sites=makeGroundChart({intervals,layers,layerNames,groundMaster,el,text,seekFlow,clock})
  makeStageReplay({stage,fire,waves,groundVisible,emp,el,intervals})
  const switches=[]
  for(const key of ['shots','beams','rockets','showTarget','counter']){
    const source=id(key)
    if(!source)continue
    const label=document.createElement('label'),toggle=document.createElement('input')
    toggle.type='checkbox';toggle.checked=source.checked
    toggle.onchange=()=>source.click()
    label.append(toggle,key==='showTarget'?'玩家飞机':source.parentNode.textContent.trim())
    el('switches').append(label)
    switches.push([source,toggle])
  }
  el('auto').onchange=()=>fire.setAutomatic(el('auto').checked)
  el('reset').onclick=()=>id('resetAim').click()
  el('trail').onchange=()=>fire.draw(time)
  el('rate').innerHTML=id('rate').innerHTML
  el('rate').onchange=()=>{id('rate').value=el('rate').value}
  id('rate').addEventListener('change',()=>{el('rate').value=id('rate').value})
  const frameAt=t=>frames[clamp(Math.round(t/dt),0,frames.length-1)]
  // Route boundaries have microseconds, playback inputs round to hundredths.
  const inView=t=>t>=scope.start-.0051&&t<=scope.end+.0051
  const ratio=t=>clamp((t-scope.start)/(scope.end-scope.start),0,1)
  const mapContext=map.getContext('2d')
  const colors=Array.from({length:256},(_,i)=>{
    const stops=[[16,111,101],[33,144,123],[231,168,65],[232,70,68]]
    const n=Math.min(2,Math.floor(i/85)),u=i/85-n
    return 'rgb('+stops[n].map((x,j)=>Math.round(x+(stops[n+1][j]-x)*u)).join(',')+')'
  })
  function paintMap(f){
    const mode=el('mode').value
    const range=mode==='all'?all:mode==='phase'?phase:mode==='wave'?wave:null
    const heat=range?summary(range).map:f.map
    const ctx=mapContext
    ctx.fillStyle='#0e625c';ctx.fillRect(0,0,640,360)
    for(let k=0;k<size;k++){
      ctx.fillStyle=colors[Math.round(heat[k])]
      ctx.fillRect(k%cols*cell,Math.floor(k/cols)*cell,cell-.6,cell-.6)
    }
    if(el('path').checked){
      const end=Math.round(f.t/dt)
      ctx.beginPath()
      for(let i=Math.max(0,end-21);i<=end;i++)ctx.lineTo(...frames[i].point)
      ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke()
      ctx.beginPath();ctx.arc(...fire.player(time),6,0,Math.PI*2)
      ctx.fillStyle='#14374b';ctx.fill();ctx.stroke()
    }
    text('heat-label',range?'累计热力图':'安全区热力图')
    text('safe','安全 '+Math.round(f.safe*100)+'%')
  }
  const right=10,top=20
  let left=90,height=102
  function plot(){
    const w=canvas.clientWidth,h=canvas.clientHeight,scale=window.devicePixelRatio||1
    if(!ready||w<100)return
    left=el('ground-chart').querySelector('.sf-track')?.offsetLeft||34
    height=h-top-22
    el('cursor').style.height=height+'px'
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
    const ctx=canvas.getContext('2d'),span=w-left-right
    ctx.scale(scale,scale)
    const X=t=>left+ratio(t)*span,Y=p=>top+height*(1-p/100)
    const line=(x,y,x1,y1,color,width=1)=>{
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1)
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
    }
    for(const [lo,hi,color] of [[0,30,'#edf5fa'],[30,70,'#def5ee'],[70,100,'#fff0e9']]){
      ctx.fillStyle=color;ctx.fillRect(left,Y(hi),span,Y(lo)-Y(hi))
    }
    ctx.font='12px Consolas, monospace';ctx.textAlign='right';ctx.fillStyle='#53717e'
    for(const p of [0,30,70,100])ctx.fillText(p,left-7,Y(p)+4)
    if(el('guides').checked){
      let prev=-100
      for(const item of windows){
        if(!inView(item.start))continue
        const x=X(item.start)
        line(x,top,x,Y(0),'#234b6230')
        if(x-prev>=47&&x<w-22){ctx.textAlign='center';ctx.fillText(item.tag,x,15);prev=x}
      }
    }
    const ticks=Math.min(5,Math.max(2,Math.floor(scope.end-scope.start)))
    for(let i=0;i<=ticks;i++){
      const t=scope.start+(scope.end-scope.start)*i/ticks
      ctx.textAlign=i===0?'left':i===ticks?'right':'center'
      ctx.fillText(clock(t+1e-7),X(t),Y(0)+19)
    }
    const hot=el('hot').checked
    const first=Math.floor(scope.start/dt),last=Math.min(frames.length-1,Math.ceil(scope.end/dt))
    ctx.beginPath()
    for(let i=first;i<=last;i++){
      const f=frames[i]
      if(hot&&f.pressure>70){
        ctx.fillStyle='#e966472b';ctx.fillRect(X(f.t),top,X(f.t+dt)-X(f.t),height)
      }
      ctx.lineTo(X(f.t),Y(f.value))
    }
    ctx.strokeStyle='#078374';ctx.lineWidth=1.7;ctx.lineJoin='round';ctx.stroke()
    for(const f of peaks){
      if(!inView(f.t))continue
      ctx.beginPath();ctx.arc(X(f.t),Y(f.value),3.8,0,Math.PI*2)
      ctx.fillStyle='#df5051';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.2;ctx.stroke()
    }
    moveCursor()
  }
  function moveCursor(){
    el('cursor').style.left=(left+ratio(time)*(canvas.clientWidth-left-right))+'px'
    el('cursor').firstElementChild.style.top=(height*(1-frame.value/100))+'px'
  }
  function changeScope(name,next){
    scopeName=name;scope=next
    sites.change(scope)
    for(const button of tabs)button.setAttribute('aria-pressed',button.dataset.scope===name)
    scrub.min=scope.start;scrub.max=scope.end;scrub.value=time
    const s=summary(scope)
    text('label',scope.label)
    text('interval',clock(scope.start)+' – '+clock(scope.end))
    text('mean',s.mean);text('fit',s.fit+'%');text('high',s.high+'%');text('run',s.longest+' 秒')
    el('peaks').replaceChildren('峰值定位')
    const items=[s.peak,...peaks.filter(f=>inView(f.t)&&Math.abs(f.t-s.peak.t)>=4).slice(0,2)]
    for(const f of items){
      const button=document.createElement('button')
      button.textContent=clock(f.t)+' · '+f.pressure
      button.title=f.t.toFixed(2)+' 秒，模拟压力 '+f.pressure
      button.onclick=()=>seekFlow(f.t)
      el('peaks').append(button)
    }
    plot()
  }
  function update(force=false){
    const f=frameAt(time)
    sites.update(time)
    scrub.value=time
    text('time',time.toFixed(2)+' 秒')
    wave=scopeName==='wave'&&inView(time)?scope:activeAt(windows,time)
    phase=scopeName==='phase'&&inView(time)?scope:activeAt(sections,time)||sections.at(-1)
    if(!inView(time)&&scope!==all)changeScope('all',all)
    el('mode').querySelector('[value=wave]').disabled=tabs[1].disabled=!wave
    if(!wave&&el('mode').value==='wave')el('mode').value='live'
    text('phase','第 '+(sections.indexOf(phase)+1)+' 段 · '+phase.label)
    text('wave',wave?wave.label:(emp?'炮位间隔':'编队间隔'))
    const changed=frame!==f
    frame=f
    moveCursor()
    if(!force&&!changed){if(el('path').checked)paintMap(f);return}
    const p=f.pressure,tag=level(p)
    id('flow-now').textContent='模拟压力 '+p+' · '+tag
    text('score',p);text('state',tag)
    root.style.setProperty('--sf-level',p>70?'#d2473f':p>=30?'#097f70':'#3373ac')
    el('fill').style.width=p+'%'
    text('driver',f.driver)
    text('action',fire.automatic?'自动 · '+(f.action||'避让'):'手动定位')
    const part=wave||phase,review=summary(part)
    text('observation',(wave?'本波':'本段')+' '+part.start.toFixed(2)+'–'+part.end.toFixed(2)+' 秒，峰压 '+review.peak.pressure+
      '（'+review.peak.t.toFixed(2)+' 秒），适压占比 '+review.fit+'%。')
    text('live','编队单位 '+f.units+' · 场景威胁 '+f.ground+' · 子弹 '+f.shot+' · 光束 '+f.beam+' · 导弹 '+f.rocket)
    paintMap(f)
  }
  function compute(){
    const run=++serial,cache=new Map()
    scrub.disabled=el('play').disabled=true
    ready=false;windows=waveWindows();frames=[];frame=null
    fire.startFlight(dt)
    el('wait').hidden=false;el('content').hidden=true;el('mode').disabled=true
    id('flow-now').textContent='计算模拟压力…'
    function batch(){
      if(run!==serial)return
      const start=performance.now()
      do{
        const t=frames.length*dt
        if(t>duration)break
        frames.push(sample(t,cache,frames.at(-1)))
      }while(performance.now()-start<10)
      if(frames.length*dt<=duration){
        text('wait','正在采样全关编队与火力… '+Math.floor(frames.length*dt/duration*100)+'%')
        setTimeout(batch,0);return
      }
      fire.draw(time)
      peaks=detectPeaks()
      for(const r of [all,...sections])delete r.stats
      el('wait').hidden=true;el('content').hidden=false;el('mode').disabled=false
      scrub.disabled=el('play').disabled=false
      ready=true;frame=frameAt(time)
      changeScope('all',all);update(true)
    }
    setTimeout(batch,0)
  }
  function render(t){
    el('auto').checked=fire.automatic
    for(const [source,toggle] of switches)toggle.checked=source.checked
    time=clamp(t,0,duration)
    const next=routeKey()
    if(key!==next){key=next;compute()}
    else if(ready)update()
  }
  function setPlaying(value){
    playing=value
    text('play',value?'Ⅱ 暂停':'▶ 播放')
    el('play').setAttribute('aria-pressed',value)
  }
  function toggle(){
    if(playing)pause()
    else seekFlow(time>=scope.end-.01?scope.start:time,scope)
  }
  id('flow-link').onclick=()=>root.scrollIntoView({block:'start'})
  el('watch').onclick=()=>id('explorer').scrollIntoView({block:'start'})
  el('play').onclick=toggle
  scrub.oninput=()=>seekFlow(+scrub.value)
  for(const button of tabs)button.onclick=()=>{
    pause()
    const name=button.dataset.scope
    changeScope(name,{all,wave,phase}[name]);update(true)
  }
  for(const k of ['mode','path'])el(k).onchange=()=>{if(ready)paintMap(frame)}
  for(const k of ['guides','hot'])el(k).onchange=plot
  function locate(ev){
    const b=canvas.getBoundingClientRect()
    const fraction=clamp((ev.clientX-b.left-left)/(b.width-left-right),0,1)
    const t=scope.start+fraction*(scope.end-scope.start)
    const tip=el('tip')
    tip.textContent=t.toFixed(2)+' 秒 · 压力 '+frameAt(t).pressure
    tip.hidden=false
    tip.style.left=clamp(ev.clientX-b.left,74,b.width-74)+'px'
    if(canvas.hasPointerCapture(ev.pointerId))seekFlow(t)
  }
  canvas.onpointerdown=ev=>{
    if(ev.button!==0)return
    canvas.setPointerCapture(ev.pointerId);locate(ev)
  }
  canvas.onpointermove=locate
  canvas.onpointerleave=canvas.onlostpointercapture=()=>{el('tip').hidden=true}
  document.addEventListener('keydown',ev=>{
    if(!root.contains(ev.target)&&(ev.target!==document.body||root.getBoundingClientRect().bottom<100))return
    if(ev.defaultPrevented||ev.code!=='Space'||ev.target.closest('button,select,summary,input[type=checkbox]'))return
    ev.preventDefault()
    if(!ev.repeat&&ready)toggle()
  })
  canvas.tabIndex=0
  new ResizeObserver(plot).observe(canvas)
  return {render,setPlaying,loop:()=>el('loop').checked}
}
