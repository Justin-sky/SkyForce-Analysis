/* Shared primary player. The stage pages retain their route models and comparison diagrams. */
window.stagePlayer = (() => {
  'use strict'
  const host=document.getElementById('stage-console'),stage=host.dataset.stage
  const early=['01','02','03','04'].includes(stage),emp=stage==='05'
  const fleet=['06','07','08','09'].includes(stage),scene=!(early||emp||fleet)
  const id=k=>document.getElementById(k)
  const cfg=fireStages[stage], hasDeath=cfg.mounts.some(m=>m.mode==='death')
  const screen=()=>scene?id('screen'):id('map').querySelector('svg')
  const sliderId=scene?'seek':'scrub'
  host.innerHTML=`
    <div class="sp-line"><span>滚屏后 <b id="clock">0.00</b> 秒</span><span id="seen"></span><button id="return">回到本组</button></div>
    <input id="${sliderId}" type="range" min="0" max="300" step=".01" aria-label="播放进度（秒）">
    <div class="sp-line"><span id="smin"></span><span class="sp-keys"><button id="play">▶ 播放</button>
    <select id="rate" aria-label="播放速度">${[.25,.5,1,2,4,8].map(v=>'<option value="'+v+'" '+(v===1?'selected':'')+'>'+v+'×</option>').join('')}</select>
    <label><input type="checkbox" id="full" ${scene?'checked':''}>全关</label></span><span id="smax"></span></div>
    <div class="sp-keys"><button id="replay">重播本组</button><button id="startAll">全关重播</button><button id="resetAim">恢复自动</button></div>
    <div class="sp-keys sp-tools"><strong>火力模拟</strong>${[['shots','子弹'],['beams','激光'],['rockets','导弹'],['showTarget','准星'],...(hasDeath?[['counter','击毁示例']]:[])].map(([k,v])=>'<label><input type="checkbox" id="'+k+'" '+(k==='counter'?'':'checked')+'>'+v+'</label>').join('')}</div>
    <div class="sp-line"><span id="ammoCount"></span><span>拖动准星可手动定位</span></div>
    <div class="sp-keys" id="fireDemos"></div>
    <button id="flow-link"><strong>动态回放与心流 ↑</strong><span id="flow-now">计算模拟压力…</span></button>
    <details><summary>武器参数与模拟范围</summary>
    <p>初始敌弹倍率 ${cfg.mult}。按 Unity 武器槽、弹速和连发参数推算。准星跟随模拟玩家移动，拖动它可改为固定站位，隐藏后仍参与瞄准。粉色虚线为预警示意，亮线为发射，橙色尾迹为导弹。</p>
    <p>入镜、开火起点、射界、炮口偏移与转向为估算。只演示当前路线与首领初期火力，不计算碰撞、伤害、条件布雷及后续拆件。无武器的单位不发射。${stage.startsWith('T')?'锦标赛取首圈配置。':''}${hasDeath?'击毁示例在可见窗口中点模拟一次反击，不移除原目标。':''}</p>
    <p id="spNote"></p><a download href="./stage-${stage}-weapons.csv">下载本关武器参数 CSV ↓</a></details>`
  const slider=id(sliderId),full=id('full'),play=id('play')
  let raf=0,last=0,elapsed=0,ready=false,fire=null,selection=null
  let flow=null,range=null
  function pause(){
    cancelAnimationFrame(raf);raf=last=0
    range=null
    flow?.setPlaying(false)
    play.textContent='▶ 播放';play.setAttribute('aria-pressed','false')
  }
  function seekTo(v){
    slider.value=v
    if(early)followClock()
    else if(emp)step()
    else if(fleet){t=+slider.value;autoPick();draw()}
    else seek(+slider.value,full.checked)
  }
  function tick(now){
    if(!raf)return
    if(!last)last=now
    if(now-last>=30){
      elapsed+=Math.min(.15,(now-last)/1000)*Number(id('rate').value)
      last=now
      const end=range?.end??+slider.max
      if(elapsed>=end&&range&&flow.loop())elapsed=range.start
      seekTo(Math.min(elapsed,end))
      if(elapsed>=end||!raf){pause();return}
    }
    raf=requestAnimationFrame(tick)
  }
  function start(){
    if(raf){pause();return}
    if(fleet)Object.keys(demos).forEach(stopDemo)
    if(scene)pauseTwin()
    if(+slider.value>=+slider.max-.005)seekTo(+slider.min)
    elapsed=+slider.value;last=0
    play.textContent='Ⅱ 暂停';play.setAttribute('aria-pressed','true')
    flow?.setPlaying(true)
    raf=requestAnimationFrame(tick)
  }
  function bounds(){
    if(selection){
      const group=selection()
      slider.min=full.checked?0:Math.max(0,Math.floor(Math.min(...group.map(spawn))*100)/100)
      slider.max=full.checked?P.maxTime:Math.min(P.maxTime,Math.ceil(Math.max(...group.map(exit))*100)/100)
    }else if(scene){
      slider.min=full.checked?0:Math.max(0,spawn(sel)-.28).toFixed(2)
      slider.max=full.checked?P.maxTime:Math.min(P.maxTime,exit(sel)+.35).toFixed(2)
    }
    id('smin').textContent=Number(slider.min).toFixed(2)+' 秒'
    id('smax').textContent=Number(slider.max).toFixed(2)+' 秒'
  }
  function groupStart(){
    pause();full.checked=false
    if(scene){bounds();seekTo(+slider.min)}
    else if(fleet){setScope();seekTo(+slider.min)}
    else{refresh();seekTo(+slider.min)}
    start()
  }
  function jump(index,time,death=false){
    pause();full.checked=true
    for(const key of ['shots','beams','rockets','other','others','showOthers'])if(id(key))id(key).checked=true
    if(hasDeath)id('counter').checked=death
    const q=index<0?grounds()[-index-1]:waves()[index]
    if(index<0)revealGround(q)
    if(scene){bounds();focus(q,time)}
    else if(fleet)choose(ref(q),time)
    else if(emp){if(q.key==='emp'){id('card').checked=true;calcEMP()}go(ref(q),time)}
    else{
      current=index>=0?q.n:[...W].reverse().find(d=>d.entry<=time)?.n||1
      refresh(time)
    }
    screen().scrollIntoView({block:'center',behavior:'instant'})
  }
  function waves(){return emp?[]:W}
  function grounds(){return early||emp?P:G}
  // Share the visibility decision between the map, live counts and weapon events.
  const groundMaster=id(scene?'showGround':'ground')
  const layers=new Map()
  const earlyKinds={EnemyCannon:'G',Human:'H',EnemyBox:'B',Ruin:'ruin',Shield:'shield',PowerStation:'P',Enemy:'object'}
  function groundType(q){
    if(early)return earlyKinds[q.kind]
    if(emp)return q.kind==='T'?'G':q.kind==='D'?'cargo':q.kind
    if(fleet&&q.type==='train')return 'T'
    return q.cat
  }
  function groundVisible(q){
    return groundMaster.checked&&layers.get(groundType(q))?.checked!==false
  }
  function syncLayers(){
    for(const input of layers.values())input.disabled=!groundMaster.checked
  }
  function revealGround(q){
    groundMaster.checked=true
    const input=layers.get(groundType(q))
    if(input)input.checked=true
    syncLayers()
  }
  const layerNames=new Map()
  function setupLayers(){
    const kinds=new Set(grounds().map(groundType))
    const legend=id('ground-layers')
    const categories=[
      ['G','◆',emp?'炮位':'炮塔','#ff988b'],
      ['T','▣','车载炮','#ffca82'],
      ['M','▣',stage==='07'?'发射池':'六口导弹台','#ffca82'],
      ['H','✚','待救者','#83d6ff'],
      ['B','□','箱子','#d7e5ed'],
      ['shield','⬡','护盾站','#eeb9ff'],
      ['ruin','⬡','遗迹塔','#eeb9ff'],
      ['P','⬡','补给站','#eeb9ff'],
      ['object','■','场景物件','#f9d081'],
      ['cargo','⬡','货运站','#eeb9ff'],
      ['F','□',fleet?'其他可破坏物':'油桶与燃料罐','#f9d081'],
      ['A','✳','感应空雷','#ff8cd6'],
      ['K','●',stage==='10'?'列车停放机':'场景蜘蛛','#eeb9ff'],
      ['V','◇','围栏玻璃','#eeb9ff'],
      ['D','◇','激光无人机','#eeb9ff'],
      ['L','╱','静态激光','#ffc36c'],
      ['S',emp?'★':'✳',emp?'星群':'横移锯','#ffd273'],
      ['W','▣','门体','#eeb9ff'],
      ['R','◇','升空火箭','#eeb9ff']
    ]
    for(const [key,symbol,title,color] of categories){
      if(!kinds.has(key))continue
      const label=document.createElement('label')
      label.innerHTML=`<input type="checkbox" data-layer="${key}" checked><b aria-hidden="true" style="color:${color}">${symbol}</b>${title}`
      layerNames.set(key,title)
      layers.set(key,label.querySelector('input'))
      legend.append(label)
    }
    function redraw(){
      syncLayers()
      if(early)updateMarkers()
      else if(emp)draw(+slider.value)
      else{
        if(fleet)configure()
        draw()
      }
    }
    groundMaster.onchange=redraw
    legend.onchange=redraw
    syncLayers()
  }

  function render(time){
    if(!ready)return
    bounds()
    if(scene)id('clock').textContent=time.toFixed(2)
    fire.draw(time)
    flow?.render(time)
  }
  function mount(getSelection){
    selection=getSelection
    setupLayers()
    const input=full.onchange
    full.onchange=()=>{
      pause()
      if(scene){bounds();seekTo(+slider.value)}
      else if(input)input()
      bounds()
    }
    play.onclick=start
    slider.oninput=()=>{pause();seekTo(+slider.value)}
    id('startAll').onclick=()=>{
      pause();full.checked=true
      if(selection)focus(waves()[0],0)
      else if(scene){bounds();seekTo(0)}
      else if(fleet)choose(1,0)
      else{current=emp?source()[0]:1;refresh(0)}
      start()
    }
    id('replay').onclick=groupStart
    if(scene)id('return').onclick=()=>{full.checked=false;focus(sel)}
    const note={
      '00':'巨舰采用前部激光参考点，约在生成后 24 秒示意剧情光束。',
      '01':'斜穿机追踪 1 秒，悬停机 2.5 秒。入场结束后按末位悬停。',
      '02':'横向激光 2 秒，机载激光 1 秒。首领环炮按存活至序列触发演示。',
      '05':'默认按所选路线瞄准。拖动改为固定瞄准，恢复自动后继续按路线飞行。勾选 11 号卡可查看原有 EMP 追踪轨迹。',
      '07':'三座发射池按场景开盖时刻、九个发射位和 0.03 秒间隔演示。',
      '09':'随舰移动的炮位按舰船路线定位，旋转激光与方向示意分层显示。',
      '13':'无人机按两次激光事件演示，束宽、方向及持续时间为示意。',
      '14':'静态激光沿碰撞段显示。四臂首领初期为接触伤害，未假设四臂已被拆除。',
      '15':'无人机按两次激光事件展示。鞭形光束的摆动和时长为示意。',
      'T99':'雪人激光按场景序列估算锁定和点亮时刻，未把动画占位武器当作高速子弹。'
    }[stage]
    id('spNote').textContent=note||''
    fire=makeStageFire({stage,cfg,waves:waves(),ground:grounds(),early,emp,fleet,scene,screen,jump,selection,groundVisible})
    const duration=scene?P.maxTime:stage==='01'?166.45:extent
    function seekFlow(time,windowToPlay){
      pause()
      full.checked=true
      if(fleet)setScope()
      slider.min=0;slider.max=duration
      seekTo(time)
      if(windowToPlay){range=windowToPlay;start()}
    }
    flow=makeStageFlow({
      layers,layerNames,groundMaster,groundVisible,
      stage,fire,cfg,duration,waves:waves(),ground:grounds(),groundType,emp,scene,seekFlow,pause,
      phases:scene?E.ph.map(q=>[q.t,q.h]):JSON.parse(host.dataset.phases),
      routeKey:()=>fire.aimKey+'|'+(emp?id('plan').value+id('card').checked:
        scene?JSON.stringify(branchMap):fleet?JSON.stringify(seq):'')
    })
    ready=true
    if(emp)draw(+slider.value)
    else render(scene?current:+slider.value)
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  return {mount,pause,start,render,groupStart,groundVisible,get playing(){return !!raf}}
})()
