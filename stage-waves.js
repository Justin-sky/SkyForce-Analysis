'use strict'

// The phase numbers and visible intervals come from the stage's own data.
const groups=[['w','编队'],['t','炮位'],['g','场景与救援']]
const routeColors=['#6aead0','#ffc36c','#b5b6ff']
const swatch=(c,s)=>`<span><i class="sw" style="--sw:${c}"></i>${txt(s)}</span>`
let selected=[],axis
function relatedWaves(q){
 if(!q.n)return []
 return W.filter(r=>r!==q&&r.phase===q.phase&&r.entry<q.exit&&r.exit>q.entry)
   .sort((a,b)=>Math.abs(a.time-q.time)-Math.abs(b.time-q.time)||a.n-b.n).slice(0,2)
}
function selectRoutes(){
 const companions=relatedWaves(sel)
 $('related').disabled=!companions.length
 selected=$('related').checked?[sel,...companions]:[sel]
 set('legend',selected.map((q,i)=>swatch(routeColors[i],(q.n?pad(q.n):q.id)+' '+q.short+' · '+['实线','虚线','点线'][i])).join(''))
 document.querySelectorAll('#shortcuts button').forEach(b=>pressed(b,sel.phase===+b.dataset.phase))
 chart()
}
function groundMark(q,x,y){
 const shapes={
  G:'<path d="M0 -15L15 0L0 15L-15 0Z" fill="#6a3336" stroke="#ff9585" stroke-width="3.75"/><circle r="4" fill="#ffc1aa"/>',
  H:'<path d="M-10 0H10M0 -10V10" stroke="#0a202d" stroke-width="11"/><path d="M-10 0H10M0 -10V10" stroke="#87d5ff" stroke-width="6"/>',
  B:'<rect x="-7.5" y="-7.5" width="15" height="15" stroke="#cedae0" fill="#183947" stroke-width="2.5"/>'
 }
 const ring=q===sel?'<circle r="20" fill="none" stroke="#ffe5a0" stroke-width="2"/>':''
 return `<g class="mark" data-mark="${q.id}" transform="translate(${x} ${y})"><title>${q.id} ${txt(q.short)} · ${range(q.win)}</title>${ring}${shapes[q.cat]}</g>`
}
function draw(){
 const scene=getScene(current).filter(([q])=>q.n||stagePlayer.groundVisible(q)),showIds=$('showIds').checked
 let s='<rect width="800" height="450" fill="#0a202d"/>'
 for(let x=100;x<800;x+=100)s+=`<path d="M${x} 0V450" stroke="${x===400?'#315260':'#183947'}" stroke-width="1.25"/>`
 for(let y=75;y<450;y+=75)s+=`<path d="M0 ${y}H800" stroke="#183947" stroke-width="1.25"/>`
 let marks='',main='',labels='',count=0,others=0,ground=new Map()
 selected.forEach((q,k)=>{
  if(!q.n&&!stagePlayer.groundVisible(q))return
  const color=routeColors[k],j=k?0:unit
  for(const points of arrPoint(q,j)){
   s+=line(points,color,4.6,['','11 7','4 6'][k])
   const inside=points.map(([x,y],i)=>x>.005&&x<.995&&y>.01&&y<.99?i:-1).filter(i=>i>=0)
   if(inside.length<2)continue
   for(const fraction of [.32,.76]){
    const i=inside[Math.floor(inside.length*fraction)],a=pe(points[i-1]||points[i]),b=pe(points[i+1]||points[i]),[x,y]=pe(points[i])
    if(Math.hypot(b[1]-a[1],b[0]-a[0])<.05)continue
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI
    s+=`<path transform="translate(${x} ${y}) rotate(${angle})" d="M14 0L-9 -9L-5 0L-9 9Z" fill="${color}" stroke="#082537"/>`
   }
  }
 })
 for(const [q,vs] of scene){
  const k=selected.indexOf(q)
  if(q.n&&k<0&&!$('showOthers').checked)continue
  if(!q.n)ground.set(q.short,(ground.get(q.short)||0)+1)
  if(k<0&&q.n&&$('showPaths').checked)s+=route(q,0,false)
  for(const [pt,j] of vs){
   const [x,y]=pe(pt)
   if(q.n){
    if(k>=0)count++;else others++
    const radius=k<0?6:q.group==='首领'?20:q.group==='固定翼'?9:12
    const dot=`<circle cx="${x}" cy="${y}" r="${radius}" fill="${routeColors[k]||'#91a9b5'}" stroke="#092330" stroke-width="3" class="mark" data-mark="${q.id}" data-j="${j}"><title>${tag(q)} ${txt(q.short)} · 第 ${j+1} 个</title></circle>`
    if(k>=0)main+=dot;else marks+=dot
   }else{
    marks+=groundMark(q,x,y)
   }
   if(showIds&&j===vs[0][1])labels+=label(clamp(x+14,32,768),clamp(y-15,20,438),tag(q)+(vs.length>1?'×'+vs.length:''),'#d8f3ef',16)
  }
 }
 set('screen',s+marks+main+labels)
 $('groundText').textContent=$('showGround').checked?'此刻的地面点位　'+([...ground].map(([name,n])=>name+' × '+n).join('　')||'无'):'地面点位已隐藏'
 $('seen').textContent='选中 '+(sel.n||!stagePlayer.groundVisible(sel)?count:positions(sel,current).length)+' 个'+($('showOthers').checked?' · 其他 '+others+' 个':'')
 stagePlayer.render(current);$('seek').value=current
 const here=(sel.n?'wave=':'id=')+sel.id+'&t='+fmt(current,5)+(unit?'&unit='+(unit+1):'')+(branchMap[sel.id]?'&route='+(branchMap[sel.id]+1):'')
 $('permalink').href=(window.top===window?'?':'../index.html?stage='+P.code+'&')+here
 if($('cursor'))$('cursor').setAttribute('transform',`translate(${axis.x(current)} 0)`)
 const ww=absWins(sel,unit),status=!sel.n&&!stagePlayer.groundVisible(sel)?'已隐藏':hit(ww,current)?'在画内':current<spawn(sel)?'未触发':current<ww[0][0]?'未入画':current<ww.at(-1)[1]?'暂时离画':'可见段结束'
 const key=scene.map(([q,vs])=>q.id+':'+vs.length).join(',')+'-'+status+'-'+sel.id
 if(lastSelection!==key){
  lastSelection=key
  const cells=scene.map(([q,vs])=>go(q.id,'keep',tag(q)+(vs.length>1?' × '+vs.length:'')))
  set('live',`<span>${tag(sel)} ${status}</span>`+(cells.length?cells.slice(0,6).join('')+(cells.length>6?`<details><summary>其余 ${cells.length-6} 组</summary>${cells.slice(6).join('')}</details>`:''):'<small>此刻没有可见目标</small>'))
 }
}

