const photos = [
  "1.jpg",
  "2.jpg",
  "3.jpg",
  "4.jpg",
  "5.jpg",
  "6.jpg",
  "7.jpg",
  "8.jpg",
  "9.jpg",
  "10.jpg",
  "IMG_1170.JPG",
  "IMG_1848.JPG",
  "IMG_2986.JPG",
  "IMG_2987.JPG",
  "IMG_2992.JPG",
  "IMG_2993.JPG",
  "IMG_3007.JPG",
  "IMG_3008.JPG",
  "IMG_3009.JPG",
  "IMG_3011.JPG",
  "IMG_3016.JPG",
  "IMG_3021.JPG",
  "IMG_3034.JPG",
  "IMG_3036.JPG",
  "IMG_3039.JPG",
  "IMG_3285.JPG",
  "IMG_3305.JPG",
  "IMG_3308.JPG",
  "IMG_3588(1)(1).jpg",
  "IMG_3689.JPG",
  "IMG_3760 (1).JPG",
  "IMG_3771(1).jpg",
  "IMG_3773(1)(1).jpg"
].map((filename, archiveIndex) => ({
  filename,
  archiveIndex,
  src: `canon/${filename}`
}));

const filmViewport = document.querySelector("#filmViewport");
const filmTrack = document.querySelector("#filmTrack");
const currentFrame = document.querySelector("#currentFrame");
const filmScrubber = document.querySelector("#filmScrubber");
const previousFrame = document.querySelector("#previousFrame");
const nextFrame = document.querySelector("#nextFrame");
const shuffleRoll = document.querySelector("#shuffleRoll");
const reels = document.querySelectorAll(".reel");

const lightbox = document.querySelector("#lightbox");
const lightboxImage = document.querySelector("#lightboxImage");
const lightboxTitle = document.querySelector("#lightboxTitle");
const lightboxCount = document.querySelector("#lightboxCount");
const lightboxFilename = document.querySelector("#lightboxFilename");
const lightboxPrevious = document.querySelector("#lightboxPrevious");
const lightboxNext = document.querySelector("#lightboxNext");

let roll = [];
let activeIndex = 0;
let lightboxIndex = 0;
let lastFocusedElement = null;
let scrollFrame = null;
let isPointerDown = false;
let pointerStartX = 0;
let scrollStart = 0;
let dragDistance = 0;
let suppressNextClick = false;
let pressedFrameIndex = null;

function padFrame(value) {
  return String(value).padStart(2, "0");
}

function shuffle(items) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }

  return shuffled;
}

function createFrame(photo, index) {
  const frame = document.createElement("button");
  const image = document.createElement("img");
  const frameNumber = document.createElement("span");
  const filmType = document.createElement("span");

  frame.className = "film-frame";
  frame.type = "button";
  frame.dataset.index = String(index);
  frame.setAttribute("aria-label", `Open frame ${index + 1} in the image viewer`);

  image.src = photo.src;
  image.alt = `Visual diary photograph, frame ${index + 1}`;
  image.loading = index < 4 ? "eager" : "lazy";
  image.decoding = "async";
  image.draggable = false;

  frameNumber.className = "film-frame-number";
  frameNumber.textContent = padFrame(index + 1);

  filmType.className = "film-frame-type";
  filmType.textContent = "C-41";

  frame.append(image, frameNumber, filmType);
  return frame;
}

function renderRoll(nextRoll, startIndex = 0) {
  roll = nextRoll;
  filmTrack.replaceChildren(...roll.map(createFrame));
  filmScrubber.max = String(roll.length - 1);
  activeIndex = Math.max(0, Math.min(startIndex, roll.length - 1));

  requestAnimationFrame(() => {
    scrollToFrame(activeIndex, "auto");
    updateActiveFrame();
  });
}

function frameElements() {
  return [...filmTrack.querySelectorAll(".film-frame")];
}

function getFrameCenter(frame) {
  return frame.offsetLeft + (frame.offsetWidth / 2);
}

