(() => {
  const $ = selector => document.querySelector(selector)
  const all = selector => [...document.querySelectorAll(selector)]
  const menu = $('#menu')
  function menuOpen(open) {
    $('#nav').classList.toggle('show', open)
    menu.setAttribute('aria-expanded', String(open))
  }
  menu.onclick = () => menuOpen(!$('#nav').classList.contains('show'))
  document.addEventListener('click', e => { if (!menu.contains(e.target)) menuOpen(false) })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#nav').classList.contains('show')) {
      menuOpen(false)
      menu.focus()
    }
  })
  const links = all('nav a')
  function activeSection() {
    const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3
    const current = bottom ? links.at(-1) : links.findLast(link => $(link.hash).getBoundingClientRect().top <= innerHeight * .35)
    for (const link of links) {
      if (link === current) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    }
  }
  window.addEventListener('scroll', activeSection, {passive: true})
  activeSection()

  // Table 1. Each pair is [MBPP, HumanEval] in model order.
  const models = ['Qwen3-0.6B','Gemma-2B','LLaMA-3.1-8B','LLaMA-2-13B','Qwen-2-72B']
  const coding = {
    'Base model':[22.60,19.50,19.80,16.46,49,33.54,27.22,33.60,67.21,70.12],
    'Direct SFT':[28.80,31.71,21.22,16.79,56.60,56.71,37.01,40.21,69.50,71.12],
    'DAPT':[29.30,39.80,20,17.01,53.55,56.20,39.50,42.70,71.90,72.50],
    'LoRA':[28.55,37.50,22.33,18.33,51.08,45.31,36.55,20.15,66.50,70.30],
    'CurlLoRA':[31,40.91,17.50,17.09,57.40,52.93,40.50,42,69,68.20],
    'ADePT':[30.81,39.93,22.90,20.38,53.35,47.62,38.72,31.17,68.78,72.45],
    'DAPT + SFT':[31.89,41.11,22.03,22.63,61.99,61.81,52.02,47.67,74.55,79.78],
    'Unlearning only':[32.77,23.04,12,4.10,47.80,59.08,31.42,34.80,71.31,75.40],
    'GA only':[24.10,20.50,5,4.20,26.80,5.40,4.20,29.70,64.25,69.22],
    'GA + SFT':[32.55,43.33,23.60,22.22,62.86,61.90,49.21,48.90,74.65,80.20],
    'F2F':[33.50,45.55,24.25,25.50,64.30,64.57,54.51,50.35,76.70,82.70]
  }
  // Table 2 adds [PubMedQA, MedMCQA, Hendrycks-MATH, GSM8K] for three models.
  const subset = [0,2,3]
  const other = {
    'Base model':[[57.80,32.25,41.09,.02],[75.20,59.43,19.90,62.85],[75.20,38.68,27.50,2]],
    'Direct SFT':[[62.60,42.12,50.06,12.30],[85.31,64.20,25.51,66.70],[86.30,54,37.09,16.30]],
    'Unlearning only':[[61.66,32.35,40.07,.02],[84.25,60.33,30.50,65.78],[78.59,46.55,32.01,7.75]],
    'GA only':[[59.20,33,38.01,.08],[81,61.30,17.30,58.30],[71.20,34.30,23.57,1.50]],
    'GA + SFT':[[74.39,42.30,53.33,15.33],[88.73,72.33,35.50,65.30],[89.10,71,48.30,23.30]],
    'F2F':[[80.50,47.22,60.11,17.20],[90.22,74.20,38,69.50],[94.75,78.33,53.30,25.60]]
  }
  const tasks = ['MBPP','HumanEval','PubMedQA','MedMCQA','Hendrycks-MATH','GSM8K']
  const score = (method, m, t) => t < 2 ? coding[method][m*2+t] : other[method][subset.indexOf(m)][t-2]
  const fmt = value => value.toFixed(2)
  const delta = value => (value>0?'+':'') + fmt(value)
  function table(id,columns,methods,values) {
    const th = name => '<th scope="col">'+name+'</th>'
    const row = method => '<tr class="'+(method==='F2F'?'best':'')+'"><th scope="row">'+method+'</th>'+
      values(method).map(v=>'<td>'+fmt(v)+'</td>').join('')+'</tr>'
    $(id).innerHTML = '<thead><tr>'+['Method',...columns].map(th).join('')+'</tr></thead><tbody>'+methods.map(row).join('')+'</tbody>'
  }
  $('#coding').onchange = () => table('#table1',models,Object.keys(coding),method =>
    models.map((_,m) => score(method,m,1-$('#coding').selectedIndex)))
  $('#model').onchange = () => table('#table2',tasks,Object.keys(other),method =>
    tasks.map((_,t) => score(method,subset[$('#model').selectedIndex],t)))
  $('#coding').onchange()
  $('#model').onchange()

  function switcher(selector,select) {
    const buttons = all(selector+' button')
    buttons.forEach((btn,i)=>btn.onclick=()=>{
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
      select(i)
    })
  }
  let domain = 0
  const baseline = $('#baseline')
  function drawCharts() {
    baseline.options[4].disabled = domain !== 0
    if (baseline.selectedOptions[0].disabled) baseline.selectedIndex = 0
    const method = baseline.value
    const ids = domain ? subset : [0,1,2,3,4]
    const metrics = [[1,0],[2,3],[4,5]][domain]
    $('#against').textContent = method
    const bar = (v,label) => '<div aria-label="'+label+' '+fmt(v)+'"><i style="--score:'+v+'%"></i>'+fmt(v)+'</div>'
    function row(t,m) {
      const a = score(method,m,t), b = score('F2F',m,t)
      return '<div class="row"><span>'+models[m]+'</span><div class="values">'+bar(a,method)+bar(b,'F2F')+
        '</div><strong>'+delta(b-a)+'</strong></div>'
    }
    $('#charts').innerHTML = metrics.map(t=>'<div><h3>'+tasks[t]+'</h3>'+ids.map(m=>row(t,m)).join('')+'</div>').join('')
    const t = metrics[0], a = score(method,0,t), b = score('F2F',0,t)
    $('#finding').textContent = 'On '+tasks[t]+', Qwen3-0.6B scores '+fmt(b)+'% with F2F and '+fmt(a)+'% with '+method+' ('+delta(b-a)+' percentage points).'
    $('#metric').textContent = (domain ? 'Table 2 · Accuracy' : 'Table 1 · Pass@1')+' in percent. Blue numbers at right show the difference in percentage points.'+
      ({'Unlearning only':' This compares F2F against its intermediate GA + GD checkpoint.', 'GA + SFT':' GA + SFT omits the retain loss.'}[method] || '')
  }
  switcher('.chart-top .switch',i=>{domain=i;drawCharts()})
  baseline.onchange = drawCharts
  drawCharts()

  const dialog = $('dialog')
  all('[data-zoom]').forEach(link=>link.onclick=e=>{
    e.preventDefault()
    $('dialog img').src=link.href
    $('dialog img').alt=link.querySelector('img')?.alt || 'Figure 1. Schematic of direct and prepared fine-tuning paths.'
    dialog.showModal()
    $('dialog div').scrollLeft=0
  })
  $('#expand').onclick=()=>$('figure a').click()
  dialog.onclick=e=>{ if(e.target===dialog) dialog.close() }
  let reset
  $('#copy-bib').onclick=async()=>{
    const label = $('#copy-bib span')
    try{
      await navigator.clipboard.writeText($('#bib').textContent)
      label.textContent='Copied!'
    }catch{
      const range=document.createRange()
      range.selectNodeContents($('#bib'))
      const selection=window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      label.textContent=document.execCommand('copy')?'Copied!':'Citation selected'
    }
    clearTimeout(reset)
    reset=setTimeout(()=>label.textContent='Copy BibTeX',2300)
  }
})()
