// A deterministic particle print underneath a moving layer of highlights.
(() => {
  const canvas = document.querySelector('#wave')
  const ctx = canvas.getContext('2d')
  const paper = document.createElement('canvas')
  const ink = paper.getContext('2d')
  const control = document.querySelector('#motion')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const { PI, sin, cos, pow, abs, exp } = Math
  let w, h, y, amp, dpr, seed, time = 0, frame, last = 0
  let running = !reduced.matches, visible = false, sparks = []
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const noise = () => random()+random()+random()-1.5

  // u runs from -1 to 1, p separates threads across each sheet.
  function thread(u,p,sheet) {
    const x = abs(u)
    const spread = 1 - exp(-4*x)
    const angle = 7.6*x + .45
    if (u < 0) {
      return y + amp * spread * (
        .36*sin(angle + p*2.35+sheet*.48) +
        .35*cos(x*4+p*1.8+sheet*.8) + .26*p +
        .16*sin(x*11+p+sheet*1.4))
    }
    return y + amp * spread * (
      .56*sin(angle + 2.65 + p*.97+sheet*.49)
      + .24*sin(4.7*x+sheet*.69+p*1.5) + .23*p)
  }
  function setup() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    dpr = Math.min(2,devicePixelRatio * (w < 900 ? 1.25 : 1.6))
    paper.width = canvas.width = Math.round(w*dpr)
    paper.height = canvas.height = Math.round(h*dpr)
    ink.scale(dpr,dpr)
    ctx.scale(dpr,dpr)
    y = h*(w < 751 ? .54 : .55)
    amp = Math.min(h*.33,w*.215,218)
    seed = 2784
    sparks = []
    const X = w/2
    // Very fine paths interleaved with grain, like a field of iron filings.
    for(let side of [-1,1]){
      const count = side<0 ? 140 : 162
      for(let i=0;i<count;i++){
        const p = 2*(i%54)/53-1, sheet = Math.floor(i/54)
        ink.beginPath()
        for(let k=0;k<=300;k++){
          const u = side*k/300
          ink.lineTo(X+X*u,thread(u,p,sheet))
        }
        ink.strokeStyle = side<0 ? '#CB708743' : '#619DC673'
        ink.lineWidth = side<0 ? .68 : .70
        ink.stroke()
      }
    }
    const dots = Math.min(110000,w*51)
    for(let i=0;i<dots;i++){
      let u = random()*2-1, x=abs(u)
      const p = random()*2-1
      const sheet = Math.floor(random()*3)
      const dust = random()
      const scatter = dust<.19 ? .85 : dust<.42 ? .32 : .048
      const jitter = noise() * (u<0 ? pow(x,.9)*.42+scatter : pow(x,.6)*scatter*.49)
      const Y = thread(u,p,sheet) + amp*jitter*(1-exp(-6*x))
      const r = (.29+pow(random(),5)*1.14) * (w<650?.7:1)*(u<0?1:.75)
      const a = (.25+random()*.68)*(dust<.23?.48:1)
      ink.fillStyle = u<-.02-random()*.39 ? (i%5?'#CB7087':'#131B2B') : '#619DC6'
      ink.globalAlpha = a
      if(i%11 === 0 && u<0){
        ink.fillRect(X+X*u,Y,r*1.75,r*1.75)
      }else{
        ink.beginPath()
        ink.arc(X+X*u,Y,r,0,2*PI)
        ink.fill()
      }
    }
    ink.globalAlpha = 1
    for(let i=0;i<Math.min(w*1.3,2100);i++){
      sparks.push([random()*2-1,random()*2-1,i%3,random()*.07+.035,random(),noise()])
    }
    paint()
  }
  function paint(){
    const X = w/2
    ctx.clearRect(0,0,w,h)
    ctx.drawImage(paper,0,0,w,h)
    for(const [start,p,sheet,speed,size,jitter] of sparks){
      const u = (start+1+time*speed)%2-1
      const Y = thread(u,p,sheet) + amp*jitter*(u<0?.62:.11)*abs(u)
      ctx.fillStyle = u<0 ? '#CB7087CE' : (size<.7?'#ffffffdd':'#131B2BB3')
      ctx.beginPath()
      ctx.arc(X+X*u,Y,.45+size*1.26,0,2*PI)
      ctx.fill()
    }
    // Tilted optical rings and fine registration marks at the focal plane.
    ctx.save()
    ctx.translate(X,y)
    const radius = amp*.69
    const pulse = sin(time*1.5)
    ctx.strokeStyle='#131B2B'
    for(let i=0;i<8;i++){
      ctx.beginPath()
      ctx.ellipse(0,0,radius*(.19+.012*i),radius*(1-.018*i),.18-.048*i+.024*pulse,0,2*PI)
      ctx.lineWidth=i===0||i===7?1:.6
      ctx.globalAlpha=i===0||i===7?.52:.21
      ctx.stroke()
    }
    ctx.globalAlpha=1
    const glow=ctx.createRadialGradient(0,0,0,0,0,radius*.52)
    glow.addColorStop(0,'#619DC6')
    glow.addColorStop(.24,'#619DC685')
    glow.addColorStop(1,'#619DC600')
    ctx.fillStyle=glow
    ctx.fillRect(-radius,-radius,radius*2,radius*2)
    ctx.fillStyle='white'
    ctx.beginPath()
    ctx.arc(0,0,Math.min(5,radius*.06)+pulse*.7,0,2*PI)
    ctx.fill()
    ctx.restore()
  }
  function tick(now){
    if(now-last>30){
      time+=Math.min(.06,(now-last)/1000)
      last=now
      paint()
    }
    frame=requestAnimationFrame(tick)
  }
  function update(){
    cancelAnimationFrame(frame)
    if(visible && running && !document.hidden) frame=requestAnimationFrame(tick)
    control.setAttribute('aria-label',(running?'Pause':'Play')+' particle animation')
    control.querySelector('use').setAttribute('href',running?'#pause':'#play')
  }
  control.onclick=()=>{ running=!running; update() }
  new ResizeObserver(setup).observe(canvas)
  new IntersectionObserver(([entry])=>{ visible=entry.isIntersecting; update() }).observe(canvas)
  reduced.onchange=()=>{ running=!reduced.matches; update() }
  document.addEventListener('visibilitychange',update)
})()
