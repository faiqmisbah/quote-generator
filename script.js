// Database quote akan di-load dari API publik
let quotes = [];
let isLoading = true;
let apiQuotes = [];
let quoteHistory = [];

// Backup quotes minimal untuk fallback
const fallbackQuotes = [
    { text: "Kesuksesan adalah jumlah dari usaha kecil yang diulang hari demi hari.", author: "Robert Collier", category: "motivasi" },
    { text: "Jangan menunggu kesempatan yang sempurna. Ambil momen itu dan jadikan sempurna.", author: "Zig Ziglar", category: "motivasi" },
    { text: "Be yourself. Everyone else is already taken.", author: "Oscar Wilde", category: "keren" },
    { text: "Kebahagiaan bukanlah tujuan, melainkan perjalanan yang harus dinikmati.", author: "Buddha", category: "senang" },
    { text: "Cinta sejati bukan tentang kesempurnaan. Tapi tentang menerima ketidaksempurnaan.", author: "Nicholas Sparks", category: "cinta" },
    { text: "Terkadang, kehilangan seseorang adalah cara terbaik untuk menemukan dirimu sendiri.", author: "Mandy Hale", category: "galau" },
    { text: "Investasi terbaik yang bisa kamu lakukan adalah pada dirimu sendiri.", author: "Warren Buffett", category: "self-improvement" }
];

// Gradient backgrounds mapping
const backgroundGradients = {
    'gradient-1': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'gradient-2': 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    'gradient-3': 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    'gradient-4': 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    'gradient-5': 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    'gradient-6': 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
    'gradient-7': 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
    'gradient-8': 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
    'gradient-9': 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
    'gradient-10': 'linear-gradient(135deg, #ff6e7f 0%, #bfe9ff 100%)',
    'gradient-11': 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)',
    'gradient-12': 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)',
    'dark-elegant': 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
    'minimalist': 'linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%)'
};

// Load quotes dari API publik dengan caching
async function loadQuotes() {
    try {
        // Cek cache localStorage dulu
        const cachedQuotes = localStorage.getItem('cachedQuotes');
        const cacheTime = localStorage.getItem('cacheTime');
        const now = new Date().getTime();
        
        // Jika cache masih valid (< 24 jam), pakai cache
        if (cachedQuotes && cacheTime && (now - parseInt(cacheTime)) < 86400000) {
            quotes = JSON.parse(cachedQuotes);
            console.log('✅ Using cached quotes');
            isLoading = false;
            filterQuotes(selectedCategory);
            displayQuote();
            return;
        }
        
        // Fetch dari API publik (quotable.io - gratis & reliable)
        console.log('📡 Fetching quotes from API...');
        
        // Fetch multiple pages untuk dapat lebih banyak quote
        const promises = [];
        for (let i = 1; i <= 10; i++) {
            promises.push(
                fetch(`https://api.quotable.io/quotes?page=${i}&limit=50`)
                    .then(res => res.json())
                    .catch(() => null)
            );
        }
        
        const results = await Promise.all(promises);
        apiQuotes = [];
        
        results.forEach(data => {
            if (data && data.results) {
                data.results.forEach(quote => {
                    // Kategorisasi otomatis berdasarkan tags atau content
                    let category = 'motivasi'; // default
                    
                    const tags = quote.tags ? quote.tags.join(' ').toLowerCase() : '';
                    const content = quote.content.toLowerCase();
                    
                    if (tags.includes('love') || tags.includes('friendship') || content.includes('love') || content.includes('heart')) {
                        category = 'cinta';
                    } else if (tags.includes('happiness') || tags.includes('humor') || content.includes('happy') || content.includes('smile') || content.includes('joy')) {
                        category = 'senang';
                    } else if (tags.includes('wisdom') || tags.includes('self') || content.includes('grow') || content.includes('learn') || content.includes('improve')) {
                        category = 'self-improvement';
                    } else if (tags.includes('inspirational') || tags.includes('success') || content.includes('success') || content.includes('achieve')) {
                        category = 'motivasi';
                    } else if (content.includes('pain') || content.includes('sad') || content.includes('loss') || content.includes('alone')) {
                        category = 'galau';
                    } else if (tags.includes('famous-quotes') || content.includes('be yourself') || content.includes('unique')) {
                        category = 'keren';
                    }
                    
                    apiQuotes.push({
                        text: quote.content,
                        author: quote.author,
                        category: category
                    });
                });
            }
        });
        
        if (apiQuotes.length > 0) {
            quotes = apiQuotes;
            // Cache ke localStorage
            localStorage.setItem('cachedQuotes', JSON.stringify(quotes));
            localStorage.setItem('cacheTime', now.toString());
            console.log(`✅ Loaded ${quotes.length} quotes from API`);
            showToast(`${quotes.length} quote berhasil dimuat dari API! 🌐`);
        } else {
            throw new Error('No quotes from API');
        }
        
    } catch (error) {
        console.error('❌ Error loading from API, using fallback:', error);
        // Gunakan fallback jika API gagal
        quotes = fallbackQuotes;
        showToast('Menggunakan quote offline 📴');
    } finally {
        isLoading = false;
        filterQuotes(selectedCategory);
        
        // Update total quotes display
        if (totalQuotesEl) {
            totalQuotesEl.textContent = quotes.length;
        }
        
        displayQuote();
    }
}