// Each tick is a single spawn. A separate ground view uses first entry times.
function chart(){
 const c=$('chart'),w=c.clientWidth
 if(w<130)return
 const left=51,right=w-11,x=t=>left+(right-left)*t/P.maxTime
 axis={x,time:pixel=>clamp((pixel-left)/(right-left))*P.maxTime}
 const waves=!!sel.n
 const lanes=waves?['战机','地面车','直升机',W.some(q=>q.group==='空中小头目')?'小头目':'首领']:['炮位','待救者','箱子']
 const colors=waves?['#107868','#986220','#4969be','#a44964']:['#b35313','#4969be','#986220']
 const lane=waves?q=>({'固定翼':0,'地面车辆':1,'直升机':2,'空中小头目':3,'首领':3})[q.group]:q=>({G:0,H:1,B:2})[q.cat]
 const row=k=>17+(lanes.length===4?24:35)*k
 const lo=waves?Math.min(...selected.map(q=>q.time)):sel.enter,hi=waves?Math.max(...selected.map(q=>q.last)):sel.leave
 set('keys',swatch('#f6d490',waves?'选中编队':'选中点位')+'<span>横轴为滚屏后的秒数</span>')
 $('chartMode').textContent=waves?'每条短线对应一次生成，重合处用数量标注':'每条短线对应一个地面点位首次入画'
 c.setAttribute('aria-label',waves?'全关四条生成时间线，单位为秒':'地面点位首次入画时间，单位为秒')
 let h=`<rect x="${x(lo)-3}" width="${x(hi)-x(lo)+6}" y="3" height="98" rx="3" fill="#fde6b8"/>`
 for(let t=0;t<=P.maxTime;t+=w<530?30:15)h+=`<path d="M${x(t)} 4V101" stroke="#e1e8e8"/><text x="${x(t)}" y="119" text-anchor="middle">${t}</text>`
 lanes.forEach((title,k)=>{h+=`<text x="0" y="${row(k)+4}">${title}</text><path d="M${left} ${row(k)}H${right}" stroke="#dde6e6"/>`})
 const batches=new Map()
 for(const q of waves?W:G){
  const k=lane(q),t=waves?q.time:q.enter
  const key=k+'-'+t.toFixed(4)
  if(!batches.has(key))batches.set(key,{k,t,items:[]})
  batches.get(key).items.push(q)
 }
 const labelEnd=lanes.map(()=>0)
 for(const {k,t,items} of batches.values()){
  const size=items.length,half=size===1?7:Math.max(1,8/size-1)
  items.forEach((q,i)=>{
   const y=row(k)+((i+.5)/size-.5)*16
   for(let j=0;j<(q.num||1);j++){
    const at=waves?q.time+j*q.interval:q.enter
    h+=`<path data-wave="${q.id}" data-member="${j}" data-time="${at}" d="M${x(at)} ${y-half}v${2*half}" stroke="${colors[k]}" stroke-width="${(w<530?1.25:2)+(selected.includes(q)?1:0)}" stroke-linecap="round"><title>${tag(q)} · ${txt(q.short)} · ${sec(at)}</title></path>`
   }
  })
  if(size>1&&x(t)>labelEnd[k]){
   h+=`<text x="${x(t)}" y="${row(k)-12}" text-anchor="middle" class="count">×${items.reduce((a,q)=>a+(q.num||1),0)}</text>`
   labelEnd[k]=x(t)+24
  }
 }
 c.innerHTML=`<g transform="translate(0 16)">${h}<g id="cursor" transform="translate(${x(current)} 0)" pointer-events="none"><path stroke="#b35313" stroke-width="1.3" stroke-dasharray="3 2" d="M0 4V101"/><path fill="#b35313" d="M-4 102h8l-4 -6Z"/></g></g>`
}
function chartClick(e){
 const d=e.target.dataset
 if(d.wave){focus(idx.get(d.wave),+d.time,false,+d.member);return}
 pause()
 $('full').checked=true
 seek(axis.time(e.clientX-$('chart').getBoundingClientRect().left),true)
}
function groupOf(q){return q.n?'w':q.group==='炮位'?'t':'g'}
function setGroup(k){
 tab=k
 let lst=items.filter(q=>groupOf(q)===k),arr=[...new Set(lst.map(q=>q.group))]
 set('kind',opt('','全部类型')+arr.map(a=>opt(a,a)).join(''))
 set('sort',k==='w'?opt('spawn','生成顺序')+opt('entry','入画顺序')+opt('num','数量从多到少'):opt('entry','入画顺序')+opt('id','编号顺序'))
 set('phase',k==='w'?opt('','全部段落')+E.ph.map(d=>opt(d.i,pad(d.i)+'　'+d.h)).join(''):opt('','全部编号')+[...new Set(lst.map(q=>q.cat))].map(r=>opt(r,r+' · '+lst.find(q=>q.cat===r).short+' 等')).join(''))
 $('search').value=''
 document.querySelectorAll('[data-tab]').forEach(b=>pressed(b,b.dataset.tab===k))
 filter()
}
function filter(){
 let substr=$('search').value.trim().toLowerCase(),kind=$('kind').value,ph=$('phase').value
 shown=items.filter(q=>groupOf(q)===tab&&(!kind||kind===q.group)&&(!ph||ph===String(q.n?q.phase:q.cat))&&(substr.startsWith('=')?q.t?.toLowerCase()===substr.slice(1):[tag(q),q.name,q.e,q.short,q.t,q.weapon].join(' ').toLowerCase().includes(substr)))
 let k=$('sort').value
 if(k==='entry')shown.sort((a,b)=>entry(a)-entry(b))
 if(k==='num')shown.sort((a,b)=>b.num-a.num)
 if(k==='id')shown.sort((a,b)=>a.id.localeCompare(b.id))
 set('matches',shown.length+' 条'+(tab==='w'?' · '+shown.reduce((a,b)=>a+b.num,0)+' 个单位':''))

 set('sel',groups.map(([id,title])=>{
  const rows=id===tab?shown:items.filter(q=>groupOf(q)===id)
  const options=rows.map(q=>opt(q.id,q.n?pad(q.n)+' · '+q.short+' × '+q.num:q.id+' · '+q.short+' · '+sec(q.enter))).join('')
  return rows.length?`<optgroup label="${title}">${options}</optgroup>`:''
 }).join(''))
 if(!shown.length){
  $('matches').textContent='没有匹配项，请重置筛选'
  $('sel').insertAdjacentHTML('afterbegin','<option disabled value="">没有匹配项</option>')
 }
 lastSelection=null;updateMenu();if(rec==='filter')records()
}
function updateMenu(){
 document.querySelectorAll('[data-rec]').forEach(b=>b.classList.toggle('sel',b.dataset.rec===sel.id))
 const i=shown.indexOf(sel)
 $('prev').disabled=!shown.length||i===0
 $('next').disabled=!shown.length||i===shown.length-1
 $('sel').value=i<0?'':sel.id
}
function readout(){
 const q=sel,j=unit,ww=absWins(q,j),sg=spawn(q)
 const in0=q.branches?winStart(q,0):entry(q)
 const end=q.branches?absWins(q,q.num-1).at(-1)[1]:exit(q)
 $('member').hidden=!(q.num>1);$('branch').hidden=!q.branches
 if(q.num>1){set('member',Array.from({length:q.num},(_,i)=>opt(i,i?'第 '+(i+1)+' 个':'领队 · 1 / '+q.num)).join(''));$('member').value=unit}
 if(q.branches){set('branch',q.branches.map((m,i)=>opt(i,'巡航示例 '+(i+1))).join(''));$('branch').value=branchMap[q.id]||0}
 let extra=''
 let body=`<h3>${q.n?pad(q.n):q.id}　${txt(q.short)}${q.n?' × '+q.num:''}</h3>`
 if(q.n){
  body+=`<div class="route">${txt(q.route)}</div>
   <div class="times">${metric('首个触发',fmt(sg)+' s')}${metric('预计入镜','≈ '+fmt(in0,1)+' s')}${metric(q.num===1?(q.n===1?'距滚屏开始':'距上组触发'):'末个生成',fmt(q.num===1?q.gap:q.last)+' s')}</div>
   <p class="info">${txt(q.idea)}</p><div class="compare">${txt(q.annot)}</div>
   <p class="small">${q.num>1?'队内间隔 '+num(q.interval)+' 秒　':''}全灭基础分 ${num(q.points)}
   <br>预计入镜范围　${fmt(in0)}–${fmt(end)} 秒
   <br>触发 Z　${fmt(q.tr,3)}　·　${txt(P.pname)}.unity 第 ${q.pline} 行<br><code>${txt(q.t)}.json</code></p>`
  extra+=`<p class="info">${q.num>1?'第 '+(j+1)+' 个':'当前单位'}　${sec(sg+j*q.interval)} 生成，可见 ${range(ww)}。${q.branches?'表格与统计使用巡航示例 1。':''}</p>`
  const same=W.filter(r=>q.t===r.t&&q!==r)
  extra+=`<div class="now">${go(q.id,q.time,'生成时刻')}${ww.map(([a,b],i)=>go(q.id,(a+b)*.5,ww.length>1?'可见段 '+(i+1):'观察中段')).join('')}${go(q.id,q.crowd[0]+.00003,'同屏高点')}${q.num>1?go(q.id,q.last,'末个生成'):''}${q.escAt?go(q.id,q.time+q.escAt,'撤离指令'):''}${same.length?`<button id="doSimilar">同轨迹 ${same.length+1} 组</button>`:''}<button id="doPair">加入路线对照</button></div>`
  extra+=`<details class="source"><summary>攻击、奖励与轨迹来源</summary>
   <p>${txt(E.ph[q.phase-1].h)}　·　${q.group}　·　${tour?'初始耐久':'单体根节点耐久'} ${num(q.baseHP)}。${q.arm}。奖励配置为${q.pickup}。${q.ign?'该组不进入普通击毁分母。':''}</p>
   <p>当前单位中心可见合计约 ${sec(ww.reduce((a,[x,y])=>a+y-x,0))}。${q.e.startsWith('Boss_')?'首领仅展示入场阶段。':''}</p>`
  extra+=`<p><strong>${txt(q.t)}.json</strong>　朝向 ${q.yaw}°，触发 Z ${fmt(q.tr,3)}，${+q.glued?'跟随镜头，延迟 '+q.delay+' 秒':'固定世界轨迹'}。速度 ${num(q.speed)}。${q.ctrl?'位移动画控制器 '+txt(q.ctrl)+'。':''} ${q.first?'同名轨迹在战役第 '+q.first[0]+' 关 #'+pad(q.first[1])+' 已使用。':P.id===0?'序章单独统计。':tour?'在第 1–15 关启用编队中未见同名轨迹。':'在此前战役启用编队中未见同名轨迹。'}</p><p>场景物件 ${txt(q.name)}。预制体 <code>${txt(q.e)}</code>。场景第 ${q.pline} 行，预制体根敌人组件第 ${q.el} 行。</p>${q.wp?'<p>带武器的节点及其'+(tour?'初始':'普通')+'耐久字段（可能与根节点重复，不能直接相加）　'+txt(q.wp)+'</p>':''}<p>相邻场景目标　${q.adj.length?q.adj.map(k=>go(k)).join(' '):'没有中心投影重叠的场景目标。'}</p></details>`
  let analogs=Object.values(D.refs).filter(r=>r.t===q.t)
  if(analogs.length)extra+=`<div class="now related"><label>同轨迹跨关对照　<select id="relatedStage" aria-label="选择其他关卡使用同一路线的编队">${analogs.map(r=>opt(r.id,r.short+' · '+r.num+' 个'+(r.num>1?' · '+num(r.interval)+' 秒间隔':''))).join('')}</select></label><button id="linkPair">同步比较 ↗</button><small>各关取最早使用这个文件的一组，另含精选样例。</small></div>`
 }else{
  const duration=ww.reduce((s,[a,b])=>s+b-a,0)
  body+=`<div class="route">${txt(q.group)} · ${txt(q.name)}</div>
   <div class="times">${metric('首次入画',sec(in0))}${metric('最后可见',sec(end))}${metric('可见总时长',sec(duration))}</div>
   <p class="info">${txt(q.idea)}</p><div class="compare">中心可见 ${range(ww)}。${q.weapon?'武器　<code>'+txt(q.weapon)+'</code>。':''}</div>
   <p class="small">${q.sec?'停留需求 '+sec(q.sec):(tour?'初始耐久':'耐久字段')+' '+(q.hp?num(q.hp):'—')}　·　${q.inStats?'计入':'不计入'}击毁</p>`
  const meet=W.filter(w=>q.win.some(([a,b])=>w.entry<b&&w.exit>a))
  extra+=`<div class="now">${ww.map(([a,b],i)=>go(q.id,(a+b)/2,'查看可见段 '+(i+1))).join('')}</div><div class="now">时段相交的编队　${meet.map(r=>go(r.id)).join('')||'无'}</div><p class="source">${txt(q.name)}　·　世界坐标 (${fmt(q.x)}, ${fmt(q.y)}, ${fmt(q.z)})　·　场景第 ${q.hl} 行${q.eventLine?'，事件第 '+q.eventLine+' 行':''}。</p>`
 }
 set('read',body)
 set('waveExtras',extra)
 selectRoutes()
}
function pause(){stagePlayer.pause()}
function pauseTwin(){twinPlay=false;set('twinPlay','▶ 同步')}
function seek(t,follow=false){
 current=clamp(Number.isFinite(+t)?+t:0,0,P.maxTime)
 if(follow&&$('auto').checked&&P.id==='T3'&&tab==='t'&&current>=W[0].entry)setGroup('w')
 if(follow&&$('auto').checked&&tab==='w'&&shown.length){
  const q=shown.reduce((best,r)=>entry(r)<=current&&(!best||entry(r)>entry(best))?r:best,null)||shown[0]
  if(q!==sel){sel=q;unit=0;readout();updateMenu();lastSelection=null}
 }
 draw()
}
function focus(q,atTime=null,scroll=false,j=0){
 if(!q)return
 pause();pauseTwin()
 sel=q;unit=clamp(j,0,(q.num||1)-1)
 const group=groupOf(q)
 if(tab!==group||!shown.includes(q))setGroup(group)
 updateMenu();readout();lastSelection=null
 const at=atTime??(q.n?q.time+unit*q.interval:Math.min(entry(q)+2.3,(entry(q)+exit(q))/2))
 if(at<spawn(q)||at>exit(q))$('full').checked=true
 seek(at)
 if(scroll)$('explorer').scrollIntoView({block:'start'})
}
function start(again=false){again?stagePlayer.groupStart():stagePlayer.start()}
function nudge(i){let j=shown.indexOf(sel);focus(shown[j<0?(i>0?0:shown.length-1):j+i])}

