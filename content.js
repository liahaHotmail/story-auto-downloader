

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

function getFileName(url) {
  const match = url.match(/\/([^\/?#]+\.mp3)(?:[?#]|$)/i);
  return match ? match[1] : null;
}

function getPartFileName(url) {
  // 1. 先拿路径里的文件名
  const encodedName = url.split("/").pop().split("?")[0];

  // 2. URL decode
  const decodedName = decodeURIComponent(encodedName);

  // 3. 只保留 PartXX.mp3
  const match = decodedName.match(/Part\d+\.mp3/i);

  return match ? match[0] : null;
}

const cdn = "listen.libbyapp.com";
//const cdn = "audioclips.cdn.overdrive.com";
new PerformanceObserver((list) => {
  const entries = list.getEntries().filter((e) =>
    e.name.includes(cdn)
  );
  for (const entry of entries) {
    const url = entry.name;

    if (!seenUrls.has(url)) {
      seenUrls.add(url);

      console.log("🎧 Audio detected:", entries.length, url, currentChapterTitle);
      const filename = getPartFileName(url);
      if (filename === null) {
        console.log("❌ Could not extract filename from URL:", url);
        continue;
      }
      console.log("filename:", filename); // Part04.mp3


      chrome.runtime.sendMessage({
        type: "DOWNLOAD",
        url,
        chapterIndex: filename,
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
  //  console.log("❌ TOC button not found");
    return false;
  }

  tocButton.click();
 // console.log("📑 TOC button clicked");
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
     // console.log(`📚 Found ${rows.length} chapters`);
      callback(rows);
    }

    if (Date.now() - start > timeout) {
      clearInterval(timer);
     // console.log("❌ Timeout waiting for chapters");
    }
  }, 300);
}

const normalize = (str) => str.replace(/\s+/g, "");

function waitForRowButton(titleText, timeout = 3000, interval = 300) {
  return new Promise((resolve) => {
    const start = Date.now();

    const timer = setInterval(() => {
      const titles = document.querySelectorAll(".chapter-dialog-row-title");

      for (const titleDiv of titles) {
        //console.log("Comparing:", titleDiv.innerText.trim(), "with", titleText.trim());
        if (normalize(titleDiv.innerText.trim()) === normalize(titleText.trim())) {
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
  let chapters;
  try {
    chapters = await new Promise((resolve) => {
      waitForChapters(resolve);
    });
  } catch (err) {
    console.error("❌ Error waiting for chapters:", err);
    return;
  }

  console.log(`📚 Total chapters to process: ${chapters.length}`);
  for (; currentChapterIndex < chapters.length; currentChapterIndex++) {
    try {
      const titleDiv = chapters[currentChapterIndex];
      const titleText = chapters[currentChapterIndex].innerText;
      if (normalize(titleDiv.innerText.trim()) === normalize(titleText.trim())) {
           console.log("Comparing:", titleDiv.innerText.trim(), "with", titleText.trim());
      currentChapterTitle = titleText;

      //console.log(`▶ Preparing chapter ${currentChapterIndex + 1}:`, titleText);

      const opened = openTableOfContents();
      if (!opened) {
        console.log(`❌ Failed to open TOC for chapter ${currentChapterIndex + 1}, skip`);
        continue;
      }

      const rowButton = await waitForRowButton(titleText, 3000);
      //console.log("rowButton found:", !!rowButton, "for chapter:", currentChapterIndex+1);
      if (!rowButton) {
        //debugger;
        console.log(`❌ Row button not found for chapter ${currentChapterIndex + 1}, skip`);
        continue;
      }

      await new Promise(r => setTimeout(r, 500));
     // console.log(`▶ Playing chapter ${currentChapterIndex}:`, titleText, "clicking");
      rowButton.click();

      console.log(`▶ Playing chapter ${currentChapterIndex}:`, titleText, "clicked");

      // 可选：等一小段时间再处理下一章
      await new Promise((r) => setTimeout(r, 2000));

     // console.log(`▶ Next chapter after ${currentChapterIndex}:`, titleText);

    } }catch (err) {
      console.log(`❌ Error processing chapter ${currentChapterIndex}:`, err);
      // 出错时跳过当前章，继续下一章
      continue;
    }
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




