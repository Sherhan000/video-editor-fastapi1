const platform = 'YT'; 

const searchInput = document.getElementById('searchInput');
const searchButton = document.getElementById('searchButton');
const resultsContainer = document.getElementById('results');
const loadingOverlay = document.getElementById('loadingOverlay');
const historyContainer = document.getElementById('searchHistory');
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

const toggleLoading = (show) => { loadingOverlay.style.display = show ? 'flex' : 'none'; };

const saveHistory = (query) => {
    let history = JSON.parse(localStorage.getItem(`history_${platform}`)) || [];
    if (!history.includes(query)) {
        history.unshift(query);
        if (history.length > 10) history.pop();
        localStorage.setItem(`history_${platform}`, JSON.stringify(history));
    }
    renderHistory();
};

const renderHistory = () => {
    let history = JSON.parse(localStorage.getItem(`history_${platform}`)) || [];
    historyContainer.innerHTML = history.map(q => `<span class="history-item">${q}</span>`).join('');
    document.querySelectorAll('.history-item').forEach(el => {
        el.onclick = () => {
            searchInput.value = el.innerText;
            performSearch(el.innerText);
        };
    });
};

closeModal.onclick = () => { modal.style.display = 'none'; };
window.onclick = (e) => { if (e.target == modal) modal.style.display = 'none'; };

let progressInterval;
const startFakeProgress = () => {
    progressContainer.style.display = 'block';
    let width = 0;
    progressBar.style.width = '0%';
    progressInterval = setInterval(() => {
        if (width >= 90) clearInterval(progressInterval);
        else {
            width += Math.random() * 4;
            progressBar.style.width = (width > 90 ? 90 : width) + '%';
        }
    }, 700);
};

const createResultItem = (v) => {
    const item = document.createElement('div');
    item.className = 'result-item';
    const title = v.title || 'Видео';
    const url = v.url || '';
    const date = v.publish_date || '---';

    let vId = '';
    if (url.includes('v=')) vId = url.split('v=')[1].split('&')[0];
    else if (url.includes('shorts/')) vId = url.split('shorts/')[1].split('?')[0];
    else vId = url.split('/').pop();

    item.innerHTML = `
    <div class="video-box" style="border: 1px solid #333; padding: 15px; border-radius: 10px; background: #111; margin-bottom: 20px;">
        <h3 style="color: #fff; font-size: 14px; margin-bottom: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${title}</h3>
        <iframe width="100%" height="200" src="https://www.youtube.com/embed/${vId}" frameborder="0" allowfullscreen style="border-radius: 8px;"></iframe>
        <div class="video-meta"><span>📅 ${date}</span></div>
        <div style="margin-top: 15px; display: flex; gap: 10px;">
            <button class="dl-btn" style="flex: 1; padding: 10px; cursor: pointer; background: #333; color: #fff; border: none; border-radius: 4px;">Скачать</button>
            <button class="ed-btn" style="flex: 1; padding: 10px; background: #ff0000; color: white; border: none; border-radius: 4px; cursor: pointer;">Редактировать</button>
        </div>
    </div>`;

    item.querySelector('.ed-btn').onclick = () => {
        document.getElementById('videoUrl').value = url;
        attachedVideoName.innerText = title;
        statusFeedback.innerText = "";
        progressContainer.style.display = 'none';
        modal.style.display = 'flex';
    };
    item.querySelector('.dl-btn').onclick = () => { window.location.href = `/download/yt?url=${encodeURIComponent(url)}`; };
    return item;
};

const performSearch = async (tag) => {
    if (!tag) return;
    toggleLoading(true);
    resultsContainer.innerHTML = '';
    saveHistory(tag);
    try {
        const res = await fetch(`/search/YT?tag=${encodeURIComponent(tag)}`);
        const data = await res.json();
        if (data && data.length > 0) {
            data.forEach(v => resultsContainer.appendChild(createResultItem(v)));
        } else {
            resultsContainer.innerHTML = '<p style="color:white; text-align:center;">Ничего не найдено</p>';
        }
    } catch (e) { resultsContainer.innerHTML = '<p style="color:red; text-align:center;">Ошибка сервера</p>'; }
    finally { toggleLoading(false); }
};

searchButton.onclick = () => { if (searchInput.value.trim()) performSearch(searchInput.value.trim()); };
searchInput.onkeypress = (e) => { if (e.key === 'Enter') searchButton.onclick(); };

editorForm.onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submitBtn');
    btn.disabled = true;
    statusFeedback.innerText = "⏳ Обработка...";
    startFakeProgress();
    try {
        const response = await fetch('/process-video', { method: 'POST', body: new FormData(editorForm) });
        if (response.ok) {
            clearInterval(progressInterval);
            progressBar.style.width = '100%';
            statusFeedback.innerText = "✅ Готово!";
            const blob = await response.blob();
            const link = document.createElement('a');
            link.href = window.URL.createObjectURL(blob);
            link.download = "edited_video.mp4";
            link.click();
        } else { statusFeedback.innerText = "❌ Ошибка"; }
    } catch (err) { statusFeedback.innerText = "❌ Ошибка соединения"; }
    finally { btn.disabled = false; }
};

renderHistory();