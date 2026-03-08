// Background Service Worker for handling AI API calls
// This bypasses many CSP restrictions that affect requests from content scripts.

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'callAI') {
        const { provider, text, apiKey } = request;

        if (provider === 'grok') {
            callGrok(text, apiKey).then(result => sendResponse({ result }));
        } else if (provider === 'gemini') {
            callGemini(text, apiKey).then(result => sendResponse({ result }));
        }

        return true; // Keep the message channel open for async response
    }
});

async function callGrok(text, apiKey) {
    try {
        const response = await fetch("https://api.x.ai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: "grok-beta",
                messages: [
                    { role: "system", content: "You are a LinkedIn feed filter. Respond with only 'YES' or 'NO'." },
                    { role: "user", content: `Is the following post a humble-brag, engagement bait, or hustle culture noise? Post: ${text.substring(0, 1000)}` }
                ],
                temperature: 0
            })
        });

        if (!response.ok) {
            console.error("Grok API error status:", response.status);
            return false;
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content?.toUpperCase().includes('YES');
    } catch (e) {
        console.error("Grok Background Error:", e);
        return false;
    }
}

async function callGemini(text, apiKey) {

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: `Respond with only 'YES' or 'NO'. Is the following LinkedIn post a humble-brag, engagement bait, or hustle culture noise? Post: ${text.substring(0, 1000)}` }]
                }],
                generationConfig: {
                    temperature: 0
                }
            })
        });

        if (!response.ok) {
            console.error("Gemini API error status:", response.status);
            return false;
        }

        const data = await response.json();
        const output = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        return output.toUpperCase().includes('YES');
    } catch (e) {
        console.error("Gemini Background Error:", e);
        return false;
    }
}
