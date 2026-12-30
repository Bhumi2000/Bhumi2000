import { rings, forms } from './forms.mjs'
const $ = q => document.querySelector(q)
const page = document.documentElement
const light = () => page.dataset.theme === 'light'
const theme = $('#theme')
const nameButton = (el, text) => { el.title = text; el.setAttribute('aria-label',text) }
function applyTheme() {
  $('meta[name=theme-color]').content = light() ? '#faf9f6' : '#0c1018'
  nameButton(theme, light() ? 'Switch to dark mode' : 'Switch to light mode')
}
applyTheme()
theme.hidden = false
theme.onclick = () => {
  page.dataset.theme = light() ? 'dark' : 'light'
  applyTheme()
  try { localStorage.setItem('appearance',page.dataset.theme) } catch {}
  draw()
}
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const canvas = $('canvas'), ctx = canvas.getContext('2d'), play = $('#play')
let shape = 0, yaw = .42, tilt = .37, elapsed = 0, last = 0
let rotating = !motion.matches, visible = false, drag = null, frame = 0
function draw() {
  const w = canvas.width, h = canvas.height
  if (!w || !h) return
  const radius = Math.min(w,h)/8.25
  ctx.clearRect(0,0,w,h)
  ctx.save()
  ctx.translate(w/2,h*.49)
  ctx.scale(radius,radius)
  const paper = light() ? '#faf9f6' : '#0c1018'
  ctx.lineWidth = .023
  for(const e of rings(shape, yaw+elapsed*.17, tilt+.23*Math.sin(elapsed*.32), -.49+elapsed*.075, 245, light())){
    ctx.beginPath()
    ctx.ellipse(e.x,e.y,e.r,e.ry,e.angle,0,Math.PI*2)
    ctx.fillStyle = paper
    ctx.globalAlpha = .075
    ctx.fill()
    ctx.strokeStyle = e.color
    ctx.globalAlpha = e.alpha
    ctx.stroke()
  }
  ctx.restore()
}
function tick(t) {
  frame = 0
  if(!rotating || !visible || drag || document.hidden) return
  if(t-last >= 32) {
    elapsed += Math.min(.05,(t-last)/1000)
    last=t
    draw()
  }
  frame=requestAnimationFrame(tick)
}
function refresh(){
  cancelAnimationFrame(frame)
  frame = 0
  play.classList.toggle('still',!rotating)
  nameButton(play, rotating?'Pause animation':'Play animation')
  draw()
  if(rotating && visible && !drag && !document.hidden) frame=requestAnimationFrame(tick)
}
$('#sculpture').hidden=false
new ResizeObserver(()=>{
  const dpr = Math.min(devicePixelRatio,2)
  canvas.width = Math.round(canvas.clientWidth*dpr)
  canvas.height = Math.round(canvas.clientHeight*dpr)
  draw()
}).observe(canvas)
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting; refresh()}).observe(canvas)
document.addEventListener('visibilitychange',refresh)
motion.addEventListener('change',()=>{rotating = !motion.matches;refresh()})
play.onclick=()=>{rotating=!rotating;refresh()}
$('#change').onclick=()=>{
  shape=(shape+1)%forms.length
  $('#form-name').textContent='0'+(shape+1)+' / '+forms[shape][0]
  yaw=.42;tilt=.37;elapsed=0
  draw()
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0) return
  canvas.setPointerCapture(e.pointerId)
  drag = [e.clientX,e.clientY,yaw,tilt]
}
canvas.onpointermove=e=>{
  if(!drag||!e.isPrimary) return
  yaw = drag[2] + (e.clientX-drag[0])*.013
  tilt = drag[3] + (e.clientY-drag[1])*.013
  draw()
}
canvas.onlostpointercapture=()=>{drag=null;refresh()}
canvas.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return
  e.preventDefault()
  yaw+=(e.key==='ArrowRight')*.15-(e.key==='ArrowLeft')*.15
  tilt+=(e.key==='ArrowDown')*.15-(e.key==='ArrowUp')*.15
  draw()
}

const year = $('#year'), grid = $('#calendar'), dayMS=86400000
const iso = t => new Date(t).toISOString().slice(0,10)
const label = t => new Date(t).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
const days = n => n+' day'+(n===1?'':'s')
function calendar(data) {
  const now = Date.parse(data.asOf)
  const thisYear = new Date(now).getUTCFullYear()
  for(let y=thisYear;y>=data.firstYear;y--) year.add(new Option(y,y))
  $('#streak').textContent=days(data.current)
  $('#best').textContent=days(data.best)
  $('#updated').textContent='GitHub · Updated '+label(now)+' · Streaks span calendar years.'
  $('#loading').hidden = true
  $('#history').hidden=year.hidden=false
  let cells=[], selected
  const readout=$('#readout')
  const select = cell => {
    selected?.classList.remove('selected')
    selected = cell
    if(cell) { cell.classList.add('selected'); readout.textContent=cell.title }
    else readout.textContent=grid.dataset.range
  }
  function showYear(){
    const rolling=year.value==='rolling'
    const start=rolling ? now-364*dayMS : Date.UTC(+year.value,0,1)
    const end=rolling ? now : Date.UTC(+year.value,11,31)
    const offset=new Date(start).getUTCDay()
    const cols=Math.ceil((offset+1+(end-start)/dayMS)/7)
    grid.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))'
    grid.replaceChildren()
    cells=[]
    let sum=0
    for(let t=start,i=offset;t<=Math.min(end,now);t+=dayMS,i++){
      const n=data.days[iso(t)]||0
      sum+=n
      const cell=document.createElement('i')
      cell.dataset.level=n===0?0:n===1?1:n<=3?2:n<=6?3:4
      cell.style.gridArea=(i%7+1)+' / '+(1+Math.floor(i/7))
      cell.title=label(t)+' · '+n+' contribution'+(n===1?'':'s')
      cell.setAttribute('aria-hidden','true')
      grid.append(cell)
      cells.push(cell)
    }
    grid.dataset.range=label(start)+' – '+label(Math.min(end,now))
    $('#sum').textContent=sum.toLocaleString()
    $('#period').textContent=rolling?'Contributions':'In '+year.value
    select(null)
  }
  year.onchange=showYear
  grid.onpointerover=grid.onclick=e=>{if(e.target.matches('i'))select(e.target)}
  grid.onpointerleave=e=>{if(e.pointerType==='mouse')select(null)}
  grid.onfocus=()=>select(selected||cells.at(-1))
  grid.onblur=()=>select(null)
  grid.onkeydown=e=>{
    const delta = {ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1}[e.key]
    if(!delta) return
    e.preventDefault()
    select(cells[Math.min(cells.length-1,Math.max(0,cells.indexOf(selected)+delta))])
  }
  showYear()
}
fetch('activity.json').then(r=>r.json()).then(calendar).catch(()=>{$('#loading').hidden=false})
const project=document.getElementById(location.hash.slice(1))
if(project?.tagName==='DETAILS') project.open=true
