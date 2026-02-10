const platform = 'Tumblr';
const searchInput = document.getElementById('searchInput');
const searchButton = document.getElementById('searchButton');
const resultsContainer = document.getElementById('results');
const loadingOverlay = document.getElementById('loadingOverlay');
const modal = document.getElementById('editorModal');
const closeModal = document.querySelector('.close-modal');
const editorForm = document.getElementById('editorForm');
const statusFeedback = document.getElementById('statusFeedback');
const attachedVideoName = document.getElementById('attachedVideoName');
const progressContainer = document.getElementById('progressContainer');
const progressBar = document.getElementById('progressBar');

const hintBtn = document.getElementById('hintBtn');
const hintPopup = document.getElementById('hintPopup');

const showHint = () => {
    hintPopup.classList.add('show');
    setTimeout(() => { hintPopup.classList.remove('show'); }, 3000);
};
if(hintBtn) {
    hintBtn.onclick = showHint;
    hintBtn.onmouseenter = showHint;
}

const toggleLoading = (show) => {
    loadingOverlay.style.display = show ? 'flex' : 'none';
    searchButton.disabled = show;
};

closeModal.onclick = () => modal.style.display = 'none';
window.onclick = (e) => { if (e.target == modal) modal.style.display = 'none'; };

let progInt;
const startProgress = () => {
    progressContainer.style.display = 'block';
    let w = 0; progressBar.style.width = '0%';
    progInt = setInterval(() => {
        if (w >= 90) clearInterval(progInt);
        else { w += Math.random() * 4; progressBar.style.width = Math.min(w, 90) + '%'; }
    }, 750);
};

const createResultItem = (postData) => {
    const { summary, post_url, blog_name, timestamp, title } = postData;
    const item = document.createElement('div');
    item.className = 'result-item';

    const postDate = new Date(timestamp * 1000).toLocaleDateString('ru-RU', {
        day: 'numeric', month: 'short', year: 'numeric'
    });

    const shortText = (summary || '').substring(0, 150).trim() + '...';

    item.innerHTML = `
        <div class="tumblr-post-container" style="border: 1px solid #333; padding: 15px; border-radius: 10px; background: #111; margin-bottom: 20px;">
            <div class="post-header" style="margin-bottom: 10px;">
                <a href="${post_url}" target="_blank" style="color: #fff; font-weight: bold; text-decoration: none;">
                    ${title || blog_name}
                </a>
                <div style="font-size: 11px; color: #666;">${postDate}</div>
            </div>
            <div class="post-content" style="color: #ccc; font-size: 13px; margin-bottom: 15px;">${shortText}</div>
            <div class="post-controls" style="display: flex; gap: 10px;">
                <button class="copy-btn" style="flex: 1; padding: 8px; cursor: pointer; background: #333; color: #fff; border: none; border-radius: 4px;">Копировать</button>
                <button class="ed-btn" style="flex: 1; padding: 8px; background: #001935; color: white; border: 1px solid #fff; border-radius: 4px; cursor: pointer;">Редактировать</button>
            </div>
        </div>
    `;

    item.querySelector('.copy-btn').onclick = () => {
        navigator.clipboard.writeText(summary).then(() => {
            alert("Текст скопирован!");
        });
    };

    item.querySelector('.ed-btn').onclick = () => {
        document.getElementById('videoUrl').value = post_url;
        attachedVideoName.innerText = title || blog_name;
        document.getElementsByName('text')[0].value = summary; // Предзаполняем поле текста
        statusFeedback.innerText = "";
        progressContainer.style.display = 'none';
        modal.style.display = 'flex';
    };

    return item;
};

const performSearch = async (query) => {
    if (query.length < 2) return;
    toggleLoading(true);
    resultsContainer.innerHTML = '';
    try {
        const response = await fetch(`/search/tumblr?tag=${encodeURIComponent(query)}`);
        const posts = await response.json();
        if (posts && posts.length) {
            posts.forEach(post => resultsContainer.appendChild(createResultItem(post)));
        } else {
            resultsContainer.innerHTML = '<p style="color:white; text-align:center;">Ничего не найдено</p>';
        }
    } catch (err) {
        resultsContainer.innerHTML = '<p style="color:red; text-align:center;">Ошибка сервера</p>';
    } finally {
        toggleLoading(false);
    }
};

searchButton.onclick = () => performSearch(searchInput.value.trim());
searchInput.onkeypress = (e) => { if (e.key === 'Enter') performSearch(searchInput.value.trim()); };

editorForm.onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submitBtn');
    btn.disabled = true;
    statusFeedback.innerText = "⏳ Обработка контента Tumblr...";
    startProgress();
    try {
        const r = await fetch('/process-video', { method: 'POST', body: new FormData(editorForm) });
        if (r.ok) {
            clearInterval(progInt); progressBar.style.width = '100%';
            statusFeedback.innerText = "✅ Готово!";
            const b = await r.blob();
            const l = document.createElement('a');
            l.href = window.URL.createObjectURL(b);
            l.download = "tumblr_result.mp4";
            l.click();
        } else statusFeedback.innerText = "❌ Ошибка обработки";
    } catch (err) { statusFeedback.innerText = "❌ Ошибка соединения"; }
    finally { btn.disabled = false; }
};