

console.log("📘 content.js loaded 2");
let currentChapterIndex = 0;
let currentChapterTitle = "";
const seenUrls = new Set();



setTimeout(() => {
  const opened = openTableOfContents();

  if (!opened) return;

  waitForChapters((chapters) => {
    playAllChapters(chapters);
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

function waitForRowButton(titleText, timeout = 3000, interval = 300) {
  return new Promise((resolve) => {
    const start = Date.now();

    const timer = setInterval(() => {
      const titles = document.querySelectorAll(".chapter-dialog-row-title");

      for (const titleDiv of titles) {
        if (titleDiv.innerText.trim() === titleText.trim()) {
          const rowButton = titleDiv.closest(
            "button.chapter-dialog-row-button"
          );
          if (rowButton) {
            clearInterval(timer);
            resolve(rowButton);
            return;
          }
        }
      }

      if (Date.now() - start > timeout) {
        clearInterval(timer);
        resolve(null);
      }
    }, interval);
  });
}

async function playAllChapters() {
  const chapters = await new Promise((resolve) => {
    waitForChapters(resolve);
  });

  for (; currentChapterIndex < chapters.length; currentChapterIndex++) {
    const titleText = chapters[currentChapterIndex].innerText;
    currentChapterTitle = titleText;

    console.log(`▶ Preparing chapter ${currentChapterIndex + 1}:`, titleText);

    const opened = openTableOfContents();
    if (!opened) {
      console.log("❌ Failed to open TOC, skip");
      continue;
    }

    const rowButton = await waitForRowButton(titleText, 3000);
    if (!rowButton) {
      console.log("❌ Row button not found, skip");
      continue;
    }

    console.log(`▶ Playing chapter ${currentChapterIndex + 1}:`, titleText);
    rowButton.click();

    // 等音频开始播放，或者可以加 await delay(几秒)
    await new Promise((r) => setTimeout(r, 500));
  }

  console.log("✅ All chapters processed");
}

async function playNextChapter(chapters) {
  if (currentChapterIndex >= chapters.length) {
    console.log("✅ All chapters processed");
    return;
  }

  const titleText = chapters[currentChapterIndex].innerText;
  currentChapterTitle = titleText;

  console.log(
    `▶ Preparing chapter ${currentChapterIndex + 1}:`,
    titleText
  );
  
  // ① 每一章都重新打开 TOC
  const opened = openTableOfContents();

  if (!opened) {
    console.log("❌ Failed to open TOC");
    currentChapterIndex++;
    playNextChapter(chapters);
    return;
  }
  const rowButton = await waitForRowButton(titleText, 3000);
  if (!rowButton) {
    console.log(
      `❌ Row button not found within timeout for chapter ${currentChapterIndex + 1}`
    );
    currentChapterIndex++;
    playNextChapter(chapters);
    return;
  }
  // ③ 找到就点
  console.log(
    `▶ Playing chapter ${currentChapterIndex + 1}:`,
    titleText
  );
  rowButton.click();

  currentChapterIndex++;
  waitForChapters((chapters) => {
    playNextChapter(chapters);
  });
}