function scrollToFrame(index, behavior = "smooth") {
  const frames = frameElements();
  const targetIndex = Math.max(0, Math.min(index, frames.length - 1));
  const frame = frames[targetIndex];

  if (!frame) {
    return;
  }

  const left = getFrameCenter(frame) - (filmViewport.clientWidth / 2);
  filmViewport.scrollTo({ left, behavior });
}

function findNearestFrame() {
  const viewportCenter = filmViewport.scrollLeft + (filmViewport.clientWidth / 2);
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;

  frameElements().forEach((frame, index) => {
    const distance = Math.abs(getFrameCenter(frame) - viewportCenter);

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });

  return nearestIndex;
}

function updateActiveFrame() {
  activeIndex = findNearestFrame();

  frameElements().forEach((frame, index) => {
    const isCurrent = index === activeIndex;
    frame.classList.toggle("is-current", isCurrent);
    frame.setAttribute("aria-current", isCurrent ? "true" : "false");
  });

  currentFrame.textContent = padFrame(activeIndex + 1);
  filmScrubber.value = String(activeIndex);

  const rotation = filmViewport.scrollLeft * 0.16;
  reels[0]?.style.setProperty("--reel-rotation", `${rotation}deg`);
  reels[1]?.style.setProperty("--reel-rotation", `${rotation * -1}deg`);
}

function queueActiveFrameUpdate() {
  if (scrollFrame !== null) {
    return;
  }

  scrollFrame = requestAnimationFrame(() => {
    updateActiveFrame();
    scrollFrame = null;
  });
}

function moveByFrame(direction) {
  scrollToFrame(activeIndex + direction);
}

function reshuffleRoll() {
  const randomStart = Math.floor(Math.random() * photos.length);
  renderRoll(shuffle(photos), randomStart);
  shuffleRoll.classList.remove("is-shuffling");
  void shuffleRoll.offsetWidth;
  shuffleRoll.classList.add("is-shuffling");
}

function openLightbox(index) {
  const photo = roll[index];

  if (!photo) {
    return;
  }

  lastFocusedElement = document.activeElement;
  lightboxIndex = index;
  updateLightbox();
  lightbox.hidden = false;
  document.body.classList.add("lightbox-open");

  requestAnimationFrame(() => {
    lightbox.classList.add("is-open");
    lightbox.querySelector(".lightbox-close").focus();
  });
}

function updateLightbox() {
  const photo = roll[lightboxIndex];
  const displayFrame = padFrame(lightboxIndex + 1);

  lightboxImage.src = photo.src;
  lightboxImage.alt = `Visual diary photograph, frame ${lightboxIndex + 1} of ${roll.length}`;
  lightboxTitle.textContent = `Frame ${displayFrame}`;
  lightboxCount.textContent = `${displayFrame} / ${padFrame(roll.length)}`;
  lightboxFilename.textContent = photo.filename;

  const nextPhoto = roll[(lightboxIndex + 1) % roll.length];
  const previousPhoto = roll[(lightboxIndex - 1 + roll.length) % roll.length];
  [nextPhoto, previousPhoto].forEach((item) => {
    const preload = new Image();
    preload.src = item.src;
  });
}

function changeLightboxImage(direction) {
  lightboxIndex = (lightboxIndex + direction + roll.length) % roll.length;
  updateLightbox();
  scrollToFrame(lightboxIndex);
}

function closeLightbox() {
  lightbox.classList.remove("is-open");
  document.body.classList.remove("lightbox-open");

  window.setTimeout(() => {
    lightbox.hidden = true;
    lightboxImage.removeAttribute("src");

    if (lastFocusedElement instanceof HTMLElement) {
      lastFocusedElement.focus();
    }
  }, 180);
}

filmViewport.addEventListener("scroll", queueActiveFrameUpdate, { passive: true });

