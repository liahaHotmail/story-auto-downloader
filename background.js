console.log("🧠 Background worker started");

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type !== "DOWNLOAD") return;
  console.log("⬇️ Downloading:", msg.url);

  const safeTitle = msg.chapterTitle
    .replace(/[\\/:*?"<>|]/g, "_");

  const filename = `Libby/${msg.chapterIndex}-${safeTitle}.mp3`;

  console.log("⬇️ Downloading:", filename);

  chrome.downloads.download({
    url: msg.url,
    filename,
    saveAs: false
  });
});

