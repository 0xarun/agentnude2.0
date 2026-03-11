document.addEventListener('DOMContentLoaded', () => {
    const saveBtn = document.getElementById('saveBtn');
    const tagNameInput = document.getElementById('tagName');
    const targetUrlInput = document.getElementById('targetUrl');
    const statusMsg = document.getElementById('statusMsg');
    const tagListDiv = document.getElementById('tagList');

    // Load existing tags
    loadTags();

    saveBtn.addEventListener('click', () => {
        const tagName = tagNameInput.value.trim().toLowerCase();
        const targetUrl = targetUrlInput.value.trim();

        if (!tagName || !targetUrl) {
            statusMsg.textContent = "Please fill both fields.";
            statusMsg.style.color = "#ef4444";
            statusMsg.style.display = "block";
            return;
        }

        chrome.storage.local.get(['agentMappings'], (result) => {
            const mappings = result.agentMappings || {};
            mappings[tagName] = targetUrl;

            chrome.storage.local.set({ agentMappings: mappings }, () => {
                statusMsg.textContent = "Saved successfully!";
                statusMsg.style.color = "#22c55e";
                statusMsg.style.display = "block";
                tagNameInput.value = '';
                targetUrlInput.value = '';

                setTimeout(() => {
                    statusMsg.style.display = "none";
                }, 2000);

                loadTags();
            });
        });
    });

    function loadTags() {
        chrome.storage.local.get(['agentMappings'], (result) => {
            const mappings = result.agentMappings || {};
            tagListDiv.innerHTML = ''; // clear

            if (Object.keys(mappings).length === 0) {
                tagListDiv.innerHTML = '<div style="font-size:12px; color:#94a3b8; text-align:center;">No tags saved yet.</div>';
                return;
            }

            for (const [tag, url] of Object.entries(mappings)) {
                const item = document.createElement('div');
                item.className = 'tag-item';

                const info = document.createElement('div');
                info.className = 'tag-info';
                info.innerHTML = `
                    <div class="tag-name">${tag}</div>
                    <div class="tag-url" title="${url}">${url}</div>
                `;

                const delBtn = document.createElement('button');
                delBtn.textContent = '❌';
                delBtn.className = 'delete-btn';
                delBtn.onclick = () => deleteTag(tag);

                item.appendChild(info);
                item.appendChild(delBtn);
                tagListDiv.appendChild(item);
            }
        });
    }

    function deleteTag(tagToRemove) {
        chrome.storage.local.get(['agentMappings'], (result) => {
            const mappings = result.agentMappings || {};
            delete mappings[tagToRemove];
            chrome.storage.local.set({ agentMappings: mappings }, () => {
                loadTags();
            });
        });
    }
});