// Variabel
let currentQuoteIndex = -1;
let quoteCount = 0;
let selectedCategory = 'semua';
let filteredQuotes = quotes;
let currentGradient = 'gradient-1';
let selectedFont = 'Playfair Display';
let selectedFontColor = '#ffffff';
let selectedBackground = 'gradient-1';
let selectedSize = 'desktop';
let bubbleShown = false;

// Elemen DOM
const quoteText = document.getElementById('quoteText');
const quoteAuthor = document.getElementById('quoteAuthor');
const categoryBadge = document.getElementById('categoryBadge');
const newQuoteBtn = document.getElementById('newQuoteBtn');
const copyBtn = document.getElementById('copyBtn');
const shareBtn = document.getElementById('shareBtn');
const quoteCounter = document.getElementById('quoteCounter');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');
const categoryItems = document.querySelectorAll('.category-item');
const themeToggle = document.getElementById('themeToggle');
const downloadBtn = document.getElementById('downloadBtn');
const downloadModal = document.getElementById('downloadModal');
const closeModal = document.getElementById('closeModal');
const confirmDownload = document.getElementById('confirmDownload');
const previewCanvas = document.getElementById('previewCanvas');
const sizeBtns = document.querySelectorAll('.size-btn');
const fontBtns = document.querySelectorAll('.font-btn');
const colorBtns = document.querySelectorAll('.color-btn');
const bgBtns = document.querySelectorAll('.bg-btn');
const bubblePrompt = document.getElementById('bubblePrompt');
const closeBubble = document.getElementById('closeBubble');
const historyList = document.getElementById('historyList');
const totalQuotesEl = document.getElementById('totalQuotes');

// Fungsi untuk filter quote berdasarkan kategori
function filterQuotes(category) {
    selectedCategory = category;
    if (category === 'semua') {
        filteredQuotes = quotes;
    } else {
        filteredQuotes = quotes.filter(quote => quote.category === category);
    }
    currentQuoteIndex = -1; // Reset index
    
    // Update total quotes display
    if (totalQuotesEl) {
        totalQuotesEl.textContent = filteredQuotes.length;
    }
}

// Fungsi untuk mendapatkan quote random dari kategori yang dipilih
function getRandomQuote() {
    if (filteredQuotes.length === 0) {
        return {
            text: "Tidak ada quote di kategori ini.",
            author: "Quote Generator",
            category: selectedCategory
        };
    }
    
    let randomIndex;
    do {
        randomIndex = Math.floor(Math.random() * filteredQuotes.length);
    } while (randomIndex === currentQuoteIndex && filteredQuotes.length > 1);
    
    currentQuoteIndex = randomIndex;
    return filteredQuotes[randomIndex];
}

// Fungsi untuk menampilkan quote
function displayQuote() {
    if (isLoading) {
        quoteText.textContent = 'Loading quotes...';
        quoteAuthor.textContent = '- Please wait';
        categoryBadge.textContent = '⏳ Loading';
        return;
    }
    
    const quote = getRandomQuote();
    
    // Add to history
    addToHistory(quote);
    
    // Update quote dengan animasi
    quoteText.style.animation = 'none';
    quoteAuthor.style.animation = 'none';
    
    setTimeout(() => {
        quoteText.textContent = quote.text;
        quoteAuthor.textContent = `- ${quote.author}`;
        
        // Update badge dengan nama kategori yang lebih baik
        const categoryNames = {
            'galau': '💔 Galau',
            'senang': '😊 Senang',
            'self-improvement': '🚀 Self Improvement',
            'keren': '😎 Keren',
            'motivasi': '💪 Motivasi',
            'cinta': '❤️ Cinta',
            'semua': '✨ Semua'
        };
        categoryBadge.textContent = categoryNames[quote.category] || quote.category;
        
        quoteText.style.animation = 'slideIn 0.5s ease';
        quoteAuthor.style.animation = 'slideIn 0.5s ease 0.2s backwards';
        
        // Update counter
        quoteCount++;
        quoteCounter.textContent = quoteCount;
        
        // Ganti background gradient
        changeGradient();
        
        // Show bubble prompt after 2nd quote
        if (quoteCount === 2 && !bubbleShown) {
            setTimeout(() => {
                bubblePrompt.classList.add('show');
                bubbleShown = true;
            }, 1000);
        }
    }, 100);
}

