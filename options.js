document.addEventListener('DOMContentLoaded', () => {
    const aiProvider = document.getElementById('aiProvider');
    const grokGroup = document.getElementById('grokGroup');
    const geminiGroup = document.getElementById('geminiGroup');
    const grokKey = document.getElementById('grokKey');
    const geminiKey = document.getElementById('geminiKey');
    const saveBtn = document.getElementById('saveBtn');
    const statusMsg = document.getElementById('status');

    // Load existing settings
    chrome.storage.local.get(['aiProvider', 'grokKey', 'geminiKey'], (result) => {
        if (result.aiProvider) {
            aiProvider.value = result.aiProvider;
        }
        if (result.grokKey) {
            grokKey.value = result.grokKey;
        }
        if (result.geminiKey) {
            geminiKey.value = result.geminiKey;
        }
        toggleFields();
    });

    // Toggle visible fields based on provider selection
    function toggleFields() {
        const provider = aiProvider.value;
        if (provider === 'grok') {
            grokGroup.style.display = 'block';
            geminiGroup.style.display = 'none';
        } else if (provider === 'gemini') {
            grokGroup.style.display = 'none';
            geminiGroup.style.display = 'block';
        } else {
            grokGroup.style.display = 'none';
            geminiGroup.style.display = 'none';
        }
    }

    aiProvider.addEventListener('change', toggleFields);

    // Save changes
    saveBtn.addEventListener('click', () => {
        chrome.storage.local.set({
            aiProvider: aiProvider.value,
            grokKey: grokKey.value.trim(),
            geminiKey: geminiKey.value.trim()
        }, () => {
            statusMsg.textContent = 'Configuration saved securely!';
            statusMsg.style.display = 'block';
            setTimeout(() => {
                statusMsg.style.display = 'none';
            }, 3000);
        });
    });
});
