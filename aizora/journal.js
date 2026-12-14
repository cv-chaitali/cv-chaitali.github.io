// Keep older links to individual nodes working.
if (new URLSearchParams(location.search).has("focus")) {
  location.replace("map.html" + location.search)
}

const lines = document.querySelector("#lines")
const search = document.querySelector(".search input")
const journal = document.querySelector("#journal")
const filter = document.querySelector("[aria-current]").dataset.type
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })

// A family of contours, drawn from the far ridge towards the viewer.
for (let i = 0; i <= 64; i++) {
  const t = i / 64
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path")
  const ridge = 148 + 235 * t
  path.setAttribute("fill", i ? "none" : "#f5f3eb")
  path.setAttribute("d", [
    "M 0 " + (470 + t * 85),
    "C 145 396 211 " + (ridge - 138) + " 395 " + ridge,
    "S " + (670 - t * 102) + " " + (25 + 260 * t) + " 756 " + (108 + 130 * t),
    "S 924 " + (150 + t * 302) + " 1050 " + (56 + t * 180)
  ].join(" ") + (i ? "" : " V600 H0 Z"))
  lines.append(path)
}

// Each print uses the geometry of its topic.
function print(id) {
  const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i)).join("")
  const drawings = {
    rag: () => repeat(11, i => '<path fill="#f6dfc9" d="M22 '+(78-i*5)+'l67 -20 65 19 -67 22z"/>') +
      '<circle fill="#d5492b" stroke="none" cx="89" cy="28" r="10"/><path stroke-dasharray="3 3" d="M89 38v51"/>',
    selection: () => repeat(54, i => '<circle cx="'+(20+i%9*17)+'" cy="'+(13+Math.floor(i/9)*17)+'" r="'+([10,24,29,43].includes(i)?'6" fill="#244e86':'2" fill="none')+'"/>'),
    loss: () => repeat(16, i => '<ellipse cx="'+(74+i)+'" cy="'+(50+i*.6)+'" rx="'+(82-i*5)+'" ry="'+(47-i*2.9)+'" transform="rotate(-26 88 56)"/>'),
    shapley: () => repeat(6, i => '<circle r="28" cx="88" cy="30" transform="rotate('+i*60+' 88 56)"/>'),
    sae: () => repeat(15, i => '<path d="M14 '+i*8+'L88 '+(40+i*2)+' 162 '+(112-i*8)+'"/>'),
    selectit: () => repeat(22,i=>'<path d="M'+(10+i*7)+' 100v-'+(12+80*Math.sin(i*.29)**2)+'" stroke-width="3"/>'),
    distillation: () => repeat(15,i=>'<circle cx="'+(50+i*5)+'" cy="56" r="'+(48-i*2)+'"/>')
  }
  return '<svg viewBox="0 0 176 112" class="print '+id+'" aria-hidden="true" fill="none" stroke="currentColor">'+drawings[id]()+'</svg>'
}

function render() {
  const query = search.value.trim().toLowerCase()
  const matches = neuralNotes.filter(note => (filter === "All" || filter === note.type) &&
    [note.title, note.summary, note.shortTitle, ...note.tags].join(" ").toLowerCase().includes(query))

  journal.innerHTML = matches.map(note => `
    <article>
      <a href="${note.url}">
        ${print(note.id)}
        <div>
          <div class="info"><span>${note.type === "Blog" ? "Article" : "Paper note"}</span> · ${date.format(new Date(note.date))} · ${note.readTime} read</div>
          <h2>${note.title}</h2>
          <p>${note.summary}</p>
        </div>
        <span class="arrow" aria-hidden="true">↗</span>
      </a>
    </article>
  `).join("") || '<p class="empty">No matching notes. <button type="button">Clear search</button></p>'
  journal.querySelector("button")?.addEventListener("click", () => {
    search.value = ""
    render()
    search.focus()
  })
}

search.addEventListener("input", render)
render()