// Fungsi untuk mengganti gradient background
function changeGradient() {
    const gradients = ['gradient-1', 'gradient-2', 'gradient-3', 'gradient-4', 'gradient-5', 'gradient-6', 'gradient-7', 'gradient-8', 'gradient-9', 'gradient-10', 'gradient-11', 'gradient-12'];
    
    // Hapus semua gradient class yang lama
    gradients.forEach(gradient => {
        document.body.classList.remove(gradient);
    });
    
    // Tambah gradient class yang baru (tanpa menghapus dark-mode)
    currentGradient = gradients[Math.floor(Math.random() * gradients.length)];
    document.body.classList.add(currentGradient);
}

// Fungsi untuk add ke history
function addToHistory(quote) {
    // Jangan tambahkan quote yang sama berturut-turut
    if (quoteHistory.length > 0 && 
        quoteHistory[0].text === quote.text && 
        quoteHistory[0].author === quote.author) {
        return;
    }
    
    // Add ke awal array
    quoteHistory.unshift({
        text: quote.text,
        author: quote.author,
        category: quote.category
    });
    
    // Limit ke 10 history terakhir
    if (quoteHistory.length > 10) {
        quoteHistory = quoteHistory.slice(0, 10);
    }
    
    // Update tampilan history
    renderHistory();
}

// Fungsi untuk render history
function renderHistory() {
    if (quoteHistory.length === 0) {
        historyList.innerHTML = '<p class="empty-history">Belum ada riwayat</p>';
        return;
    }
    
    historyList.innerHTML = quoteHistory.map((quote, index) => `
        <div class="history-item" data-index="${index}">
            <div class="history-quote">"${quote.text}"</div>
            <div class="history-author">- ${quote.author}</div>
        </div>
    `).join('');
    
    // Add event listener ke setiap history item
    document.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', () => {
            const index = parseInt(item.getAttribute('data-index'));
            restoreQuote(index);
        });
    });
}

// Fungsi untuk restore quote dari history
function restoreQuote(index) {
    const quote = quoteHistory[index];
    
    quoteText.style.animation = 'none';
    quoteAuthor.style.animation = 'none';
    
    setTimeout(() => {
        quoteText.textContent = quote.text;
        quoteAuthor.textContent = `- ${quote.author}`;
        
        const categoryNames = {
            'galau': '💔 Galau',
            'senang': '😊 Senang',
            'self-improvement': '🚀 Self Improvement',
            'keren': '😎 Keren',
            'motivasi': '💪 Motivasi',
            'cinta': '❤️ Cinta'
        };
        categoryBadge.textContent = categoryNames[quote.category] || quote.category;
        
        quoteText.style.animation = 'slideIn 0.5s ease';
        quoteAuthor.style.animation = 'slideIn 0.5s ease 0.2s backwards';
        
        showToast('Quote dari riwayat dimuat! 🕐');
    }, 100);
}

// Fungsi untuk copy quote
function copyQuote() {
    if (filteredQuotes.length === 0 || currentQuoteIndex === -1) {
        showToast('Belum ada quote untuk dicopy 😅');
        return;
    }
    
    const quote = filteredQuotes[currentQuoteIndex];
    const textToCopy = `"${quote.text}" - ${quote.author}`;
    
    navigator.clipboard.writeText(textToCopy).then(() => {
        showToast('Quote berhasil dicopy! 📋');
    }).catch(() => {
        showToast('Gagal copy quote ❌');
    });
}

// Fungsi untuk share quote
function shareQuote() {
    if (filteredQuotes.length === 0 || currentQuoteIndex === -1) {
        showToast('Belum ada quote untuk dishare 😅');
        return;
    }
    
    const quote = filteredQuotes[currentQuoteIndex];
    const textToShare = `"${quote.text}" - ${quote.author}`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Quote Inspiratif',
            text: textToShare,
        }).then(() => {
            showToast('Quote berhasil dishare! 🎉');
        }).catch(() => {
            // User cancelled share
        });
    } else {
        // Fallback: copy to clipboard
        copyQuote();
        showToast('Quote berhasil dicopy untuk dishare! 📋');
    }
}

