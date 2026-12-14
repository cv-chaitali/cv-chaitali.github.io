// Figure 1 as a seekable, time-based animation. Coordinates and neuron
// patterns are illustrative. Benchmark scores are reported separately.
(() => {
  const canvas = document.querySelector('#landscape')
  const c = canvas.getContext('2d')
  const toggle = document.querySelector('#toggle')
  const slider = document.querySelector('.controls input')
  const chapters = [...document.querySelectorAll('.chapters button')]
  const captions = [...document.querySelectorAll('.explain div')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const {sin,cos,exp,PI,min,max} = Math
  const blue = '#619DC6', rose = '#CB7087', ink = '#131B2B'
  const clamp = x => min(1,max(0,x))
  const ease = x => clamp(x)**2 * (3-2*clamp(x))
  const mix = (a,b,x) => a + (b-a)*x
  const duration = +slider.max, interval = duration / chapters.length
  let w,h,unit,small,frame,last=0,visible=false,active=-1
  let playing=!reduced.matches, time=playing ? 0 : 7
  const phase = (start,end) => ease((time-start)/(end-start))
  function line(points,color,width=1,dash=[]) {
    c.beginPath()
    for(const [x,y] of points) c.lineTo(x,y)
    c.strokeStyle=color
    c.lineWidth=width
    c.setLineDash(dash)
    c.stroke()
    c.setLineDash([])
  }
  function dot(x,y,r,color){
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,0,PI*2)
    c.fill()
  }
  function label(text,x,y,color=ink,size=1){
    c.font='550 '+(unit*size)+'px "Roboto Mono", monospace'
    c.textAlign='center'
    c.textBaseline='middle'
    c.strokeStyle='#ffffffef'
    c.lineWidth=5
    c.strokeText(text,x,y)
    c.fillStyle=color===blue?'#3c6080':color===rose?'#90495f':ink
    c.fillText(text,x,y)
  }
  function beacon([x,y],color,scale=1) {
    const r=unit*.57*scale
    c.save()
    c.translate(x,y)
    const pulse=(time*.75)%1
    c.globalAlpha*=.35*(1-pulse)
    dot(0,0,r*(1.4+pulse*2),color)
    c.restore()
    dot(x,y,r+2,'white')
    const g=c.createRadialGradient(x-r*.38,y-r*.45,0,x,y,r*1.15)
    g.addColorStop(0,'#ffffff')
    g.addColorStop(.54,color)
    g.addColorStop(1,ink)
    dot(x,y,r,g)
  }
  function landscape(){
    const direct=phase(.55,5.8), unlearn=phase(16.5,22.7), tune=phase(24.2,30)
    const angle=.035+.105*sin(time*.34)
    const surface=(x,z)=>{
      const pit=(a,b,sx,sz)=>exp(-(((x-a)/sx)**2+((z-b)/sz)**2))
      const depth=.42*pit(-.56,0,.32,.66)+.51*pit(.58,0,.32,.62)
        - (.45-.32*unlearn)*pit(-.045,.04,.145,.62)
        + .15*pit(.18,.28,.14,.27) + .045*sin(8*x+3*z)
      return [w*(.5+.405*(x+z*angle)*(1+.08*z)), h*(.426+.206*z+.63*depth)]
    }
    // Paint the wire mesh from back to front so the ridge hides distant grid lines.
    const cols=small?44:82, rows=small?24:42
    let back
    for(let j=0;j<=rows;j++){
      const z=j/rows*2-1, front=[]
      for(let i=0;i<=cols;i++) front.push(surface(i/cols*2-1,z))
      if (back) {
        c.beginPath()
        for(const [x,y] of back) c.lineTo(x,y)
        for(let i=cols;i>=0;i--) c.lineTo(...front[i])
        c.closePath()
        const g=c.createLinearGradient(0,h*.14,0,h*.78)
        g.addColorStop(0,'#EECAC1')
        g.addColorStop(.34,'#fafcfd')
        g.addColorStop(1,'#a3c5de')
        c.fillStyle=g
        c.fill()
        c.beginPath()
        for(let i=0;i<=cols;i++){
          c.moveTo(...back[i])
          c.lineTo(...front[i])
        }
        c.strokeStyle='#619DC6AA'
        c.lineWidth=.72
        c.stroke()
      }
      line(front,'#131B2B68',.71)
      back=front
    }
    const base=surface(-.56,0), goal=surface(.58,0)
    const barrier=surface(-.045,.04)
    const directPath=p=>surface(-.56+.74*p,.28*p+.46*sin(PI*p))
    // Blue path travels behind the interfering ridge, then into the domain basin.
    const prepared=p=>surface(-.56+.54*p,-.76*sin(p*PI*.5))
    const focused=p=>surface(-.02+.60*p,-.76*cos(p*PI*.5))
    function trajectory(path,end,color,dash=false){
      const points=Array.from({length:101},(_,i)=>path(end*i/100))
      line(points,'#ffffffbb',4.5)
      line(points,color,2.4,dash?[5,5]:[])
      if(!dash && end>.03) {
        for(let i=0;i<6;i++) dot(...path(end*((i+time*.9)%6)/6),1.7,'white')
      }
      return points.at(-1)
    }
    if(time<24){
      // Warm points disperse as controlled unlearning weakens the ridge.
      c.save()
      c.globalAlpha*=.7*(1-unlearn)
      for(let i=0;i<310;i++){
        const q=(i*17.37)%1
        const [x,y]=surface(-.045+.12*sin(i*9.7)*q,(i%57)/40-.65)
        dot(x+w*unlearn*.2*sin(i),y-unit*(.35+q*.8+sin(i+time*2)*.43)-h*unlearn*q*.45,.6+q,rose)
      }
      c.restore()
      if(unlearn<.5) label('Interference',barrier[0],max(unit*1.5,barrier[1]-unit*3.3),rose)
    }
    const tip=trajectory(directPath,direct,'#131B2B',true)
    beacon(base,ink)
    if(direct>.015) beacon(tip,rose,.87)
    if(direct>.8) label('Direct SFT',tip[0],tip[1]+unit*2.1,rose,.94)
    label('Pretrained',base[0],base[1]+unit*2)
    if(unlearn>0){
      const point=trajectory(prepared,unlearn,blue)
      beacon(point,blue,.96)
      if(unlearn>.86) label('Prepared',point[0],point[1]-unit*1.9,blue)
    }
    if(tune>0){
      const point=trajectory(focused,tune,blue)
      if(tune>.9){
        c.save()
        c.translate(...goal)
        c.scale(1,.48)
        for(let i=0;i<3;i++){
          c.beginPath()
          c.arc(0,0,unit*(1.45+i*.78+.25*sin(time*3)),0,2*PI)
          c.strokeStyle='#619DC69c'
          c.stroke()
        }
        c.restore()
      }
      beacon(point,blue,1.16)
    }
    if(tune<.9) {
      dot(...goal,unit*.52,blue)
      dot(...goal,unit*.32,'white')
    }
    label(tune>.9?'F2F':'Target',goal[0],goal[1]+unit*2.2,blue)
  }

  function selection(){
    // A traveling pulse reveals responses, then high-ratio rows fly to the forget set.
    const scan=phase(8.2,12.1), rank=phase(11.8,14.7)
    const top=h*.235, step=h*.083
    const a=w*.155, b=w*.41, d=w*.61, end=w*.862
    const chosen=[1,4,6]
    const gap=min(w*.023,h*.073)
    label('Examples',a,h*.12)
    label('Generalist',b,h*.12,rose)
    label('Domain',d,h*.12,blue)
    label('Forget set',end,h*.12)
    function sample(x,y,color){
      const l=min(w*.048,unit*3.7)
      for(let j=-1;j<=1;j++) line([[x-l,y+j*unit*.32],[x+l*(j===1?.37:1),y+j*unit*.32]],color,1.8)
    }
    for(let i=0;i<8;i++){
      const y=top+step*i
      const index=chosen.indexOf(i), high=index!==-1
      const pulse=clamp(scan*1.6-i*.08)
      const opacity=high?1:1-rank*.72
      c.save()
      c.globalAlpha*=opacity
      sample(a,y,'#131B2BB0')
      line([[a+w*.07,y],[d+gap*3,y]],'#131B2B55',1,[2,4])
      if(pulse>0 && pulse<1) dot(mix(a+w*.066,d+3*gap,pulse),y,3,blue)
      for(const [cx,color] of [[b,rose],[d,blue]]){
        const n=high?(cx===b?6:1):(cx===b?2+i%3:4+i%3)
        for(let j=0;j<6;j++){
          const x=cx+(j-2.5)*gap
          const on=ease((mix(a+w*.066,d+3*gap,pulse)-x)/gap+.45)
          const match=(j*5+i*7)%6 < n && on>.1
          dot(x,y,gap*.32,'#ffffff')
          dot(x,y,gap*(match?.32:.19),match?color:'#131B2B40')
        }
      }
      if(high && rank>0){
        const to=top+step*(2+1.6*index)
        const path=p=>[mix(d+gap*3.5,end-w*.065,p),mix(y,to,ease(p))]
        const p=clamp(rank*1.45-index*.21)
        line(Array.from({length:31},(_,j)=>path(p*j/30)),blue,1.5)
        dot(...path(p),2.8,blue)
        if(p===1) sample(end,to,ink)
      }
      c.restore()
    }
    label(rank>.5?'High generalist-to-domain ratio':'Compare neuron activations',w*.5,h*.92,ink,.94)
  }
  function render(){
    const chapter=min(3,Math.floor(time/interval))
    if(active!==chapter){
      active=chapter
      chapters.forEach((button,i)=>{
        button.setAttribute('aria-pressed',String(chapter===i))
        captions[i].hidden=chapter!==i
      })
    }
    c.clearRect(0,0,w,h)
    c.lineJoin='round'
    const selecting=phase(7.6,8.25)-phase(15.55,16.2)
    if(selecting<1) {
      c.globalAlpha=1-selecting
      landscape()
    }
    if(selecting>0){
      c.globalAlpha=selecting
      selection()
    }
    c.globalAlpha=1
    slider.value=time
    const timestamp='0:'+String(Math.floor(time)).padStart(2,'0')
    document.querySelector('#clock').textContent=timestamp+' / 0:32'
    slider.setAttribute('aria-valuetext',timestamp+', '+chapters[chapter].lastChild.textContent)
  }
  function tick(now){
    if(now-last>=1000/40){
      time=min(duration,time+min(.1,(now-last)/1000))
      last=now
      render()
    }
    if(time>=duration){playing=false;update()}
    else frame=requestAnimationFrame(tick)
  }
  function update(){
    cancelAnimationFrame(frame)
    if(visible && playing && !document.hidden){
      last=performance.now()
      frame=requestAnimationFrame(tick)
    }
    toggle.querySelector('use').setAttribute('href',playing?'#pause':'#play')
    toggle.setAttribute('aria-label',playing?'Pause walkthrough':'Play walkthrough')
  }
  function seek(t,play){
    time=t
    playing=play
    render()
    update()
  }
  slider.oninput=()=>seek(+slider.value,false)
  chapters.forEach((button,i)=>button.onclick=()=>seek(i*interval+(playing?.4:7),playing))
  toggle.onclick=()=>seek(time===duration?0:time,!playing)
  document.querySelector('#restart').onclick=()=>seek(0,true)
  document.querySelector('.watch').onclick=()=>seek(0,true)
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    update()
  },{threshold:.35}).observe(canvas)
  new ResizeObserver(()=>{
    const dpr=min(2,devicePixelRatio)
    w=canvas.clientWidth
    h=canvas.clientHeight
    small=w<550
    unit=min(15,max(9,w*.0175))
    canvas.width=w*dpr
    canvas.height=h*dpr
    c.scale(dpr,dpr)
    render()
  }).observe(canvas)
  document.addEventListener('visibilitychange',update)
  reduced.onchange=()=>seek(7,!reduced.matches)
})()
