(() => {
  const repo = "cv-chaitali/cv-chaitali.github.io"
  const issues = "https://github.com/" + repo + "/issues"
  const api = "https://api.github.com/repos/" + repo + "/issues"
  const post = location.pathname.split("/").pop()
  const title = "[AIzora] " + document.querySelector("h1").textContent.trim()
  const link = document.querySelector("#comment-link")
  const replies = document.querySelector("#replies")
  const article = "https://cv-chaitali.github.io/aizora/" + post
  const search = new URLSearchParams({q:'is:issue in:title "' + title + '"'})
  link.href = issues + "?" + search
  link.textContent = "View discussion on GitHub ↗"

  async function request(url) {
    const response = await fetch(url, {credentials:"omit", signal:AbortSignal.timeout(10000)})
    if (!response.ok) throw new Error(response.status)
    return response.json()
  }

  function show(comment) {
    const entry = document.createElement("article")
    const author = document.createElement("a")
    const message = document.createElement("p")
    author.textContent = "@" + (comment.user?.login || "ghost") + " · " +
      new Date(comment.created_at).toLocaleDateString("en-GB", {day:"numeric", month:"short", year:"numeric"})
    author.href = comment.html_url
    author.rel = "noopener"
    author.target = "_blank"
    message.textContent = comment.body || ""
    entry.append(author, message)
    replies.append(entry)
  }

  async function load() {
    replies.replaceChildren()
    const intro = document.querySelector("#comments > p")
    intro.textContent = "Sign in on GitHub to leave a public comment. Replies appear here."
    try {
      const results = await request("https://api.github.com/search/issues?" +
        new URLSearchParams({q:"repo:" + repo + " " + search.get("q"), sort:"created", order:"asc"}))
      const thread = results.items.find(item => item.title === title)
      if (!thread) {
        intro.textContent = "Start the conversation on GitHub. Keep the suggested title and write your comment below the article link. Replies will appear here."
        link.href = issues + "/new?" + new URLSearchParams({title, body:article + "\n\n"})
        link.textContent = "Leave the first comment on GitHub ↗"
        return
      }

      link.href = issues + "/" + thread.number
      link.textContent = "Comment on GitHub ↗"
      const body = (thread.body || "").replace(article, "").trim()
      if (body) show({...thread, body})
      const comments = await request(api + "/" + thread.number + "/comments?per_page=100")
      comments.forEach(show)
      if (thread.comments > comments.length) link.textContent = "Read all comments and reply on GitHub ↗"
    } catch {
      const status = document.createElement("p")
      status.textContent = "Comments couldn’t load here. Open the discussion on GitHub."
      replies.append(status)
    }
  }

  let posted = false
  link.addEventListener("click", () => { posted = true })
  window.addEventListener("focus", () => {
    if (posted) {
      posted = false
      load()
    }
  })
  const observer = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return
    observer.disconnect()
    load()
  }, {rootMargin:"500px"})
  observer.observe(document.querySelector("#comments"))
})()