// Fungsi untuk menampilkan toast notification
function showToast(message) {
    toastMessage.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Fungsi untuk parse gradient CSS
function parseGradient(gradientString) {
    // Extract colors dari gradient string
    const matches = gradientString.match(/#[0-9a-f]{6}/gi);
    if (matches && matches.length >= 2) {
        return {
            color1: matches[0],
            color2: matches[1]
        };
    }
    return { color1: '#667eea', color2: '#764ba2' };
}

// Fungsi untuk load font ke canvas
function loadFontForCanvas(fontFamily) {
    return new Promise((resolve) => {
        if (document.fonts && document.fonts.load) {
            document.fonts.load(`1rem "${fontFamily}"`).then(() => {
                resolve();
            }).catch(() => {
                resolve(); // Resolve even on error
            });
        } else {
            // Fallback: wait a bit for font to load
            setTimeout(resolve, 100);
        }
    });
}

// Fungsi untuk generate wallpaper di canvas
async function generateWallpaper(canvas, size) {
    const ctx = canvas.getContext('2d');
    
    // Set ukuran canvas
    const dimensions = {
        'desktop': { width: 1920, height: 1080 },
        'mobile': { width: 1080, height: 1920 },
        'square': { width: 1080, height: 1080 }
    };
    
    const dim = dimensions[size];
    canvas.width = dim.width;
    canvas.height = dim.height;
    
    // Get current quote (dari display atau history terakhir)
    let quote;
    if (filteredQuotes.length > 0 && currentQuoteIndex !== -1) {
        quote = filteredQuotes[currentQuoteIndex];
    } else if (quoteHistory.length > 0) {
        quote = quoteHistory[0];
    } else {
        quote = fallbackQuotes[0];
    }
    
    // Load font
    await loadFontForCanvas(selectedFont);
    
    // Draw gradient background sesuai pilihan
    const gradientString = backgroundGradients[selectedBackground];
    const colors = parseGradient(gradientString);
    
    const gradient = ctx.createLinearGradient(0, 0, dim.width, dim.height);
    gradient.addColorStop(0, colors.color1);
    gradient.addColorStop(1, colors.color2);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, dim.width, dim.height);
    
    // Add decorative elements
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.arc(dim.width * 0.8, dim.height * 0.2, 200, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dim.width * 0.2, dim.height * 0.8, 150, 0, Math.PI * 2);
    ctx.fill();
    
    // Use selected font color
    const textColor = selectedFontColor;
    const secondaryColor = selectedFontColor + 'dd'; // Add transparency for author
    
    // Draw quote icon
    ctx.font = `${dim.width * 0.08}px Arial`;
    ctx.fillStyle = selectedFontColor + '33'; // 20% opacity
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('❝', dim.width * 0.5, dim.height * 0.3);
    
    // Draw quote text dengan word wrap menggunakan font pilihan
    ctx.fillStyle = textColor;
    ctx.font = `bold ${dim.width * 0.032}px "${selectedFont}", "Segoe UI", Arial, sans-serif`;
    
    const maxWidth = dim.width * 0.8;
    const lineHeight = dim.width * 0.05;
    const words = quote.text.split(' ');
    let line = '';
    let y = dim.height * 0.45;
    
    for (let i = 0; i < words.length; i++) {
        const testLine = line + words[i] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && i > 0) {
            ctx.fillText(line, dim.width / 2, y);
            line = words[i] + ' ';
            y += lineHeight;
        } else {
            line = testLine;
        }
    }
    ctx.fillText(line, dim.width / 2, y);
    
    // Author menggunakan font pilihan
    ctx.font = `${dim.width * 0.024}px "${selectedFont}", "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = secondaryColor;
    ctx.fillText(`- ${quote.author}`, dim.width / 2, y + lineHeight * 1.8);
    
    // Category badge - pojok kanan atas
    const categoryNames = {
        'galau': '💔 Galau',
        'senang': '😊 Senang',
        'self-improvement': '🚀 Self Improvement',
        'keren': '😎 Keren',
        'motivasi': '💪 Motivasi',
        'cinta': '❤️ Cinta'
    };
    
    ctx.font = `${dim.width * 0.012}px "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = selectedFontColor + '80'; // 50% opacity
    ctx.textAlign = 'right';
    ctx.fillText(categoryNames[quote.category] || quote.category, dim.width - 40, 40);
    
    // Watermark dengan nama creator - pojok kiri bawah
    ctx.font = `${dim.width * 0.01}px "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = selectedFontColor + '50'; // 30% opacity
    ctx.textAlign = 'left';
    ctx.fillText('✨ Quote Generator by Faiq Misbah Yazdi', 40, dim.height - 30);
}

// Fungsi untuk show modal download
function showDownloadModal() {
    if (filteredQuotes.length === 0 && quoteHistory.length === 0) {
        showToast('Belum ada quote untuk di-download 😅');
        return;
    }
    
    downloadModal.classList.add('show');
    generateWallpaper(previewCanvas, selectedSize);
}

// Fungsi untuk close modal
function closeDownloadModal() {
    downloadModal.classList.remove('show');
}

// Fungsi untuk download wallpaper
async function downloadWallpaper() {
    const canvas = document.createElement('canvas');
    await generateWallpaper(canvas, selectedSize);
    
    // Convert to blob and download
    canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `quote-wallpaper-${selectedSize}-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showToast('Wallpaper berhasil didownload! 🎉');
        closeDownloadModal();
    }, 'image/png');
}

