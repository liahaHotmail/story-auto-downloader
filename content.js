

console.log("📘 content.js loaded");
let currentChapterIndex = 0;
let currentChapterTitle = "";
const seenUrls = new Set();



setTimeout(() => {
  const opened = openTableOfContents();

  if (!opened) return;

  waitForChapters((chapters) => {
    playNextChapter(chapters);
  });
}, 3000);

new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    const url = entry.name;

    if (
      url.includes("audioclips.cdn.overdrive.com") &&
      !seenUrls.has(url)
    ) {
      seenUrls.add(url);

      console.log("🎧 Audio detected:", url);
      console.log("📘 Chapter:", currentChapterTitle);

      chrome.runtime.sendMessage({
        type: "DOWNLOAD",
        url,
        chapterIndex: currentChapterIndex + 1,
        chapterTitle: currentChapterTitle
      });
    }
  }
}).observe({ entryTypes: ["resource"] });



function openTableOfContents() {
  const tocButton = document.querySelector(
    "button.chapter-bar-title-button"
  );

  if (!tocButton) {
    console.log("❌ TOC button not found");
    return false;
  }

  tocButton.click();
  console.log("📑 TOC button clicked");
  return true;
}

function waitForChapters(callback, timeout = 10000) {
  const start = Date.now();

  const timer = setInterval(() => {
    const rows = document.querySelectorAll(
      ".chapter-dialog-row-title"
    );

    if (rows.length > 0) {
      clearInterval(timer);
      console.log(`📚 Found ${rows.length} chapters`);
      callback(rows);
    }

    if (Date.now() - start > timeout) {
      clearInterval(timer);
      console.log("❌ Timeout waiting for chapters");
    }
  }, 300);
}


function playNextChapter(chapters) {
  if (currentChapterIndex >= chapters.length) {
    console.log("✅ All chapters processed");
    return;
  }

  const titleDiv = chapters[currentChapterIndex];
  const rowButton = titleDiv.closest(
    "button.chapter-dialog-row-button"
  );

  if (!rowButton) {
    console.log("❌ Row button not found for chapter", currentChapterIndex);
    currentChapterIndex++;
    playNextChapter(chapters);
    return;
  }

  console.log(
    `▶ Playing chapter ${currentChapterIndex + 1}:`,
    titleDiv.innerText
  );
  rowButton.click();

  currentChapterIndex++;

  // ⚠️ 给 Libby 时间加载 + 播放 + 触发 media 请求
  setTimeout(() => {
    playNextChapter(chapters);
  }, 3000); // ⏱️ 可根据实际调整（6–10 秒）
}


