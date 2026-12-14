const photos = [
  ["1.jpg","Streets","Before opening","Red lanterns hanging over a closed shopping arcade"],
  ["2.jpg","Streets","Dappled light","A tree casting shadows on a sunlit storefront"],
  ["3.jpg","Streets","The passage","A narrow alley beyond a covered shopping street"],
  ["4.jpg","Streets","Looking up","Shoppers on a narrow street under clear blue sky"],
  ["5.jpg","Nature","River bend","A river winding between autumn hills and buildings"],
  ["6.jpg","Nature","Copper hills","Forested ridges stretching into the blue distance"],
  ["7.jpg","Nature","Through the leaves","Golden branches framing a mountain ridge"],
  ["8.jpg","Moon","Day moon","A pale moon against a cloudless blue sky"],
  ["9.jpg","Sky","Peach light","Sunlight turning the edges of a cloud pink"],
  ["10.jpg","Sky","On the wire","A bird perched on electrical wires at sunset"],
  ["IMG_1170.JPG","Moon","Crescent","A slim, bright crescent against a deep blue sky"],
  ["IMG_1848.JPG","Nature","First blossoms","Pink blossoms framing a green hillside"],
  ["IMG_2986.JPG","Nature","Changing canopy","A flowering tree against dark woodland"],
  ["IMG_2987.JPG","Nature","Late autumn","Sunlight on gold and green trees beside a building"],
  ["IMG_2992.JPG","Moon","Veil","A bright moon peeking through blue clouds"],
  ["IMG_2993.JPG","Moon","Cloud break","Moonlight spilling through a gap in the clouds"],
  ["IMG_3007.JPG","Moon","Drifting","A faint moon among bands of cloud"],
  ["IMG_3008.JPG","Moon","Halo","A bright moon surrounded by a soft glow"],
  ["IMG_3009.JPG","Moon","Suspended","Moonlight between two dark clouds"],
  ["IMG_3011.JPG","Moon","Passing clouds","The moon behind a streak of grey cloud"],
  ["IMG_3016.JPG","Nature","Quiet path","Orange trees arching over a paved footpath"],
  ["IMG_3021.JPG","Streets","Autumn crossing","A crossing sign by a tree-lined road"],
  ["IMG_3034.JPG","Streets","Grounded","An aircraft and white cars beneath a clear sky"],
  ["IMG_3036.JPG","Nature","Cosmos","Pink and white cosmos flowers in a field"],
  ["IMG_3039.JPG","Streets","By the water","Apartment towers along the water below dusky hills"],
  ["IMG_3285.JPG","Sky","Last light","Bare branches silhouetted against a twilight sky"],
  ["IMG_3305.JPG","Sky","Afterglow","Crimson clouds above mountain silhouettes at sunset"],
  ["IMG_3308.JPG","Sky","At the horizon","A sliver of sunlight above a mountain ridge"],
  ["IMG_3588(1)(1).jpg","Moon","Lunar detail","Close view of the moon and its craters"],
  ["IMG_3689.JPG","Streets","Side street","Evening light between buildings along a narrow road"],
  ["IMG_3760 (1).JPG","Streets","Written in light","Light trails spelling CELL at night"],
  ["IMG_3771(1).jpg","Moon","Far away","Small bright moon in a black night sky"],
  ["IMG_3773(1)(1).jpg","Moon","Night portrait","The textured surface of a nearly full moon"]
].map(([filename, category, title, description], index) => ({
  id: index + 1, filename, category, title, description
}))

const byId = id => document.getElementById(id)
const pad = value => String(value).padStart(2, "0")
const grid = byId("grid")
const dialog = document.querySelector("dialog")
const cover = document.querySelector(".cover")
const featured = [27, 3, 24, 15, 5, 10].map(id => photos[id - 1])
let slide = 0
let position = 0
let collection = []
let viewing = []

function showFeature(offset) {
  slide = (slide + offset + featured.length) % featured.length
  const photo = featured[slide]
  const image = byId("feature")
  image.src = "assets/diary/" + photo.id + "-wide.webp"
  image.alt = photo.description
  byId("featureName").textContent = photo.title
  byId("slideCount").textContent = pad(slide + 1) + " / " + pad(featured.length)
}

function render() {
  grid.innerHTML = collection.map(photo => `
    <button class="frame" data-photo="${photo.id}" aria-label="View ${photo.title}">
      <div><img loading="lazy" src="assets/diary/${photo.id}.webp" alt="${photo.description}"></div>
      <span><small>${pad(photo.id)}</small>${photo.title}</span>
    </button>
  `).join("")
}

function filter(category) {
  const opening = [1, 7, 11, 25, 9, 3, 15, 5, 30, 24, 27, 2]
  collection = photos.filter(photo => category === "All" || photo.category === category)
  const rank = photo => opening.includes(photo.id) ? opening.indexOf(photo.id) : opening.length
  collection.sort((a,b) => rank(a) - rank(b))
  render()
}

byId("filters").addEventListener("click", event => {
  const button = event.target.closest("button")
  if (!button) return
  for (const other of byId("filters").children) {
    other.setAttribute("aria-pressed", String(other === button))
  }
  filter(button.textContent)
  byId("filmRoll").scrollIntoView()
})

byId("shuffle").onclick = () => {
  for (let i = collection.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[collection[i], collection[j]] = [collection[j], collection[i]]
  }
  render()
  byId("filmRoll").scrollIntoView()
}

function showPhoto(offset) {
  position = (position + offset + viewing.length) % viewing.length
  const photo = viewing[position]
  const full = byId("full")
  const original = "canon/" + encodeURIComponent(photo.filename)
  full.alt = photo.description
  full.src = "assets/diary/" + photo.id + ".webp"
  const source = new Image()
  source.onload = () => {
    if (dialog.open && viewing[position] === photo) full.src = original
  }
  source.src = original
  byId("original").href = original
  byId("titleFull").textContent = photo.title
  byId("position").textContent = pad(position + 1) + " / " + pad(viewing.length)
}

function openViewer(items, index) {
  viewing = items
  position = index
  dialog.showModal()
  showPhoto(0)
}

grid.onclick = event => {
  const button = event.target.closest("button")
  if (button) openViewer(collection, collection.findIndex(item => item.id === Number(button.dataset.photo)))
}
byId("back").onclick = () => showFeature(-1)
byId("forward").onclick = () => showFeature(1)
byId("expand").onclick = () => openViewer(featured, slide)
byId("previous").onclick = () => showPhoto(-1)
byId("next").onclick = () => showPhoto(1)
byId("close").onclick = () => dialog.close()
dialog.onclose = () => {
  byId("full").removeAttribute("src")
  if (viewing === featured) showFeature(position - slide)
}

document.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const step = {ArrowLeft: -1, ArrowRight: 1}[event.key]
  if (!step) return
  if (dialog.open) showPhoto(step)
  else if (cover.getBoundingClientRect().bottom > 0) showFeature(step)
})

function enableSwipe(element, move) {
  let start
  element.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null
  }, {passive:true})
  element.addEventListener("touchend", event => {
    if (!start) return
    const end = event.changedTouches[0]
    const dx = end.clientX - start.clientX
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) move(dx < 0 ? 1 : -1)
    start = null
  })
}
enableSwipe(cover, showFeature)
enableSwipe(byId("full"), showPhoto)
filter("All")
