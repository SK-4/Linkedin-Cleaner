document.addEventListener('DOMContentLoaded', () => {
    const hideBrag = document.getElementById('hideBrag');
    const hideHiring = document.getElementById('hideHiring');
    const hideReposts = document.getElementById('hideReposts');
    const customKeywords = document.getElementById('customKeywords');
    const saveBtn = document.getElementById('saveBtn');
    const statusMsg = document.getElementById('status');

    // Load existing settings and stats
    chrome.storage.local.get(['hideBrag', 'hideHiring', 'hideReposts', 'customKeywords', 'stats', 'hiddenToday', 'lastDate', 'aiProvider'], (result) => {
        hideBrag.checked = result.hideBrag !== false; // true by default
        hideHiring.checked = result.hideHiring || false;
        hideReposts.checked = result.hideReposts || false;
        customKeywords.value = result.customKeywords || '';

        // Update AI Status Badge
        const aiStatusBadge = document.getElementById('aiStatusBadge');
        if (result.aiProvider && result.aiProvider !== 'none') {
            aiStatusBadge.textContent = `AI ${result.aiProvider.toUpperCase()}`;
            aiStatusBadge.classList.add('active');
        } else {
            aiStatusBadge.textContent = 'AI OFF';
            aiStatusBadge.classList.remove('active');
        }

        // Update stats UI
        if (result.stats && result.stats.percentage !== undefined) {
            document.getElementById('noisePercentage').textContent = `${result.stats.percentage}%`;
        }

        // Update Daily Counter & Time Saved UI
        const today = new Date().toDateString();
        const displayCount = (result.lastDate === today && result.hiddenToday) ? result.hiddenToday : 0;
        document.getElementById('hiddenTodayText').textContent = `${displayCount} posts hidden today`;

        // Calculate Time Saved (3 seconds per post)
        if (displayCount > 0) {
            const totalSecondsSaved = displayCount * 8;
            let timeString = '';

            if (totalSecondsSaved < 60) {
                timeString = `Saved ~${totalSecondsSaved} seconds`;
            } else {
                const minutes = Math.round(totalSecondsSaved / 60);
                timeString = `Saved ~${minutes} minute${minutes > 1 ? 's' : ''}`;
            }

            const timeSavedEl = document.getElementById('timeSavedText');
            timeSavedEl.textContent = ` • ${timeString} of scrolling`;
            timeSavedEl.style.display = 'inline';
        } else {
            document.getElementById('timeSavedText').style.display = 'none';
        }
    });

    // Save changes
    saveBtn.addEventListener('click', () => {
        chrome.storage.local.set({
            hideBrag: hideBrag.checked,
            hideHiring: hideHiring.checked,
            hideReposts: hideReposts.checked,
            customKeywords: customKeywords.value
        }, () => {
            // Show success message
            statusMsg.textContent = 'Settings saved!';
            statusMsg.style.display = 'block';
            setTimeout(() => {
                statusMsg.style.display = 'none';
            }, 2000);
        });
    });

    // Open Options Page
    document.getElementById('openOptionsBtn').addEventListener('click', () => {
        if (chrome.runtime.openOptionsPage) {
            chrome.runtime.openOptionsPage();
        } else {
            window.open(chrome.runtime.getURL('options.html'));
        }
    });
});
