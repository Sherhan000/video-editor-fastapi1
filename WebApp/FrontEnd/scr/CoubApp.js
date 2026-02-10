const platform = 'Coub';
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

const toggleLoading = (s) => { loadingOverlay.style.display = s ? 'flex' : 'none'; };

const saveHistory = (q) => {
    let h = JSON.parse(localStorage.getItem(`hist_${platform}`)) || [];
    if (!h.includes(q)) { 
        h.unshift(q); 
        if (h.length > 8) h.pop(); 
        localStorage.setItem(`hist_${platform}`, JSON.stringify(h)); 
    }
    renderHistory();
};

const renderHistory = () => {
    let h = JSON.parse(localStorage.getItem(`hist_${platform}`)) || [];
    historyContainer.innerHTML = h.map(q => `<span class="history-item">${q}</span>`).join('');
    document.querySelectorAll('.history-item').forEach(el => el.onclick = () => { 
        searchInput.value = el.innerText; 
        performSearch(el.innerText); 
    });
};

closeModal.onclick = () => modal.style.display = 'none';
window.onclick = (e) => { if (e.target == modal) modal.style.display = 'none'; };

let progInt;
const startProgress = () => {
    progressContainer.style.display = 'block';
    let w = 0; progressBar.style.width = '0%';
    progInt = setInterval(() => {
        if (w >= 90) clearInterval(progInt);
        else { w += Math.random() * 5; progressBar.style.width = Math.min(w, 90) + '%'; }
    }, 600);
};

const createResultItem = (url) => {
    const item = document.createElement('div');
    item.className = 'result-item';
    const fileName = url.split('/').pop();

    item.innerHTML = `
    <div class="video-box" style="border: 1px solid #444; padding: 15px; border-radius: 10px; background: #1a1a1a; margin-bottom: 20px;">
        <h3 style="color: #eee; font-size: 12px; margin-bottom: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${fileName}</h3>
        <video width="100%" height="auto" controls loop style="border-radius: 8px; background: #000; max-height: 350px;">
            <source src="${url}" type="video/mp4">
        </video>
        <div style="margin-top: 15px; display: flex; gap: 10px;">
            <button class="dl-btn" style="flex: 1; padding: 10px; cursor: pointer; background: #444; color: white; border: none; border-radius: 4px;">Скачать</button>
            <button class="ed-btn" style="flex: 1; padding: 10px; background: #3498db; color: white; border: none; border-radius: 4px; cursor: pointer;">Редактировать</button>
        </div>
    </div>`;

    item.querySelector('.ed-btn').onclick = () => {
        document.getElementById('videoUrl').value = url;
        attachedVideoName.innerText = fileName;
        statusFeedback.innerText = "";
        progressContainer.style.display = 'none';
        modal.style.display = 'flex';
    };

    item.querySelector('.dl-btn').onclick = () => {
        const a = document.createElement('a');
        a.href = url;
        a.download = 'coub_video.mp4';
        a.target = '_blank';
        a.click();
    };

    return item;
};

const performSearch = async (query) => {
    if (query.length < 2) return;
    toggleLoading(true);
    resultsContainer.innerHTML = '';
    saveHistory(query);
    try {
        const r = await fetch(`/search/Coub?tag=${encodeURIComponent(query)}`);
        const data = await r.json();
        if (data && data.length) data.forEach(url => resultsContainer.appendChild(createResultItem(url)));
        else resultsContainer.innerHTML = '<p style="color:#ccc; text-align:center;">Coub не найдены</p>';
    } catch (e) { resultsContainer.innerHTML = '<p style="color:red; text-align:center;">Ошибка API</p>'; }
    finally { toggleLoading(false); }
};

searchButton.onclick = () => performSearch(searchInput.value.trim());
searchInput.onkeypress = (e) => { if (e.key === 'Enter') performSearch(searchInput.value.trim()); };

editorForm.onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submitBtn');
    btn.disabled = true;
    statusFeedback.innerText = "⏳ Рендеринг Coub...";
    startProgress();
    try {
        const r = await fetch('/process-video', { method: 'POST', body: new FormData(editorForm) });
        if (r.ok) {
            clearInterval(progInt); progressBar.style.width = '100%';
            statusFeedback.innerText = "✅ Готово!";
            const b = await r.blob();
            const l = document.createElement('a');
            l.href = window.URL.createObjectURL(b);
            l.download = "coub_result.mp4";
            l.click();
        } else statusFeedback.innerText = "❌ Ошибка рендеринга";
    } catch (err) { statusFeedback.innerText = "❌ Ошибка сети"; }
    finally { btn.disabled = false; }
};

renderHistory();