// Fungsi untuk toggle dark/light mode
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    
    // Simpan preferensi ke localStorage
    const isDarkMode = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDarkMode);
    
    // Show toast
    const message = isDarkMode ? 'Mode Gelap Aktif 🌙' : 'Mode Terang Aktif ☀️';
    showToast(message);
}

// Load tema yang tersimpan saat halaman dimuat
function loadTheme() {
    const savedTheme = localStorage.getItem('darkMode');
    if (savedTheme === 'true') {
        document.body.classList.add('dark-mode');
    }
}

// Event listeners untuk tombol kategori (sidebar)
categoryItems.forEach(btn => {
    btn.addEventListener('click', () => {
        // Remove active class dari semua button
        categoryItems.forEach(b => b.classList.remove('active'));
        // Add active class ke button yang diklik
        btn.classList.add('active');
        
        // Filter quotes berdasarkan kategori
        const category = btn.getAttribute('data-category');
        filterQuotes(category);
        
        // Tampilkan quote baru
        displayQuote();
        
        // Show toast
        const categoryNames = {
            'semua': 'Semua Quote',
            'galau': 'Quote Galau',
            'senang': 'Quote Senang',
            'self-improvement': 'Quote Self Improvement',
            'keren': 'Quote Keren',
            'motivasi': 'Quote Motivasi',
            'cinta': 'Quote Cinta'
        };
        showToast(`Menampilkan ${categoryNames[category]} ✨`);
    });
});

// Event listeners untuk tombol aksi
newQuoteBtn.addEventListener('click', displayQuote);
copyBtn.addEventListener('click', copyQuote);
shareBtn.addEventListener('click', shareQuote);
themeToggle.addEventListener('click', toggleTheme);
downloadBtn.addEventListener('click', showDownloadModal);
closeModal.addEventListener('click', closeDownloadModal);
confirmDownload.addEventListener('click', downloadWallpaper);
closeBubble.addEventListener('click', () => {
    bubblePrompt.classList.remove('show');
});

// Event listener untuk pilih ukuran
sizeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        sizeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSize = btn.getAttribute('data-size');
        generateWallpaper(previewCanvas, selectedSize);
    });
});

// Event listener untuk pilih font
fontBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        fontBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedFont = btn.getAttribute('data-font');
        generateWallpaper(previewCanvas, selectedSize);
    });
});

// Event listener untuk pilih warna font
colorBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        colorBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedFontColor = btn.getAttribute('data-color');
        generateWallpaper(previewCanvas, selectedSize);
    });
});

// Event listener untuk pilih background
bgBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        bgBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedBackground = btn.getAttribute('data-bg');
        generateWallpaper(previewCanvas, selectedSize);
    });
});

// Close modal saat klik di luar
downloadModal.addEventListener('click', (e) => {
    if (e.target === downloadModal) {
        closeDownloadModal();
    }
});

// Keyboard shortcut
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !downloadModal.classList.contains('show')) {
        e.preventDefault();
        displayQuote();
    }
    if (e.key === 'Escape' && downloadModal.classList.contains('show')) {
        closeDownloadModal();
    }
});

// Load tema dan quote pertama saat halaman dimuat
window.addEventListener('load', () => {
    loadTheme();
    renderHistory(); // Render empty history
    loadQuotes(); // Load quotes dari API
});