function setup(){
 set('tabs',groups.map(([k,n])=>{let size=items.filter(q=>groupOf(q)===k).length;return size?`<button data-tab="${k}">${n} · ${size}</button>`:''}).join(''))
 let i=D.links.findIndex(d=>d.id===P.code)
 set('neighbors',[D.links[i-1],D.links[i+1]].filter(Boolean).map(q=>`<a href="${q.url}" target="_top">${q.name} ↗</a>`).join(''))
 $('seek').max=P.maxTime
 $('full').checked=false
 set('shortcuts',E.ph.map(ph=>`<button data-phase="${ph.i}" data-go="${ph.lo}">${pad(ph.lo)}${ph.hi!==ph.lo?'–'+pad(ph.hi):''}　${txt(ph.h)}</button>`).join(''))
 setGroup('w');comparisons();pairs();special();records()
 const params=new URLSearchParams(location.search)
 const dest=idx.get(params.has('wave')?String(Number(params.get('wave'))):(params.get('id')||'').toUpperCase())||W[0]
 if(params.has('t'))$('full').checked=true
 let member0=Math.trunc(Number(params.get('unit'))) || 1,branch0=Math.trunc(Number(params.get('route'))) || 1
 if(dest.branches)branchMap[dest.id]=clamp(branch0-1,0,dest.branches.length-1)
 focus(dest,params.has('t')?+params.get('t'):null,false,member0-1)
 if(params.has('t')||params.has('wave')||params.has('id'))$('explorer').scrollIntoView({block:'start'})
 if(window.top!==window)document.addEventListener('click',e=>{
  const a=e.target.closest('a');if(!a||a.target!=='_top'||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  let item=D.links.find(d=>d.url===a.getAttribute('href'))
  if(item){e.preventDefault();window.parent.postMessage({action:'navigate-stage',code:item.id},'*')}
 })

 $('prev').onclick=()=>nudge(-1);$('next').onclick=()=>nudge(1)
 $('sel').onchange=e=>focus(idx.get(e.target.value))
 $('chart').onclick=chartClick
 $('related').onchange=()=>{
  pause();selectRoutes()
  const outside=current<Math.min(...selected.map(spawn))||current>Math.max(...selected.map(exit))
  seek(!$('full').checked&&outside?spawn(sel):current)
 }
 $('jumpin').onclick=()=>{pause();seek(winStart(sel,unit)+.04)}
 $('member').onchange=()=>{const j=+$('member').value;focus(sel,winStart(sel,j)+.04,false,j)}
 $('branch').onchange=()=>{branchMap[sel.id]=+$('branch').value;focus(sel,winStart(sel,unit)+.04,false,unit)}
 for(let id of ['showGround','showOthers','showPaths','showIds'])$(id).onchange=draw
 for(let id of ['phase','kind','sort','search'])$(id).addEventListener(id==='search'?'input':'change',()=>{pause();filter();if(shown.length&&!shown.includes(sel))focus(shown[0]);else{updateMenu();draw()}})
 $('clear').onclick=()=>{setGroup(tab);updateMenu();draw()}
 for(let k of ['pa','pb'])$(k).onchange=()=>pairChoose()
 $('anchor').onchange=()=>pairChoose(activePair)
 $('pairSeek').oninput=()=>{pauseTwin();pairTime=+$('pairSeek').value;paintPair()}
 $('twinPlay').onclick=()=>{pause();if(twinPlay){pauseTwin();return}if(pairTime>=pairLimit-.015)pairTime=0;twinPlay=true;set('twinPlay','Ⅱ 暂停')}
 for(let [s,k]of [['recW','w'],['recG','g'],['recFilter','filter']])$(s).onclick=()=>{rec=k;records();$('table').scrollTop=0}
 document.addEventListener('click',e=>{
  let b=e.target.closest('button,[data-mark]');if(!b)return
  let d=b.dataset
  if(d.tab){setGroup(d.tab);focus(shown[0])}
  else if(d.mark)focus(idx.get(d.mark),current,false,+d.j||0)
  else if(d.go){
   let q=idx.get(d.go);if(!q)return
   if(d.phase)$('related').checked=relatedWaves(q).length>0
   const inExplore=b.closest('#explorer')
   focus(q,d.at==='keep'?current:d.at!=null?+d.at:null,!inExplore,inExplore&&sel===q?unit:0)
  }else if(d.pair!=null)pairChoose(+d.pair)
  else if(d.span)density(+d.span)
  else if(b.id==='doSimilar'){
   $('filters').open=true;setGroup('w');$('search').value='='+sel.t;filter();updateMenu();draw()
  }else if(b.id==='linkPair'){
   $('pa').value=$('relatedStage').value;$('pb').value=sel.id;pairChoose();$('sync').scrollIntoView()
  }else if(b.id==='doPair'){
   $('pa').value=sel.id;$('pb').value=String(sel.twin||sel.prevRoute||W[sel.n%W.length].id);pairChoose();$('sync').scrollIntoView()
  }
 })
 document.addEventListener('keydown',e=>{
  if(e.target.closest('input,button,select,summary,a')||e.ctrlKey||e.metaKey||e.altKey||$('explorer').getBoundingClientRect().bottom<50)return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();nudge(e.key==='ArrowRight'?1:-1)}
  if(e.code==='Space'){e.preventDefault();start()}
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseTwin()})
 let last=0
 function tick(t){
  if(twinPlay&&t-last>=33){
   let dt=Math.min(.15,(t-last)/1000)
   if(twinPlay){pairTime=Math.min(pairLimit,pairTime+dt);paintPair();if(pairTime>=pairLimit)pauseTwin()}
   last=t
  }else if(!twinPlay)last=t
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
 new ResizeObserver(chart).observe($('chart'))
}
