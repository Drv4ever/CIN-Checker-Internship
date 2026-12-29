;(() => {
  try {
    const stored = localStorage.getItem("theme")
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches
    const theme =
      stored === "dark" || stored === "light"
        ? stored
        : systemDark
          ? "dark"
          : "light"
    document.documentElement.classList.remove("light", "dark")
    document.documentElement.classList.add(theme)
  } catch {
    // Ignore storage/matchMedia errors in restricted browser contexts.
  }
})()