filmViewport.addEventListener("wheel", (event) => {
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) {
    return;
  }

  const canMoveLeft = filmViewport.scrollLeft > 0;
  const canMoveRight = filmViewport.scrollLeft < filmViewport.scrollWidth - filmViewport.clientWidth - 1;
  const requestedDirectionAvailable = (event.deltaY < 0 && canMoveLeft) || (event.deltaY > 0 && canMoveRight);

  if (requestedDirectionAvailable) {
    event.preventDefault();
    filmViewport.scrollLeft += event.deltaY;
  }
}, { passive: false });

filmViewport.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse" && event.button !== 0) {
    return;
  }

  isPointerDown = true;
  pointerStartX = event.clientX;
  scrollStart = filmViewport.scrollLeft;
  dragDistance = 0;
  suppressNextClick = false;
  pressedFrameIndex = event.target.closest(".film-frame")?.dataset.index ?? null;
  filmViewport.classList.add("is-dragging");
  filmViewport.setPointerCapture(event.pointerId);
});

filmViewport.addEventListener("pointermove", (event) => {
  if (!isPointerDown) {
    return;
  }

  const distance = event.clientX - pointerStartX;
  dragDistance = Math.max(dragDistance, Math.abs(distance));
  filmViewport.scrollLeft = scrollStart - distance;
});

function endPointerDrag(event) {
  if (!isPointerDown) {
    return;
  }

  isPointerDown = false;
  const shouldOpenFrame = event.type === "pointerup" && dragDistance <= 7 && pressedFrameIndex !== null;
  suppressNextClick = dragDistance > 7 || shouldOpenFrame;
  filmViewport.classList.remove("is-dragging");

  if (filmViewport.hasPointerCapture(event.pointerId)) {
    filmViewport.releasePointerCapture(event.pointerId);
  }

  if (dragDistance > 7) {
    scrollToFrame(findNearestFrame());
  }

  if (shouldOpenFrame) {
    openLightbox(Number(pressedFrameIndex));
  }

  pressedFrameIndex = null;

  if (suppressNextClick) {
    window.setTimeout(() => {
      suppressNextClick = false;
    }, 120);
  }
}

filmViewport.addEventListener("pointerup", endPointerDrag);
filmViewport.addEventListener("pointercancel", endPointerDrag);

filmViewport.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveByFrame(-1);
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    moveByFrame(1);
  }

  if (event.key === "Home") {
    event.preventDefault();
    scrollToFrame(0);
  }

  if (event.key === "End") {
    event.preventDefault();
    scrollToFrame(roll.length - 1);
  }
});

filmTrack.addEventListener("click", (event) => {
  const frame = event.target.closest(".film-frame");

  if (!frame || suppressNextClick) {
    event.preventDefault();
    return;
  }

  openLightbox(Number(frame.dataset.index));
});

previousFrame.addEventListener("click", () => moveByFrame(-1));
nextFrame.addEventListener("click", () => moveByFrame(1));
shuffleRoll.addEventListener("click", reshuffleRoll);

filmScrubber.addEventListener("input", (event) => {
  scrollToFrame(Number(event.target.value), "auto");
});

lightboxPrevious.addEventListener("click", () => changeLightboxImage(-1));
lightboxNext.addEventListener("click", () => changeLightboxImage(1));

lightbox.addEventListener("click", (event) => {
  if (event.target.closest("[data-close-lightbox]")) {
    closeLightbox();
  }
});

document.addEventListener("keydown", (event) => {
  if (lightbox.hidden) {
    return;
  }

  if (event.key === "Escape") {
    closeLightbox();
  }

  if (event.key === "ArrowLeft") {
    changeLightboxImage(-1);
  }

  if (event.key === "ArrowRight") {
    changeLightboxImage(1);
  }

  if (event.key === "Tab") {
    const focusable = [...lightbox.querySelectorAll("button:not([disabled])")];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

window.addEventListener("resize", () => {
  scrollToFrame(activeIndex, "auto");
});

document.querySelector("#currentYear").textContent = String(new Date().getFullYear());
renderRoll(shuffle(photos), Math.floor(Math.random() * photos.length));
