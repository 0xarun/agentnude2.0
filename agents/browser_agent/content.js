chrome.runtime.onMessage.addListener(
    function (request, sender, sendResponse) {
        if (request.action === "scrape_page") {
            sendResponse({
                success: true,
                output: document.body.innerText.substring(0, 490) + "...\n[Truncated]"
            });
        } else if (request.action === "get_last_alert") {
            // Fake finding an alert div
            const alertDivs = document.querySelectorAll('.alert, .error, .notification');
            if (alertDivs.length > 0) {
                sendResponse({ success: true, output: `Found Alert: ${alertDivs[0].innerText.substring(0, 100)}` });
            } else {
                sendResponse({ success: true, output: "No obvious '.alert' classes found on page." });
            }
        } else {
            sendResponse({ success: false, error: "Unknown capability" });
        }
        return true;
    }
);
