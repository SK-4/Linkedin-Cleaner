

let settings = {
    hideBrag: true,
    hideHiring: false,
    hideReposts: false,
    customKeywords: [],
    aiProvider: 'none',
    grokKey: '',
    geminiKey: ''
};

// Patterns based on the user's list, plus basic hiring / repost checks
const patterns = {
    brag: [
        // emotional brag words
        /\b(thrilled|humbled|honored|proud|excited|delighted|pleased|glad|overjoyed|ecstatic|grateful)\b/i,
        // engagement bait
        /\b(agree|thoughts?|commenting)\b/i,
        // brag sentence structures
        /\b(thrilled|excited|happy|delighted|honored|grateful)\s+(to\s+(share|announce|join|start)|for\s+this\s+opportunity)\b/i,
        // milestone brag
        /\b(proud\s+to\s+announce|happy\s+to\s+share|excited\s+to\s+share)\b/i
    ],
    hiring: [
        // job announcement/hiring
        /\b(starting|joining|joined)\s+(a\s+)?new\s+(role|position)\b/i,
        /\b(we are hiring|i am hiring|we're hiring|I'm hiring|looking for a|now hiring)\b/i,
        /\b(hiring now|open role|open position)\b/i
    ],
    reposts: [
        /\b(reposted this|reposted)\b/i
    ]
};

function loadSettings() {
    chrome.storage.local.get(['hideBrag', 'hideHiring', 'hideReposts', 'customKeywords', 'aiProvider', 'grokKey', 'geminiKey'], (result) => {
        settings.hideBrag = result.hideBrag !== false; // true by default
        settings.hideHiring = result.hideHiring || false;
        settings.hideReposts = result.hideReposts || false;
        settings.aiProvider = result.aiProvider || 'none';
        settings.grokKey = result.grokKey || '';
        settings.geminiKey = result.geminiKey || '';

        if (result.customKeywords) {
            settings.customKeywords = result.customKeywords.split(',').map(k => k.trim().toLowerCase()).filter(k => k);
        } else {
            settings.customKeywords = [];
        }
    });
}

// Load initially and listen for changes
loadSettings();
chrome.storage.onChanged.addListener(loadSettings);

function filterPosts() {
    // LinkedIn constantly changes class names. data-attributes are much more stable.
    const posts = document.querySelectorAll("div.feed-shared-update-v2, div[data-view-name='feed-full-update']");

    let scannedCount = posts.length;
    let hiddenCount = 0;
    let newHiddenThisCycle = 0;

    posts.forEach(async (post) => {
        if (post.style.display === "none") {
            hiddenCount++;
            return;
        }

        const text = post.innerText;
        let matched = false;

        // 1. Fast Pass (Regex)
        if (!matched && settings.hideBrag && patterns.brag.some(pattern => pattern.test(text))) matched = true;
        if (!matched && settings.hideHiring && patterns.hiring.some(pattern => pattern.test(text))) matched = true;
        if (!matched && settings.hideReposts && patterns.reposts.some(pattern => pattern.test(text))) matched = true;
        if (!matched && settings.customKeywords.length > 0) {
            const textLower = text.toLowerCase();
            if (settings.customKeywords.some(keyword => textLower.includes(keyword))) matched = true;
        }

        if (matched) {
            post.style.display = "none";
            hiddenCount++;
            if (!post.dataset.fcProcessed) {
                post.dataset.fcProcessed = "true";
                newHiddenThisCycle++;
            }
            return;
        }

        // 2. AI Pass (If enabled and no regex match)
        if (settings.aiProvider !== 'none' && !post.dataset.fcAiProcessed && !post.dataset.fcAiProcessing) {
            const apiKey = settings.aiProvider === 'grok' ? settings.grokKey : settings.geminiKey;

            if (apiKey) {
                post.dataset.fcAiProcessing = "true";

                // Send message to background script to perform the fetch
                chrome.runtime.sendMessage({
                    action: 'callAI',
                    provider: settings.aiProvider,
                    text: text,
                    apiKey: apiKey
                }, (response) => {
                    post.dataset.fcAiProcessing = "false";
                    post.dataset.fcAiProcessed = "true";

                    if (response && response.result === true) {
                        post.style.display = "none";
                        // Update global stats separately since this is async and out of cycle
                        updateGlobalStats(1);
                    }
                });
            }
        }
    });

    // Update session stats
    const noisePercentage = scannedCount > 0 ? Math.round((hiddenCount / scannedCount) * 100) : 0;

    if (newHiddenThisCycle > 0) {
        updateGlobalStats(newHiddenThisCycle, { hidden: hiddenCount, scanned: scannedCount, percentage: noisePercentage });
    } else {
        chrome.storage.local.set({
            stats: { hidden: hiddenCount, scanned: scannedCount, percentage: noisePercentage }
        });
    }
}

function updateGlobalStats(newHidden, sessionStats = null) {
    chrome.storage.local.get(['hiddenToday', 'lastDate'], (result) => {
        const today = new Date().toDateString();
        let currentHiddenToday = result.hiddenToday || 0;
        if (result.lastDate !== today) currentHiddenToday = 0;

        const payload = {
            hiddenToday: currentHiddenToday + newHidden,
            lastDate: today
        };
        if (sessionStats) payload.stats = sessionStats;

        chrome.storage.local.set(payload);
    });
}

setInterval(filterPosts, 2000);