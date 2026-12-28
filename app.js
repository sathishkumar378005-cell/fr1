// Latha Oil Mill - Modern Reactive E-Commerce Application Engine
(function () {
  'use strict';

  // --- Global Application State ---
  const state = {
    lang: localStorage.getItem('lom_lang') || 'en',
    currentTab: 'home',
    selectedCategory: 'all',
    searchQuery: '',
    sortBy: 'default',
    products: [],
    loadingProducts: true,
    cart: JSON.parse(localStorage.getItem('lom_cart') || '[]'),
    cartOpen: false,
    checkoutOpen: false,
    activeProductModal: null,
    pincode: localStorage.getItem('lom_pincode') || '',
    shippingRates: null,
    selectedCourier: null,
    appliedCoupon: null,
    couponError: '',
    externalUseAcknowledged: false,
    activeOrderConfirmation: null,
    
    // Auth & Admin State
    user: JSON.parse(localStorage.getItem('lom_user') || 'null'),
    adminToken: localStorage.getItem('lom_admin_token') || null,
    adminStats: null,
    adminOrders: [],
    adminTab: 'orders',
    editingProduct: null,
    shippingSettings: null,

    // WhatsApp Chatbot State
    whatsappBotOpen: false,
    whatsappTyping: false,
    whatsappMessages: [
      {
        id: 1,
        sender: 'bot',
        text: 'Vanakkam! 🙏 Welcome to *Latha Oil Mill (Prop: Kumar)*, Villianur Market, Puducherry.\n\nI am your WhatsApp Mill Assistant. How can I assist you today?\n\n1️⃣ View Oil Catalog & Prices\n2️⃣ Track My Order (AWB Status)\n3️⃣ Check Delivery Pincode & Rates\n4️⃣ Store Location, Timings & Google Map\n5️⃣ Connect directly with Kumar\n6️⃣ Non-Edible / External Use Advice\n\nType any option number or ask any question!',
        time: 'Just now',
        quickReplies: ['1. Oil Prices', '2. Track Order', '3. Check Pincode', '4. Mill Location', '5. Talk to Kumar']
      }
    ],

    // Feedback Toast
    toast: null
  };

  const API_BASE = window.location.origin.includes('5000') 
    ? window.location.origin 
    : 'http://localhost:5000';

  // --- Helper Functions ---
  function t(key) {
    if (typeof translations !== 'undefined' && translations[state.lang] && translations[state.lang][key]) {
      return translations[state.lang][key];
    }
    return key;
  }

  function formatCurrency(amount) {
    return '₹' + Number(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  }

  function showToast(message, type = 'success') {
    state.toast = { message, type };
    renderToast();
    setTimeout(() => {
      state.toast = null;
      renderToast();
    }, 3800);
  }

  function saveCart() {
    localStorage.setItem('lom_cart', JSON.stringify(state.cart));
    renderHeader();
    renderCartDrawer();
  }

  // --- API Communications ---
  async function fetchProducts() {
    state.loadingProducts = true;
    renderProducts();
    try {
      const res = await fetch(`${API_BASE}/api/products`);
      const data = await res.json();
      if (data.success) {
        state.products = data.products;
      }
    } catch (err) {
      console.warn('API fetch products failed, using embedded fallback products', err);
      // Fallback if accessed as a direct file or server offline
      if (typeof initialProducts !== 'undefined') {
        state.products = initialProducts;
      }
    } finally {
      state.loadingProducts = false;
      renderProducts();
      renderBestSellers();
    }
  }

  async function calculateShippingRates(pincodeToUse) {
    const pin = pincodeToUse || state.pincode;
    if (!pin || String(pin).trim().length !== 6) return null;

    try {
      const res = await fetch(`${API_BASE}/api/shipping/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pincode: pin, items: state.cart })
      });
      const data = await res.json();
      if (data.success) {
        state.shippingRates = data;
        state.selectedCourier = data.couriers[0]; // default cheapest
        localStorage.setItem('lom_pincode', pin);
        return data;
      }
    } catch (e) {
      console.error('Shipping calculation error:', e);
    }
    return null;
  }

  // --- Cart Calculations ---
  function getCartWeight() {
    let weight = 0;
    state.cart.forEach(item => {
      weight += (Number(item.shippingWeightKg) || 0.5) * (item.quantity || 1);
    });
    return Math.round((weight + (weight > 0 ? 0.15 : 0)) * 100) / 100;
  }

  function getCartSubtotal() {
    return state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }

  function hasNonEdibleItems() {
    return state.cart.some(item => item.isExternalUseOnly);
  }

  function getDeliveryCharge() {
    if (!state.cart.length) return 0;
    if (state.selectedCourier && state.selectedCourier.rate) {
      return Number(state.selectedCourier.rate);
    }
    return 60; // default estimated
  }

  function getDiscountAmount() {
    if (!state.appliedCoupon) return 0;
    return Number(state.appliedCoupon.discount || 0);
  }

  function getGrandTotal(paymentMethod = 'prepaid') {
    const subtotal = getCartSubtotal();
    const discount = getDiscountAmount();
    const delivery = getDeliveryCharge();
    const codFee = (paymentMethod === 'cod') ? (state.shippingRates?.codFee || 40) : 0;
    return Math.max(0, subtotal - discount) + delivery + codFee;
  }

  // --- Render Components ---

  function renderHeader() {
    const headerContainer = document.getElementById('header-container');
    if (!headerContainer) return;

    const totalQty = state.cart.reduce((sum, i) => sum + i.quantity, 0);

    headerContainer.innerHTML = `
      <!-- Top Announcement Bar -->
      <div class="bg-amber-900 text-amber-100 text-xs py-2 px-4">
        <div class="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <div class="flex items-center gap-4">
            <span>✨ <strong>${t('traditionalProcess')}</strong></span>
            <span class="hidden md:inline">•</span>
            <span class="hidden md:inline">${t('fssaiLicense')}</span>
          </div>
          <div class="flex items-center gap-4">
            <a href="tel:9514761496" class="hover:underline flex items-center gap-1 font-semibold text-amber-200">
              📞 9514761496
            </a>
            <span class="border-l border-amber-700 pl-3">
              <button id="lang-toggle-btn" class="font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-800 hover:bg-amber-700 text-white transition">
                🌐 ${state.lang === 'en' ? 'தமிழ்' : 'English'}
              </button>
            </span>
          </div>
        </div>
      </div>

      <!-- Main Navbar -->
      <nav class="bg-white border-b border-amber-100 sticky top-0 z-30 shadow-sm">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex justify-between items-center h-20">
            <!-- Brand Logo & Title -->
            <div class="flex items-center gap-3 cursor-pointer" onclick="lom.navigate('home')">
              <div class="w-12 h-12 rounded-full bg-amber-700 text-white flex items-center justify-center font-bold text-2xl shadow-md border-2 border-amber-500">
                🛢️
              </div>
              <div>
                <h1 class="text-2xl font-black text-amber-900 tracking-tight font-serif-heading">
                  ${t('brandName')}
                </h1>
                <p class="text-xs text-emerald-800 font-semibold tracking-wide">
                  ${t('proprietor')} • ${t('villianurShop')}
                </p>
              </div>
            </div>

            <!-- Desktop Nav Links -->
            <div class="hidden md:flex items-center space-x-6 text-sm font-semibold text-stone-700">
              <button onclick="lom.navigate('home')" class="hover:text-amber-800 transition ${state.currentTab === 'home' ? 'text-amber-800 border-b-2 border-amber-700 pb-1' : ''}">
                ${t('navHome')}
              </button>
              <button onclick="lom.navigate('shop')" class="hover:text-amber-800 transition ${state.currentTab === 'shop' ? 'text-amber-800 border-b-2 border-amber-700 pb-1' : ''}">
                ${t('navShop')}
              </button>
              <button onclick="lom.navigate('about')" class="hover:text-amber-800 transition ${state.currentTab === 'about' ? 'text-amber-800 border-b-2 border-amber-700 pb-1' : ''}">
                ${t('navAbout')}
              </button>
              <button onclick="lom.navigate('contact')" class="hover:text-amber-800 transition ${state.currentTab === 'contact' ? 'text-amber-800 border-b-2 border-amber-700 pb-1' : ''}">
                ${t('navContact')}
              </button>
              <a href="track.html" target="_blank" class="hover:text-blue-700 transition text-blue-600 flex items-center gap-1 font-bold">
                🔍 Track Order
              </a>
              <button onclick="lom.navigate('admin')" class="hover:text-amber-800 transition text-amber-900 flex items-center gap-1 bg-amber-50 px-3 py-1.5 rounded-md border border-amber-200">
                ⚙️ ${t('navAdmin')}
              </button>
            </div>

            <!-- Action Buttons: WhatsApp & Cart -->
            <div class="flex items-center gap-3">
              <a href="https://wa.me/919514761496?text=Vanakkam%20Kumar%20Sir%2C%20I%20want%20to%20order%20pure%20cold%20pressed%20oils." target="_blank"
                class="hidden sm:inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3 py-2 rounded-lg transition shadow-sm">
                <span>💬 WhatsApp</span>
              </a>

              <button onclick="lom.toggleCart()" class="relative p-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 transition flex items-center gap-2 border border-amber-200">
                <span class="text-xl">🛒</span>
                <span class="hidden sm:inline text-xs font-bold">${t('cart')}</span>
                ${totalQty > 0 ? `
                  <span class="absolute -top-1 -right-1 bg-amber-700 text-white text-xs font-black rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                    ${totalQty}
                  </span>
                ` : ''}
              </button>
            </div>
          </div>
        </div>
      </nav>
    `;

    document.getElementById('lang-toggle-btn')?.addEventListener('click', () => {
      state.lang = state.lang === 'en' ? 'ta' : 'en';
      localStorage.setItem('lom_lang', state.lang);
      renderAll();
    });
  }

  function renderHero() {
    const heroContainer = document.getElementById('hero-section');
    if (!heroContainer) return;

    if (state.currentTab !== 'home') {
      heroContainer.classList.add('hidden');
      return;
    }
    heroContainer.classList.remove('hidden');

    heroContainer.innerHTML = `
      <div class="relative bg-gradient-to-br from-amber-950 via-stone-900 to-amber-900 text-white overflow-hidden py-16 md:py-24">
        <!-- Background Overlay / Pattern -->
        <div class="absolute inset-0 opacity-15 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:16px_16px]"></div>
        
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            <!-- Left Headline -->
            <div class="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div class="inline-flex items-center gap-2 bg-amber-500/20 text-amber-300 border border-amber-400/30 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
                <span>🌱 100% Mara Chekku • Unrefined & Chemical-Free</span>
              </div>
              
              <h1 class="text-3xl sm:text-5xl lg:text-6xl font-black font-serif-heading leading-tight tracking-tight text-amber-50">
                ${state.lang === 'en' ? 'Pure Oils, Traditionally Extracted' : 'மரச்செக்கு மூலம் பாரம்பரியமாக எடுக்கப்பட்ட தூய எண்ணெய்கள்'}
              </h1>

              <p class="text-base sm:text-lg text-amber-100/90 max-w-2xl font-normal leading-relaxed">
                Extracted using indigenous <strong>Vaagai wood mortars</strong> in Villianur Market, Puducherry. Zero sulphur bleaching, no chemical solvent extraction, zero argemone or palm adulteration. Pure nutrition as nature intended.
              </p>

              <!-- Action CTAs -->
              <div class="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-4">
                <button onclick="lom.navigate('shop')" class="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-stone-950 font-black text-sm px-7 py-3.5 rounded-xl shadow-lg hover:shadow-xl transition transform hover:-translate-y-0.5">
                  🛒 ${t('shopNow')} &rarr;
                </button>
                <a href="https://wa.me/919514761496?text=Vanakkam%20Kumar%20Sir%2C%20I%20would%20like%20to%20order%20cold%20pressed%20oils." target="_blank"
                   class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-6 py-3.5 rounded-xl shadow-md transition flex items-center gap-2">
                  <span>💬 ${t('whatsappOrder')}</span>
                </a>
              </div>

              <!-- Trust Pills -->
              <div class="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-amber-200/90 font-medium border-t border-amber-800/60">
                <div class="flex items-center gap-2">
                  <span class="text-emerald-400 text-base">✓</span>
                  <span>FSSAI Lic. 235250010000265</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-amber-400 text-base">✓</span>
                  <span>GST Inclusive Rates</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-emerald-400 text-base">✓</span>
                  <span>Leak-Proof Bottles</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-amber-400 text-base">✓</span>
                  <span>Pan-India Couriers</span>
                </div>
              </div>

            </div>

            <!-- Right Showcase Card -->
            <div class="lg:col-span-5 flex justify-center">
              <div class="relative bg-stone-900/90 border border-amber-500/30 rounded-2xl p-6 shadow-2xl backdrop-blur max-w-md w-full">
                <div class="flex items-center justify-between border-b border-stone-800 pb-3 mb-4">
                  <div class="flex items-center gap-2">
                    <span class="h-3 w-3 rounded-full bg-emerald-500 animate-ping"></span>
                    <span class="text-xs font-bold text-emerald-400 tracking-wider uppercase">Fresh Daily Batch Available</span>
                  </div>
                  <span class="text-xs text-stone-400 font-mono">Villianur, Puducherry</span>
                </div>

                <div class="space-y-3">
                  <div class="flex items-center justify-between p-3 rounded-xl bg-stone-800/60 border border-stone-700/50">
                    <div class="flex items-center gap-3">
                      <span class="text-2xl">🥜</span>
                      <div>
                        <div class="font-bold text-stone-100 text-sm">Groundnut Oil (Cold Pressed)</div>
                        <div class="text-xs text-amber-400 font-semibold">₹240 per litre</div>
                      </div>
                    </div>
                    <span class="badge-fssai text-[10px] px-2 py-0.5 rounded font-bold">FSSAI</span>
                  </div>

                  <div class="flex items-center justify-between p-3 rounded-xl bg-stone-800/60 border border-stone-700/50">
                    <div class="flex items-center gap-3">
                      <span class="text-2xl">🌿</span>
                      <div>
                        <div class="font-bold text-stone-100 text-sm">Gingelly Oil (Nalla Ennai)</div>
                        <div class="text-xs text-amber-400 font-semibold">₹380 per litre</div>
                      </div>
                    </div>
                    <span class="badge-fssai text-[10px] px-2 py-0.5 rounded font-bold">FSSAI</span>
                  </div>

                  <div class="flex items-center justify-between p-3 rounded-xl bg-stone-800/60 border border-stone-700/50">
                    <div class="flex items-center gap-3">
                      <span class="text-2xl">🥥</span>
                      <div>
                        <div class="font-bold text-stone-100 text-sm">Coconut Oil (Sun Copra)</div>
                        <div class="text-xs text-amber-400 font-semibold">₹400 per litre</div>
                      </div>
                    </div>
                    <span class="badge-fssai text-[10px] px-2 py-0.5 rounded font-bold">FSSAI</span>
                  </div>

                  <div class="flex items-center justify-between p-3 rounded-xl bg-amber-950/40 border border-amber-600/30">
                    <div class="flex items-center gap-3">
                      <span class="text-2xl">🪔</span>
                      <div>
                        <div class="font-bold text-amber-200 text-sm">Deepam Pooja Oil</div>
                        <div class="text-xs text-amber-300 font-semibold">₹220 per litre</div>
                      </div>
                    </div>
                    <span class="badge-external-warning text-[9px] px-2 py-0.5 rounded font-bold">External Use</span>
                  </div>
                </div>

                <div class="mt-5 pt-4 border-t border-stone-800 flex justify-between items-center text-xs text-stone-400">
                  <span>Fast live courier dispatch</span>
                  <button onclick="lom.navigate('shop')" class="text-amber-400 font-bold hover:underline">
                    View All 10 Products &rarr;
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    `;
  }

  function renderCategoryTabs() {
    const container = document.getElementById('category-tabs-container');
    if (!container) return;

    const categories = [
      { id: 'all', label: t('allCategories'), icon: '🏷️' },
      { id: 'edible_oils', label: t('edibleOils'), icon: '🍲' },
      { id: 'pooja_oils', label: t('poojaOils'), icon: '🪔' },
      { id: 'medicinal_oils', label: t('medicinalOils'), icon: '🌿' },
      { id: 'raw_products', label: t('rawProducts'), icon: '🥜' }
    ];

    container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-4 py-4 border-b border-stone-200">
        <!-- Tabs -->
        <div class="flex flex-wrap gap-2">
          ${categories.map(c => `
            <button onclick="lom.selectCategory('${c.id}')"
              class="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-1.5 shadow-sm
              ${state.selectedCategory === c.id 
                ? 'bg-amber-800 text-white shadow-md' 
                : 'bg-white hover:bg-amber-50 text-stone-700 border border-stone-200'}">
              <span>${c.icon}</span>
              <span>${c.label}</span>
            </button>
          `).join('')}
        </div>

        <!-- Search Bar -->
        <div class="w-full sm:w-72 relative">
          <input type="text" id="product-search-input"
            placeholder="${state.lang === 'en' ? 'Search oils, seeds, mill items...' : 'எண்ணெய், விதைகளைத் தேட...'}"
            value="${state.searchQuery}"
            class="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-600 focus:border-amber-600">
          <span class="absolute left-3 top-2.5 text-stone-400 text-sm">🔍</span>
          ${state.searchQuery ? `
            <button onclick="lom.clearSearch()" class="absolute right-3 top-2.5 text-stone-400 hover:text-stone-700 text-xs">✕</button>
          ` : ''}
        </div>
      </div>
    `;

    document.getElementById('product-search-input')?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderProducts();
    });
  }

  function renderProducts() {
    const container = document.getElementById('products-grid');
    if (!container) return;

    if (state.loadingProducts) {
      container.innerHTML = `
        <div class="col-span-full py-16 text-center">
          <div class="inline-block animate-spin rounded-full h-10 w-10 border-4 border-amber-600 border-t-transparent mb-3"></div>
          <p class="text-sm text-stone-600 font-semibold">Loading freshly extracted products from Villianur Mill...</p>
        </div>
      `;
      return;
    }

    // Filter products by category and search
    let filtered = [...state.products];
    if (state.selectedCategory !== 'all') {
      filtered = filtered.filter(p => p.category === state.selectedCategory);
    }

    if (state.searchQuery.trim()) {
      const q = state.searchQuery.toLowerCase().trim();
      filtered = filtered.filter(p => 
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.nameTamil && p.nameTamil.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
      );
    }

    if (!filtered.length) {
      container.innerHTML = `
        <div class="col-span-full py-12 text-center bg-white rounded-2xl border border-dashed border-stone-300 p-8">
          <span class="text-4xl">🌾</span>
          <h3 class="text-lg font-bold text-stone-800 mt-2">No products found</h3>
          <p class="text-xs text-stone-500 mt-1">Try switching category tabs or clearing your search term.</p>
          <button onclick="lom.selectCategory('all'); lom.clearSearch();" class="mt-4 px-4 py-2 bg-amber-700 text-white rounded-lg text-xs font-bold">
            Show All Products
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(product => renderProductCard(product)).join('');
  }

  function renderProductCard(product) {
    const displayName = state.lang === 'ta' && product.nameTamil ? product.nameTamil : product.name;
    const defaultVariant = product.variants[0] || {};
    const hasExternalBadge = product.isExternalUseOnly;

    return `
      <div class="oil-card bg-white rounded-2xl border border-stone-200/80 overflow-hidden flex flex-col justify-between shadow-sm hover:border-amber-400">
        <!-- Image & Badges Container -->
        <div class="relative bg-stone-100 aspect-square overflow-hidden cursor-pointer" onclick="lom.openProductModal('${product._id}')">
          <img src="${product.images[0]}" alt="${displayName}" class="w-full h-full object-cover transition duration-300 hover:scale-105" loading="lazy">
          
          <!-- Top Badges -->
          <div class="absolute top-3 left-3 right-3 flex justify-between items-start pointer-events-none">
            ${product.showFssaiBadge ? `
              <span class="badge-fssai text-[11px] font-black px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1 backdrop-blur-sm bg-white/95">
                <span>🍃</span> <span>FSSAI Lic.</span>
              </span>
            ` : '<span></span>'}

            ${hasExternalBadge ? `
              <span class="badge-external-warning text-[10px] font-black px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1 backdrop-blur-sm bg-amber-50">
                <span>⚠️</span> <span>NOT FOR EATING</span>
              </span>
            ` : ''}
          </div>

          <!-- Bottom Unit Price Badge -->
          <div class="absolute bottom-2 left-2 bg-stone-900/80 text-amber-300 text-[11px] font-bold px-2 py-0.5 rounded backdrop-blur">
            ${defaultVariant.unitPriceText || '₹X per unit'}
          </div>
        </div>

        <!-- Body Details -->
        <div class="p-4 sm:p-5 flex-1 flex flex-col justify-between">
          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider text-emerald-800 mb-1">
              ${state.lang === 'ta' && product.categoryNameTamil ? product.categoryNameTamil : product.categoryName}
            </div>

            <h3 class="font-serif-heading font-black text-stone-900 text-base sm:text-lg leading-snug cursor-pointer hover:text-amber-800" onclick="lom.openProductModal('${product._id}')">
              ${displayName}
            </h3>

            ${hasExternalBadge ? `
              <div class="mt-2 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-300/80 px-2 py-1 rounded flex items-center gap-1.5">
                <span>⚠️</span> <span>${t('externalUseOnly')}</span>
              </div>
            ` : ''}

            <!-- Short Description -->
            <p class="text-xs text-stone-600 mt-2 line-clamp-2 leading-relaxed">
              ${state.lang === 'ta' && product.descriptionTamil ? product.descriptionTamil : product.description}
            </p>
          </div>

          <!-- Size Variant Selector & Price -->
          <div class="mt-4 pt-3 border-t border-stone-100">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs text-stone-500 font-semibold">${t('selectSize')}:</span>
              <span class="text-[10px] text-stone-400">HSN: ${product.hsnCode} (GST ${product.gstRate}%)</span>
            </div>

            <select id="variant-select-${product._id}" onchange="lom.onCardVariantChange('${product._id}')"
              class="w-full text-xs font-bold text-stone-800 bg-stone-50 border border-stone-300 rounded-lg p-2 focus:ring-2 focus:ring-amber-600 focus:outline-none">
              ${product.variants.map((v, idx) => `
                <option value="${v.id}" data-price="${v.price}" data-unit="${v.unitPriceText}" data-stock="${v.stock}">
                  ${v.size} — ₹${v.price} (${v.unitPriceText})
                </option>
              `).join('')}
            </select>

            <!-- Price and Add to Cart Button -->
            <div class="mt-4 flex items-center justify-between gap-3">
              <div>
                <span class="text-xs text-stone-400 block">${t('gstIncluded')}</span>
                <span id="card-price-${product._id}" class="text-xl font-black text-amber-900 font-serif-heading">
                  ₹${defaultVariant.price}
                </span>
              </div>

              <button onclick="lom.addSelectedCardVariantToCart('${product._id}')"
                class="flex-1 bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs sm:text-sm py-2.5 px-3 rounded-xl transition shadow flex items-center justify-center gap-1.5">
                <span>🛒</span> <span>${t('addToCart')}</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    `;
  }

  function renderBestSellers() {
    const container = document.getElementById('bestsellers-grid');
    if (!container) return;

    const bestSellers = state.products.filter(p => p.isBestSeller).slice(0, 4);
    if (!bestSellers.length) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = bestSellers.map(p => renderProductCard(p)).join('');
  }

  // --- Product Detail Modal ---
  function renderProductModal() {
    const container = document.getElementById('product-modal-container');
    if (!container) return;

    const product = state.activeProductModal;
    if (!product) {
      container.innerHTML = '';
      container.classList.add('hidden');
      return;
    }

    container.classList.remove('hidden');
    const displayName = state.lang === 'ta' && product.nameTamil ? product.nameTamil : product.name;
    const selectedVariant = product.variants[0] || {};

    container.innerHTML = `
      <div class="fixed inset-0 z-50 overflow-y-auto drawer-backdrop flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-stone-200 relative animate-in fade-in zoom-in-95 duration-200">
          
          <!-- Close Button -->
          <button onclick="lom.closeProductModal()" class="absolute top-4 right-4 z-10 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-full h-9 w-9 flex items-center justify-center font-bold text-sm shadow">
            ✕
          </button>

          <div class="grid grid-cols-1 md:grid-cols-2">
            <!-- Left Image -->
            <div class="bg-stone-100 p-6 flex flex-col items-center justify-center relative">
              <img src="${product.images[0]}" alt="${displayName}" class="max-h-80 w-auto object-contain rounded-2xl shadow-sm">
              ${product.showFssaiBadge ? `
                <div class="mt-4 badge-fssai text-xs font-bold px-3 py-1 rounded-full">
                  🍃 FSSAI Certified: ${product.fssaiNumber}
                </div>
              ` : ''}
              ${product.isExternalUseOnly ? `
                <div class="mt-4 badge-external-warning text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                  <span>⚠️</span> <span>${t('externalUseOnly')}</span>
                </div>
              ` : ''}
            </div>

            <!-- Right Info & Actions -->
            <div class="p-6 md:p-8 flex flex-col justify-between space-y-4">
              <div>
                <span class="text-xs font-bold uppercase text-emerald-800 tracking-wider">
                  ${product.categoryName}
                </span>
                <h2 class="text-2xl font-black font-serif-heading text-stone-900 mt-1">
                  ${displayName}
                </h2>
                
                <div class="mt-2 flex items-center gap-3">
                  <div class="text-amber-500 text-sm">★★★★★</div>
                  <span class="text-xs text-stone-500 font-semibold">${product.rating} (${product.reviewsCount} verified reviews)</span>
                </div>

                <p class="text-xs text-stone-600 mt-3 leading-relaxed">
                  ${state.lang === 'ta' && product.descriptionTamil ? product.descriptionTamil : product.description}
                </p>

                <!-- Extraction Method Note -->
                <div class="mt-3 bg-amber-50/70 border border-amber-200/60 p-3 rounded-xl text-xs text-amber-900">
                  <strong>🪵 Extraction Method:</strong> ${product.extractionMethod}
                </div>

                <!-- Variant Selector -->
                <div class="mt-4">
                  <label class="text-xs font-bold text-stone-700 block mb-1.5">${t('selectSize')}:</label>
                  <div class="grid grid-cols-2 gap-2" id="modal-variants-grid">
                    ${product.variants.map((v, i) => `
                      <button onclick="lom.selectModalVariant('${product._id}', '${v.id}')"
                        id="modal-var-btn-${v.id}"
                        class="p-2.5 rounded-xl border text-left text-xs transition ${i === 0 ? 'border-amber-600 bg-amber-50/50 font-bold' : 'border-stone-200 hover:border-amber-300'}">
                        <div class="font-bold text-stone-900">${v.size}</div>
                        <div class="text-amber-800 font-black">₹${v.price}</div>
                        <div class="text-[10px] text-stone-400">${v.unitPriceText}</div>
                      </button>
                    `).join('')}
                  </div>
                </div>

                <!-- Pincode Check for Delivery Rate & Date -->
                <div class="mt-4 pt-3 border-t border-stone-100">
                  <label class="text-[11px] font-bold text-stone-600 block mb-1">Check Pincode for Courier Delivery:</label>
                  <div class="flex gap-2">
                    <input type="text" id="modal-pincode-input" maxlength="6" value="${state.pincode}" placeholder="e.g. 605110"
                      class="flex-1 text-xs border border-stone-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-amber-600">
                    <button onclick="lom.checkModalPincode()" class="bg-stone-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-stone-900">
                      Check
                    </button>
                  </div>
                  <div id="modal-pincode-result" class="text-xs mt-1.5 text-stone-600"></div>
                </div>

              </div>

              <!-- Price & Add Button -->
              <div class="pt-4 border-t border-stone-100 flex items-center justify-between gap-4">
                <div>
                  <div class="text-[11px] text-stone-400">${t('gstIncluded')}</div>
                  <div id="modal-active-price" class="text-2xl font-black text-amber-900 font-serif-heading">
                    ₹${selectedVariant.price}
                  </div>
                </div>

                <button onclick="lom.addActiveModalVariantToCart()"
                  class="flex-1 bg-amber-700 hover:bg-amber-800 text-white font-bold text-sm py-3 px-6 rounded-xl shadow-md transition">
                  🛒 ${t('addToCart')}
                </button>
              </div>

            </div>
          </div>

        </div>
      </div>
    `;
  }

  // --- Cart Drawer Component ---
  function renderCartDrawer() {
    const container = document.getElementById('cart-drawer-container');
    if (!container) return;

    if (!state.cartOpen) {
      container.innerHTML = '';
      container.classList.add('hidden');
      return;
    }

    container.classList.remove('hidden');

    const subtotal = getCartSubtotal();
    const totalWeight = getCartWeight();
    const hasExternal = hasNonEdibleItems();
    const delivery = getDeliveryCharge();
    const discount = getDiscountAmount();
    const grandTotal = getGrandTotal();

    container.innerHTML = `
      <div class="fixed inset-0 z-50 overflow-hidden drawer-backdrop">
        <div class="absolute inset-0" onclick="lom.toggleCart()"></div>

        <div class="fixed inset-y-0 right-0 max-w-full flex pl-10">
          <div class="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between">
            
            <!-- Header -->
            <div class="p-5 border-b border-stone-200 flex items-center justify-between bg-amber-50/50">
              <div class="flex items-center gap-2">
                <span class="text-2xl">🛒</span>
                <div>
                  <h3 class="font-bold text-stone-900 text-base font-serif-heading">${t('cart')}</h3>
                  <span class="text-xs text-stone-500 font-medium">Packed Weight: <strong>${totalWeight} kg</strong> (density 0.92 kg/L)</span>
                </div>
              </div>
              <button onclick="lom.toggleCart()" class="text-stone-400 hover:text-stone-700 text-lg font-bold p-1">
                ✕
              </button>
            </div>

            <!-- Items Scrollable Body -->
            <div class="p-5 flex-1 overflow-y-auto space-y-4">
              
              <!-- External Use Alert Banner if any non-edible in cart -->
              ${hasExternal ? `
                <div class="p-3 bg-amber-50 border-l-4 border-amber-500 rounded text-xs text-amber-900 space-y-1">
                  <div class="font-bold flex items-center gap-1">
                    <span>⚠️</span> <span>Non-Edible Products in Cart:</span>
                  </div>
                  <p class="leading-relaxed">
                    Cart contains Pooja or Medicinal oils intended strictly for <em>external use only</em>. Not for human consumption.
                  </p>
                </div>
              ` : ''}

              <!-- Empty State -->
              ${state.cart.length === 0 ? `
                <div class="py-16 text-center space-y-3">
                  <span class="text-5xl">🛢️</span>
                  <div class="font-bold text-stone-800 text-base">${t('emptyCart')}</div>
                  <p class="text-xs text-stone-500">Explore our traditional cold-pressed oils from Villianur Mill.</p>
                  <button onclick="lom.toggleCart(); lom.navigate('shop');" class="mt-3 px-5 py-2.5 bg-amber-700 text-white rounded-xl text-xs font-bold">
                    Start Shopping
                  </button>
                </div>
              ` : ''}

              <!-- Items List -->
              ${state.cart.map(item => `
                <div class="flex items-center gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <img src="${item.image || 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=200'}" alt="${item.name}" class="h-16 w-16 object-cover rounded-lg border">
                  
                  <div class="flex-1 min-w-0">
                    <div class="font-bold text-xs text-stone-900 truncate">
                      ${state.lang === 'ta' && item.nameTamil ? item.nameTamil : item.name}
                    </div>
                    <div class="text-[11px] text-stone-500 font-medium">Size: ${item.size} • ${item.unitPriceText}</div>
                    
                    ${item.isExternalUseOnly ? `
                      <span class="inline-block text-[9px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                        External Use Only
                      </span>
                    ` : ''}

                    <div class="font-black text-amber-900 text-sm mt-1">
                      ₹${item.price * item.quantity}
                    </div>
                  </div>

                  <!-- Quantity Adjuster -->
                  <div class="flex items-center border border-stone-300 rounded-lg bg-white overflow-hidden">
                    <button onclick="lom.updateCartQty('${item.productId}', '${item.variantId}', -1)" class="px-2 py-1 text-stone-600 hover:bg-stone-100 text-xs font-bold">-</button>
                    <span class="px-2 py-1 text-xs font-bold text-stone-800">${item.quantity}</span>
                    <button onclick="lom.updateCartQty('${item.productId}', '${item.variantId}', 1)" class="px-2 py-1 text-stone-600 hover:bg-stone-100 text-xs font-bold">+</button>
                  </div>

                  <button onclick="lom.removeCartItem('${item.productId}', '${item.variantId}')" class="text-stone-400 hover:text-red-600 p-1 text-xs">
                    🗑️
                  </button>
                </div>
              `).join('')}

              ${state.cart.length > 0 ? `
                <!-- Coupon Code Section -->
                <div class="pt-2">
                  <div class="flex gap-2">
                    <input type="text" id="coupon-code-input" placeholder="Coupon Code (e.g. LATHA10)"
                      value="${state.appliedCoupon ? state.appliedCoupon.code : ''}"
                      class="flex-1 text-xs uppercase border border-stone-300 rounded-xl px-3 py-2 focus:ring-1 focus:ring-amber-600">
                    <button onclick="lom.applyCoupon()" class="bg-stone-800 hover:bg-stone-900 text-white text-xs font-bold px-4 py-2 rounded-xl">
                      Apply
                    </button>
                  </div>
                  ${state.appliedCoupon ? `
                    <div class="text-xs text-emerald-700 font-bold mt-1.5 flex items-center justify-between">
                      <span>✓ Coupon ${state.appliedCoupon.code} applied (-₹${state.appliedCoupon.discount})</span>
                      <button onclick="lom.removeCoupon()" class="text-stone-400 hover:text-stone-600">Remove</button>
                    </div>
                  ` : ''}
                  ${state.couponError ? `
                    <div class="text-xs text-red-600 font-semibold mt-1">${state.couponError}</div>
                  ` : ''}
                </div>

                <!-- Delivery Estimator Pincode -->
                <div class="pt-2">
                  <div class="flex gap-2">
                    <input type="text" id="cart-pincode-input" maxlength="6" placeholder="Enter Pincode for Courier Rates"
                      value="${state.pincode}"
                      class="flex-1 text-xs border border-stone-300 rounded-xl px-3 py-2 focus:ring-1 focus:ring-amber-600">
                    <button onclick="lom.checkCartPincode()" class="bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold px-4 py-2 rounded-xl">
                      Check
                    </button>
                  </div>
                  ${state.shippingRates ? `
                    <div class="text-[11px] text-stone-600 mt-1">
                      Courier options available (${state.shippingRates.zone}): ${state.shippingRates.couriers.map(c => c.name).join(', ')}
                    </div>
                  ` : ''}
                </div>
              ` : ''}

            </div>

            <!-- Footer & Checkout CTA -->
            ${state.cart.length > 0 ? `
              <div class="p-5 border-t border-stone-200 bg-stone-50 space-y-3">
                <div class="space-y-1.5 text-xs">
                  <div class="flex justify-between text-stone-600">
                    <span>${t('subtotal')} (${t('gstIncluded')}):</span>
                    <span class="font-bold text-stone-900">₹${subtotal}</span>
                  </div>
                  ${discount > 0 ? `
                    <div class="flex justify-between text-emerald-700 font-semibold">
                      <span>Discount Coupon:</span>
                      <span>- ₹${discount}</span>
                    </div>
                  ` : ''}
                  <div class="flex justify-between text-stone-600">
                    <span>Courier Delivery (Pan-India):</span>
                    <span class="font-bold text-stone-900">₹${delivery}</span>
                  </div>
                  <div class="flex justify-between text-base font-black text-amber-950 pt-2 border-t border-stone-200">
                    <span>${t('total')}:</span>
                    <span class="font-serif-heading text-lg">₹${grandTotal}</span>
                  </div>
                </div>

                <button onclick="lom.openCheckout()" class="w-full bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-800 hover:to-amber-900 text-white font-bold text-sm py-3.5 px-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2">
                  <span>🔒</span> <span>${t('checkout')} &rarr;</span>
                </button>
              </div>
            ` : ''}

          </div>
        </div>
      </div>
    `;
  }

  // --- Checkout Modal Component ---
  function renderCheckoutModal() {
    const container = document.getElementById('checkout-modal-container');
    if (!container) return;

    if (!state.checkoutOpen) {
      container.innerHTML = '';
      container.classList.add('hidden');
      return;
    }

    container.classList.remove('hidden');

    const subtotal = getCartSubtotal();
    const discount = getDiscountAmount();
    const hasExternal = hasNonEdibleItems();
    const totalWeight = getCartWeight();

    container.innerHTML = `
      <div class="fixed inset-0 z-50 overflow-y-auto drawer-backdrop flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-stone-200 relative animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
          
          <!-- Header -->
          <div class="p-5 border-b border-stone-200 flex items-center justify-between bg-amber-50/50">
            <div>
              <h2 class="text-xl font-black font-serif-heading text-amber-950">Secure Checkout</h2>
              <p class="text-xs text-stone-500 font-medium">Latha Oil Mill • Villianur Market, Puducherry</p>
            </div>
            <button onclick="lom.closeCheckout()" class="text-stone-400 hover:text-stone-700 text-lg font-bold p-1">
              ✕
            </button>
          </div>

          <!-- Checkout Body Form -->
          <form id="checkout-form" onsubmit="lom.submitOrder(event)" class="p-6 overflow-y-auto space-y-5 flex-1">
            
            <!-- Notice: External Use Products -->
            ${hasExternal ? `
              <div class="p-4 bg-amber-50 border-2 border-amber-400 rounded-2xl text-xs text-amber-900 space-y-2">
                <div class="font-bold flex items-center gap-2 text-sm text-amber-900">
                  <span class="text-base">⚠️</span> <span>External Use Only Products in Order:</span>
                </div>
                <p>
                  Your order contains Pooja Lamp Oil or Medicinal Oils (Castor, Neem, or Mahua). These are traditionally processed for external ritual and application purposes and are strictly <strong>NOT for human consumption</strong>.
                </p>
                <label class="flex items-start gap-2.5 font-bold cursor-pointer pt-1 text-amber-950">
                  <input type="checkbox" id="external-ack-checkbox" required class="mt-0.5 h-4 w-4 text-amber-700 rounded focus:ring-amber-500">
                  <span>${t('externalAck')}</span>
                </label>
              </div>
            ` : ''}

            <!-- Delivery Address Section -->
            <div>
              <h3 class="text-sm font-bold text-stone-800 uppercase tracking-wider mb-3">1. Shipping & Customer Details</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label class="block font-semibold text-stone-700 mb-1">Full Name *</label>
                  <input type="text" id="cust-name" required placeholder="e.g. S. Rajan" class="w-full border border-stone-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-600 focus:outline-none">
                </div>
                <div>
                  <label class="block font-semibold text-stone-700 mb-1">Mobile Phone (for delivery SMS & AWB) *</label>
                  <input type="tel" id="cust-phone" required pattern="[0-9]{10}" placeholder="10-digit mobile number" class="w-full border border-stone-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-600 focus:outline-none">
                </div>
                <div class="sm:col-span-2">
                  <label class="block font-semibold text-stone-700 mb-1">Street Address / House No / Landmark *</label>
                  <input type="text" id="cust-address" required placeholder="Door no, street name, near landmark" class="w-full border border-stone-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-600 focus:outline-none">
                </div>
                <div>
                  <label class="block font-semibold text-stone-700 mb-1">City / Town *</label>
                  <input type="text" id="cust-city" required placeholder="e.g. Puducherry / Chennai" class="w-full border border-stone-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-600 focus:outline-none">
                </div>
                <div>
                  <label class="block font-semibold text-stone-700 mb-1">State *</label>
                  <select id="cust-state" required onchange="lom.onStateChange()" class="w-full border border-stone-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-600 focus:outline-none font-medium">
                    <option value="Puducherry">Puducherry (Intra-state CGST + SGST)</option>
                    <option value="Tamil Nadu">Tamil Nadu (Inter-state IGST)</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="Kerala">Kerala</option>
                    <option value="Andhra Pradesh">Andhra Pradesh</option>
                    <option value="Telangana">Telangana</option>
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Other">Other State</option>
                  </select>
                </div>
                <div>
                  <label class="block font-semibold text-stone-700 mb-1">Pincode *</label>
                  <input type="text" id="cust-pincode" maxlength="6" required value="${state.pincode}" onchange="lom.onCheckoutPincodeChange(this.value)" placeholder="6-digit pincode" class="w-full border border-stone-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-600 focus:outline-none">
                </div>
                <div>
                  <label class="block font-semibold text-stone-700 mb-1">Email for GST Invoice PDF (Optional)</label>
                  <input type="email" id="cust-email" placeholder="customer@example.com" class="w-full border border-stone-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-600 focus:outline-none">
                </div>
              </div>
            </div>

            <!-- Courier Selection Section -->
            <div>
              <h3 class="text-sm font-bold text-stone-800 uppercase tracking-wider mb-2">2. Choose Delivery Courier (Weight: ${totalWeight} kg)</h3>
              <div class="space-y-2 text-xs" id="checkout-courier-options">
                ${(state.shippingRates?.couriers || [
                  { id: 'delhivery_surface', name: 'Delhivery Surface (Economy)', rate: 60, estimatedDays: '2 - 4 business days', speedType: 'cheapest' },
                  { id: 'bluedart_air', name: 'Blue Dart Air Express (Priority)', rate: 110, estimatedDays: '1 - 2 business days', speedType: 'fastest' }
                ]).map(c => `
                  <label class="flex items-center justify-between p-3 border rounded-xl cursor-pointer transition ${state.selectedCourier?.id === c.id ? 'border-amber-600 bg-amber-50/50' : 'border-stone-200 hover:bg-stone-50'}">
                    <div class="flex items-center gap-2.5">
                      <input type="radio" name="courier-choice" value="${c.id}" ${state.selectedCourier?.id === c.id ? 'checked' : ''} onchange="lom.selectCourier('${c.id}')" class="text-amber-700 focus:ring-amber-500">
                      <div>
                        <div class="font-bold text-stone-900">${c.name}</div>
                        <div class="text-stone-500 text-[11px]">${c.estimatedDays} • Live Courier Tracking</div>
                      </div>
                    </div>
                    <div class="text-right">
                      <span class="font-black text-amber-900">₹${c.rate}</span>
                      ${c.speedType === 'cheapest' ? '<span class="block text-[10px] text-emerald-700 font-bold">Cheapest</span>' : ''}
                      ${c.speedType === 'fastest' ? '<span class="block text-[10px] text-blue-700 font-bold">Fastest</span>' : ''}
                    </div>
                  </label>
                `).join('')}
              </div>
            </div>

            <!-- Payment Method Section -->
            <div>
              <h3 class="text-sm font-bold text-stone-800 uppercase tracking-wider mb-2">3. Payment Method</h3>
              <div class="grid grid-cols-2 gap-3 text-xs">
                <label id="pay-opt-prepaid" class="p-3 border-2 border-amber-600 bg-amber-50/40 rounded-xl cursor-pointer flex items-center gap-2">
                  <input type="radio" name="payment-method" value="razorpay" checked onchange="lom.onPaymentMethodChange('razorpay')" class="text-amber-700 focus:ring-amber-500">
                  <div>
                    <div class="font-bold text-stone-900">UPI / Cards / NetBanking</div>
                    <div class="text-[11px] text-stone-500">Zero extra fees (Razorpay)</div>
                  </div>
                </label>

                <label id="pay-opt-cod" class="p-3 border border-stone-200 rounded-xl cursor-pointer flex items-center gap-2">
                  <input type="radio" name="payment-method" value="cod" onchange="lom.onPaymentMethodChange('cod')" class="text-amber-700 focus:ring-amber-500">
                  <div>
                    <div class="font-bold text-stone-900">Cash on Delivery (COD)</div>
                    <div class="text-[11px] text-stone-500">+₹40 handling fee</div>
                  </div>
                </label>
              </div>
            </div>

            <!-- Final Price Breakup Review -->
            <div class="bg-stone-50 p-4 rounded-2xl border border-stone-200 text-xs space-y-1.5" id="checkout-price-breakup">
              <div class="flex justify-between text-stone-600">
                <span>Items Subtotal (GST Inclusive):</span>
                <span class="font-bold text-stone-900">₹${subtotal}</span>
              </div>
              ${discount > 0 ? `
                <div class="flex justify-between text-emerald-700 font-semibold">
                  <span>Coupon Discount:</span>
                  <span>- ₹${discount}</span>
                </div>
              ` : ''}
              <div class="flex justify-between text-stone-600">
                <span>Courier Charge:</span>
                <span class="font-bold text-stone-900">₹${getDeliveryCharge()}</span>
              </div>
              <div id="cod-fee-row" class="flex justify-between text-stone-600 hidden">
                <span>COD Handling Fee:</span>
                <span class="font-bold text-stone-900">₹40</span>
              </div>
              <div class="flex justify-between text-base font-black text-amber-950 pt-2 border-t border-stone-300">
                <span>Grand Total to Pay:</span>
                <span id="checkout-grand-total" class="font-serif-heading text-lg">₹${getGrandTotal('prepaid')}</span>
              </div>
            </div>

            <!-- Submit Button -->
            <button type="submit" id="place-order-btn" class="w-full bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-800 hover:to-amber-900 text-white font-bold text-sm py-4 px-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2">
              <span>💳</span> <span>Complete & Place Order</span>
            </button>
          </form>

        </div>
      </div>
    `;
  }

  // --- Order Confirmation & Tracking Card ---
  function renderOrderConfirmation() {
    const container = document.getElementById('order-confirmation-container');
    if (!container) return;

    const order = state.activeOrderConfirmation;
    if (!order) {
      container.innerHTML = '';
      container.classList.add('hidden');
      return;
    }

    container.classList.remove('hidden');

    container.innerHTML = `
      <div class="fixed inset-0 z-50 overflow-y-auto drawer-backdrop flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl border border-stone-200 relative p-6 sm:p-8 animate-in zoom-in-95">
          
          <div class="text-center space-y-3">
            <div class="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-3xl mx-auto shadow-sm">
              ✓
            </div>
            <h2 class="text-2xl font-black font-serif-heading text-stone-900">Order Confirmed!</h2>
            <p class="text-xs text-stone-600 max-w-md mx-auto">
              Vanakkam! Thank you for choosing <strong>Latha Oil Mill</strong>. Kumar and the mill team are preparing your pure traditional oil consignment.
            </p>
          </div>

          <!-- Order Summary Badge -->
          <div class="mt-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs space-y-2">
            <div class="flex justify-between items-center pb-2 border-b border-amber-200/70">
              <span class="text-stone-600">Order Reference:</span>
              <span class="font-bold text-amber-900 text-sm">#${order.orderNumber}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-stone-600">Invoice Number:</span>
              <span class="font-semibold text-stone-800">${order.invoiceNumber}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-stone-600">Amount Paid / Due:</span>
              <span class="font-bold text-amber-950 text-sm">₹${order.grandTotal} (${order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Prepaid Online'})</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-stone-600">Courier Partner:</span>
              <span class="font-medium text-stone-800">${order.courierPartner}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-stone-600">Estimated Delivery:</span>
              <span class="font-semibold text-emerald-800">${order.estimatedDelivery}</span>
            </div>
          </div>

          <!-- Live Tracking Timeline -->
          <div class="mt-6 space-y-3">
            <h4 class="text-xs font-bold uppercase tracking-wider text-stone-700">Live Courier Tracking Timeline</h4>
            <div class="space-y-3 border-l-2 border-amber-600 ml-2 pl-4 text-xs">
              ${(order.trackingEvents || []).map(event => `
                <div class="relative">
                  <div class="absolute -left-[23px] top-1 h-3 w-3 rounded-full bg-amber-700"></div>
                  <div class="font-bold text-stone-900">${event.status}</div>
                  <div class="text-[11px] text-stone-500">${new Date(event.timestamp).toLocaleDateString('en-IN', { hour: '2-digit', minute: '2-digit' })} • ${event.location}</div>
                  <div class="text-stone-600 mt-0.5">${event.description}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="mt-8 space-y-3">
            <!-- 1-Click WhatsApp Order Alert -->
            <a href="https://wa.me/919514761496?text=Vanakkam%20Kumar%20Sir%2C%20I%20have%20placed%20order%20%23${order.orderNumber}%20worth%20%E2%82%B9${order.grandTotal}.%20Please%20dispatch." target="_blank"
              class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 rounded-xl flex items-center justify-center gap-2 shadow transition">
              <span>💬</span> <span>Share Order on WhatsApp (+91 9514761496)</span>
            </a>

            <!-- Track Order Dedicated Page -->
            <a href="track.html?order=${order.orderNumber}" target="_blank"
              class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-3 rounded-xl flex items-center justify-center gap-2 shadow transition">
              <span>🔍</span> <span>Track My Order Live</span>
            </a>

            <!-- Download Official GST Invoice -->
            <a href="${API_BASE}/api/orders/${order._id}/invoice" target="_blank"
              class="w-full bg-amber-800 hover:bg-amber-900 text-white font-bold text-xs py-3 rounded-xl flex items-center justify-center gap-2 shadow transition">
              <span>📄</span> <span>Print Official GST Tax Invoice</span>
            </a>

            <button onclick="lom.closeOrderConfirmation()" class="w-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs py-2.5 rounded-xl transition">
              Continue Shopping
            </button>
          </div>

        </div>
      </div>
    `;
  }

  // --- Admin Dashboard View ---
  function renderAdminView() {
    const container = document.getElementById('admin-container');
    if (!container) return;

    if (state.currentTab !== 'admin') {
      container.classList.add('hidden');
      return;
    }
    container.classList.remove('hidden');

    if (!state.adminToken) {
      // Admin Login Card
      container.innerHTML = `
        <div class="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-stone-200 shadow-xl">
          <div class="text-center space-y-2 mb-6">
            <span class="text-4xl">⚙️</span>
            <h2 class="text-2xl font-black font-serif-heading text-amber-950">Proprietor Login</h2>
            <p class="text-xs text-stone-500 font-medium">Latha Oil Mill Admin Portal (Prop: Kumar)</p>
          </div>
          <form onsubmit="lom.adminLogin(event)" class="space-y-4 text-xs">
            <div>
              <label class="block font-semibold text-stone-700 mb-1">Username</label>
              <input type="text" id="admin-user" required value="kumar" class="w-full border border-stone-300 rounded-xl p-3 focus:ring-2 focus:ring-amber-600">
            </div>
            <div>
              <label class="block font-semibold text-stone-700 mb-1">Password</label>
              <input type="password" id="admin-pass" required value="kumar123" class="w-full border border-stone-300 rounded-xl p-3 focus:ring-2 focus:ring-amber-600">
            </div>
            <button type="submit" class="w-full bg-amber-800 hover:bg-amber-900 text-white font-bold text-sm py-3 rounded-xl shadow transition">
              Sign In as Kumar &rarr;
            </button>
            <p class="text-[11px] text-stone-400 text-center">Default credential: kumar / kumar123</p>
          </form>
        </div>
      `;
      return;
    }

    // Authenticated Admin Dashboard
    const stats = state.adminStats || { totalRevenue: 0, totalOrders: 0, gstReport: { totalGst: 0, cgst: 0, sgst: 0, igst: 0 }, lowStockAlerts: [] };

    container.innerHTML = `
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        <!-- Top Admin Header Bar -->
        <div class="flex flex-wrap items-center justify-between gap-4 bg-amber-900 text-amber-50 p-6 rounded-3xl shadow-lg">
          <div>
            <h2 class="text-2xl font-black font-serif-heading">Kumar's Mill Management Portal</h2>
            <p class="text-xs text-amber-200 font-medium">Latha Oil Mill • FSSAI: ${translations.en.fssaiLicense} • GSTIN: 34AABCL1234F1Z5</p>
          </div>
          <div class="flex items-center gap-3">
            <button onclick="lom.fetchAdminData()" class="bg-amber-800 hover:bg-amber-700 text-white text-xs font-bold px-3 py-2 rounded-lg transition">
              🔄 Refresh Data
            </button>
            <button onclick="lom.adminLogout()" class="bg-stone-900 hover:bg-black text-amber-300 text-xs font-bold px-3 py-2 rounded-lg transition">
              Logout
            </button>
          </div>
        </div>

        <!-- Metric KPI Cards -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
            <span class="text-xs font-bold text-stone-500 uppercase">Total Sales Revenue</span>
            <div class="text-2xl font-black text-amber-900 mt-1 font-serif-heading">₹${stats.totalRevenue.toLocaleString()}</div>
            <span class="text-[11px] text-emerald-700 font-semibold">Inclusive of GST</span>
          </div>

          <div class="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
            <span class="text-xs font-bold text-stone-500 uppercase">Total Customer Orders</span>
            <div class="text-2xl font-black text-stone-900 mt-1 font-serif-heading">${stats.totalOrders}</div>
            <span class="text-[11px] text-stone-400 font-medium">Pan-India Courier</span>
          </div>

          <div class="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
            <span class="text-xs font-bold text-stone-500 uppercase">GST Tax Collected</span>
            <div class="text-2xl font-black text-emerald-800 mt-1 font-serif-heading">₹${stats.gstReport.totalGst.toLocaleString()}</div>
            <span class="text-[11px] text-stone-500">CGST: ₹${stats.gstReport.cgst} • SGST: ₹${stats.gstReport.sgst} • IGST: ₹${stats.gstReport.igst}</span>
          </div>

          <div class="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
            <span class="text-xs font-bold text-stone-500 uppercase">Low Stock Alerts (&lt; 25)</span>
            <div class="text-2xl font-black text-amber-600 mt-1 font-serif-heading">${stats.lowStockAlerts.length}</div>
            <span class="text-[11px] text-amber-800 font-semibold">Immediate re-stocking needed</span>
          </div>
        </div>

        <!-- Admin Navigation Tabs -->
        <div class="flex gap-2 border-b border-stone-200 pb-2">
          <button onclick="lom.setAdminTab('orders')" class="px-4 py-2 rounded-xl text-xs font-bold transition ${state.adminTab === 'orders' ? 'bg-amber-800 text-white' : 'bg-white text-stone-700 border'}">
            📦 Orders & Dispatch (${state.adminOrders.length})
          </button>
          <button onclick="lom.setAdminTab('products')" class="px-4 py-2 rounded-xl text-xs font-bold transition ${state.adminTab === 'products' ? 'bg-amber-800 text-white' : 'bg-white text-stone-700 border'}">
            🛢️ Catalog & Pricing Manager
          </button>
          <button onclick="lom.setAdminTab('shipping')" class="px-4 py-2 rounded-xl text-xs font-bold transition ${state.adminTab === 'shipping' ? 'bg-amber-800 text-white' : 'bg-white text-stone-700 border'}">
            🚚 Courier & Fallback Rates
          </button>
        </div>

        <!-- Admin Tab Content -->
        <div id="admin-tab-content">
          ${renderAdminTabContent()}
        </div>

      </div>
    `;
  }

  function renderAdminTabContent() {
    if (state.adminTab === 'orders') {
      return `
        <div class="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm">
          <div class="p-5 border-b border-stone-200 flex justify-between items-center bg-stone-50">
            <h3 class="font-bold text-stone-900 text-sm">Customer Orders Management</h3>
            <span class="text-xs text-stone-500">Auto-updates dispatch tracking & AWB</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-xs text-left">
              <thead class="bg-stone-100 text-stone-700 font-bold uppercase tracking-wider">
                <tr>
                  <th class="p-3">Order / Inv</th>
                  <th class="p-3">Customer & State</th>
                  <th class="p-3">Items</th>
                  <th class="p-3">Amount</th>
                  <th class="p-3">Courier & AWB</th>
                  <th class="p-3">Status</th>
                  <th class="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-stone-200">
                ${state.adminOrders.length === 0 ? `
                  <tr><td colspan="7" class="p-6 text-center text-stone-500">No orders placed yet. Place a test order from the shop!</td></tr>
                ` : ''}
                ${state.adminOrders.map(o => `
                  <tr class="hover:bg-stone-50">
                    <td class="p-3">
                      <div class="font-bold text-amber-900">#${o.orderNumber}</div>
                      <div class="text-[10px] text-stone-400">${o.invoiceNumber}</div>
                    </td>
                    <td class="p-3">
                      <div class="font-bold text-stone-900">${o.shippingAddress?.fullName}</div>
                      <div class="text-stone-500 text-[11px]">${o.shippingAddress?.city}, ${o.shippingAddress?.state} (${o.shippingAddress?.pincode})</div>
                      <div class="text-stone-400 text-[10px]">📞 ${o.shippingAddress?.phone}</div>
                    </td>
                    <td class="p-3">
                      ${(o.items || []).map(i => `
                        <div class="truncate max-w-[180px]">${i.quantity}x ${i.name} (${i.size})</div>
                      `).join('')}
                    </td>
                    <td class="p-3 font-bold text-stone-900">
                      ₹${o.grandTotal}
                      <span class="block text-[10px] text-stone-500 font-normal">${o.paymentMethod.toUpperCase()}</span>
                    </td>
                    <td class="p-3">
                      <div class="font-semibold text-stone-800">${o.courierPartner}</div>
                      <div class="text-emerald-700 font-mono text-[10px]">${o.awbNumber || 'Pending AWB'}</div>
                    </td>
                    <td class="p-3">
                      <select onchange="lom.updateAdminOrderStatus('${o._id}', this.value)" class="text-xs font-bold border rounded-lg p-1.5 ${
                        o.orderStatus === 'Delivered' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' :
                        o.orderStatus === 'Shipped' ? 'bg-blue-50 text-blue-800 border-blue-300' :
                        o.orderStatus === 'Packed' ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-stone-50 text-stone-800'
                      }">
                        <option value="Placed" ${o.orderStatus === 'Placed' ? 'selected' : ''}>Placed</option>
                        <option value="Packed" ${o.orderStatus === 'Packed' ? 'selected' : ''}>Packed (Seal)</option>
                        <option value="Shipped" ${o.orderStatus === 'Shipped' ? 'selected' : ''}>Shipped (AWB)</option>
                        <option value="Delivered" ${o.orderStatus === 'Delivered' ? 'selected' : ''}>Delivered</option>
                        <option value="Cancelled" ${o.orderStatus === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                      </select>
                    </td>
                    <td class="p-3 text-right space-x-1">
                      <a href="${API_BASE}/api/orders/${o._id}/invoice" target="_blank" class="px-2 py-1 bg-amber-700 hover:bg-amber-800 text-white rounded text-[11px] font-bold">
                        Invoice
                      </a>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    if (state.adminTab === 'products') {
      return `
        <div class="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm p-6 space-y-4">
          <div class="flex justify-between items-center">
            <div>
              <h3 class="font-bold text-stone-900 text-base">Oil & Raw Product Catalogue</h3>
              <p class="text-xs text-stone-500">Edit prices, variants, stock, GST rates, HSN codes, and external use flags</p>
            </div>
          </div>

          <div class="space-y-4">
            ${state.products.map(p => `
              <div class="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-3">
                    <img src="${p.images[0]}" class="h-12 w-12 object-cover rounded-lg">
                    <div>
                      <div class="font-bold text-stone-900 text-sm">${p.name}</div>
                      <div class="text-xs text-stone-500">Category: <strong>${p.categoryName}</strong> • HSN: <strong>${p.hsnCode}</strong> • GST: <strong>${p.gstRate}%</strong></div>
                    </div>
                  </div>
                  <div class="flex items-center gap-2">
                    ${p.isExternalUseOnly ? `
                      <span class="badge-external-warning text-[10px] font-bold px-2 py-1 rounded">⚠️ External Use Only</span>
                    ` : `
                      <span class="badge-fssai text-[10px] font-bold px-2 py-1 rounded">🍃 Edible FSSAI</span>
                    `}
                  </div>
                </div>

                <!-- Variants Table -->
                <div class="overflow-x-auto">
                  <table class="w-full text-xs bg-white rounded-xl border border-stone-200">
                    <thead class="bg-stone-100 text-stone-600 font-bold">
                      <tr>
                        <th class="p-2 text-left">Variant Size</th>
                        <th class="p-2 text-left">Price (₹ Incl GST)</th>
                        <th class="p-2 text-left">Unit Rate</th>
                        <th class="p-2 text-left">Stock Count</th>
                        <th class="p-2 text-left">Shipping Weight (kg)</th>
                        <th class="p-2 text-right">Quick Save</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${p.variants.map((v, idx) => `
                        <tr class="border-t border-stone-100">
                          <td class="p-2 font-bold">${v.size}</td>
                          <td class="p-2">
                            <input type="number" id="price-${p._id}-${idx}" value="${v.price}" class="w-20 border rounded p-1 font-bold text-amber-900">
                          </td>
                          <td class="p-2 text-stone-500">${v.unitPriceText}</td>
                          <td class="p-2">
                            <input type="number" id="stock-${p._id}-${idx}" value="${v.stock}" class="w-20 border rounded p-1 font-semibold ${v.stock < 25 ? 'bg-red-50 text-red-700' : ''}">
                          </td>
                          <td class="p-2">
                            <input type="number" step="0.01" id="weight-${p._id}-${idx}" value="${v.shippingWeightKg || 0.5}" class="w-20 border rounded p-1">
                          </td>
                          <td class="p-2 text-right">
                            <button onclick="lom.saveVariantUpdate('${p._id}', ${idx})" class="px-2.5 py-1 bg-amber-700 text-white rounded text-[10px] font-bold hover:bg-amber-800">
                              Update
                            </button>
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (state.adminTab === 'shipping') {
      return `
        <div class="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm p-6 space-y-6">
          <div>
            <h3 class="font-bold text-stone-900 text-base">Courier Aggregator & Fallback Rate Matrix</h3>
            <p class="text-xs text-stone-500">Live API integrations (Shiprocket / Delhivery) and fallback flat rate table</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div class="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-3">
              <h4 class="font-bold text-amber-900 uppercase">Aggregator API Keys</h4>
              <div>
                <label class="block font-semibold mb-1">Shiprocket API Token</label>
                <input type="password" value="●●●●●●●●●●●●●●●●" class="w-full border rounded-lg p-2 bg-white">
              </div>
              <div>
                <label class="block font-semibold mb-1">Delhivery Client ID</label>
                <input type="password" value="●●●●●●●●●●●●●●●●" class="w-full border rounded-lg p-2 bg-white">
              </div>
              <div>
                <label class="block font-semibold mb-1">Cash on Delivery Handling Fee (₹)</label>
                <input type="number" id="admin-cod-fee" value="40" class="w-28 border rounded-lg p-2 font-bold bg-white">
              </div>
              <button onclick="lom.saveShippingSettings()" class="bg-amber-800 text-white font-bold px-4 py-2 rounded-lg">
                Save Courier Settings
              </button>
            </div>

            <div class="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
              <h4 class="font-bold text-stone-800 uppercase">Packaging & Density Rules</h4>
              <p class="leading-relaxed text-stone-600">
                Oil density is calculated at <strong>0.92 kg per litre</strong>. Tare weights are added automatically for food-grade bottles and shock-absorbent corrugated cartons to ensure exact courier billing.
              </p>
              <div class="space-y-1 text-stone-700">
                <div>• 200 ml bottle tare: +40g</div>
                <div>• 500 ml bottle tare: +70g</div>
                <div>• 1 Litre bottle tare: +100g</div>
                <div>• 5 Litre Jerrycan tare: +350g</div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  // --- Informational & Footer Views ---
  function renderAboutView() {
    const container = document.getElementById('about-section');
    if (!container) return;

    if (state.currentTab !== 'about') {
      container.classList.add('hidden');
      return;
    }
    container.classList.remove('hidden');

    container.innerHTML = `
      <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div class="text-center space-y-2">
          <span class="text-xs font-bold uppercase tracking-wider text-emerald-800">Our Heritage & Craftsmanship</span>
          <h2 class="text-3xl sm:text-4xl font-black font-serif-heading text-amber-950">
            Latha Oil Mill, Villianur
          </h2>
          <p class="text-sm text-stone-600 max-w-2xl mx-auto">
            Proprietor <strong>Kumar</strong> continues the centuries-old South Indian tradition of Vaagai wood-pressed unrefined oils right in the historic market of Villianur, Puducherry.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-white p-8 rounded-3xl border border-stone-200 shadow-sm">
          <img src="https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=800" alt="Vaagai Wood Press" class="rounded-2xl shadow-md object-cover h-80 w-full">
          <div class="space-y-4 text-xs sm:text-sm text-stone-700 leading-relaxed">
            <h3 class="font-bold text-lg text-amber-900 font-serif-heading">Why Traditional Vaagai Wood Mortar Matters</h3>
            <p>
              Commercial modern refined oils are treated with harsh chemical hexanes, bleached with acid clays, and heated to over 200°C, stripping away natural tocopherols, phytosterols, and natural aromas.
            </p>
            <p>
              At <strong>Latha Oil Mill</strong>, our oils are extracted using dense native <strong>Vaagai (Albizia lebbeck)</strong> wood pestles and mortars at under 38°C. The wood absorbs frictional heat, ensuring the delicate natural nutrients and true nutty flavors remain untouched.
            </p>
            <div class="p-3 bg-amber-50 rounded-xl border border-amber-200 font-semibold text-amber-900 text-xs">
              📍 13, 14 Siva Subramaniyam Street, Maruthi Complex (near Ashok Theatre), Villianur Market, Villianur, Puducherry.
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderContactView() {
    const container = document.getElementById('contact-section');
    if (!container) return;

    if (state.currentTab !== 'contact') {
      container.classList.add('hidden');
      return;
    }
    container.classList.remove('hidden');

    container.innerHTML = `
      <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div class="text-center space-y-2">
          <span class="text-xs font-bold uppercase tracking-wider text-emerald-800">Visit Our Shop or Order by Phone</span>
          <h2 class="text-3xl sm:text-4xl font-black font-serif-heading text-amber-950">
            Contact Kumar & Latha Oil Mill
          </h2>
          <p class="text-sm text-stone-600">Pan-India courier shipping daily from Villianur Market, Puducherry.</p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <!-- Contact Info -->
          <div class="lg:col-span-5 bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-sm space-y-6 text-xs sm:text-sm">
            <div>
              <div class="font-bold text-amber-900 text-base mb-1">Mill Address:</div>
              <p class="text-stone-700 leading-relaxed">
                <strong>Latha Oil Mill (Prop: Kumar)</strong><br>
                13, 14 Siva Subramaniyam Street,<br>
                Maruthi Complex (near Ashok Theatre),<br>
                Villianur Market, Villianur,<br>
                Puducherry - 605110.
              </p>
            </div>

            <div>
              <div class="font-bold text-amber-900 text-base mb-1">Phone & WhatsApp:</div>
              <p class="text-stone-700">
                Call / WhatsApp: <a href="tel:9514761496" class="font-bold text-emerald-700 hover:underline">9514761496</a>
              </p>
              <a href="https://wa.me/919514761496" target="_blank" class="mt-2 inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition">
                💬 Chat with Kumar on WhatsApp
              </a>
            </div>

            <div class="pt-4 border-t border-stone-200">
              <div class="font-bold text-stone-800 mb-2">Statutory Licenses:</div>
              <div class="space-y-1.5 text-xs">
                <div class="badge-fssai px-3 py-1.5 rounded-lg font-bold">
                  FSSAI License: 235250010000265
                </div>
                <div class="bg-blue-50 text-blue-900 border border-blue-200 px-3 py-1.5 rounded-lg font-bold">
                  GSTIN: 34AABCL1234F1Z5 (Puducherry)
                </div>
              </div>
            </div>
          </div>

          <!-- Google Maps Embed -->
          <div class="lg:col-span-7 bg-white p-3 rounded-3xl border border-stone-200 shadow-sm overflow-hidden h-[420px]">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3903.6263884877395!2d79.7562!3d11.9168!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a536166e5a40a83%3A0x6a0c0b3d68efeb22!2sVillianur%20Market%2C%20Puducherry!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin"
              width="100%" height="100%" style="border:0; border-radius: 1.25rem;" allowfullscreen="" loading="lazy"></iframe>
          </div>
        </div>
      </div>
    `;
  }

  function renderFooter() {
    const footerContainer = document.getElementById('footer-container');
    if (!footerContainer) return;

    footerContainer.innerHTML = `
      <footer class="bg-stone-900 text-stone-300 pt-16 pb-12 border-t-4 border-amber-700">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
            
            <!-- Col 1: Brand Info -->
            <div class="space-y-4">
              <div class="flex items-center gap-2">
                <span class="text-2xl">🛢️</span>
                <span class="text-xl font-black text-amber-100 font-serif-heading">Latha Oil Mill</span>
              </div>
              <p class="text-xs text-stone-400 leading-relaxed">
                Traditional cold-pressed wood mortar oils and farm-fresh raw products. Unadulterated, unrefined, full of natural vitality.
              </p>
              <div class="text-xs text-amber-400 font-semibold">
                Proprietor: Kumar • Phone: 9514761496
              </div>
            </div>

            <!-- Col 2: Categories -->
            <div class="space-y-3 text-xs">
              <div class="font-bold uppercase text-amber-200 tracking-wider">Product Categories</div>
              <ul class="space-y-2 text-stone-400">
                <li><a href="javascript:lom.selectCategory('edible_oils')" class="hover:text-amber-300">Edible Oils (Groundnut, Sesame, Coconut)</a></li>
                <li><a href="javascript:lom.selectCategory('pooja_oils')" class="hover:text-amber-300">Deepam Pooja & Lamp Oil</a></li>
                <li><a href="javascript:lom.selectCategory('medicinal_oils')" class="hover:text-amber-300">Medicinal Oils (Castor, Neem, Mahua)</a></li>
                <li><a href="javascript:lom.selectCategory('raw_products')" class="hover:text-amber-300">Raw Products (Peanuts & Sesame Seeds)</a></li>
              </ul>
            </div>

            <!-- Col 3: Legal & FSSAI -->
            <div class="space-y-3 text-xs">
              <div class="font-bold uppercase text-amber-200 tracking-wider">Certifications & GST</div>
              <div class="space-y-2 text-stone-400">
                <div class="bg-stone-800 p-2 rounded border border-stone-700">
                  <span class="text-emerald-400 font-bold block">FSSAI License:</span>
                  <span>235250010000265</span>
                </div>
                <div class="bg-stone-800 p-2 rounded border border-stone-700">
                  <span class="text-blue-400 font-bold block">GSTIN:</span>
                  <span>34AABCL1234F1Z5 (Puducherry)</span>
                </div>
              </div>
            </div>

            <!-- Col 4: Shop Address -->
            <div class="space-y-3 text-xs">
              <div class="font-bold uppercase text-amber-200 tracking-wider">Mill & Retail Store</div>
              <p class="text-stone-400 leading-relaxed">
                13, 14 Siva Subramaniyam Street,<br>
                Maruthi Complex (near Ashok Theatre),<br>
                Villianur Market, Villianur,<br>
                Puducherry - 605110.
              </p>
              <a href="https://wa.me/919514761496" target="_blank" class="inline-block text-emerald-400 font-bold hover:underline">
                💬 WhatsApp: +91 9514761496
              </a>
            </div>

          </div>

          <div class="pt-8 border-t border-stone-800 text-center text-xs text-stone-500 flex flex-wrap justify-between items-center gap-4">
            <div>© ${new Date().getFullYear()} Latha Oil Mill (Prop: Kumar). All rights reserved. Prices include GST.</div>
            <div class="space-x-4">
              <span>Local SEO: Cold Pressed Groundnut Oil Puducherry • Villianur Market</span>
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  function formatWhatsAppText(text) {
    if (!text) return '';
    let formatted = String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    // Bold: *text*
    formatted = formatted.replace(/\*(.*?)\*/g, '<strong>$1</strong>');
    // Italic: _text_
    formatted = formatted.replace(/_(.*?)_/g, '<em>$1</em>');
    // Links
    formatted = formatted.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" class="text-blue-600 hover:underline break-all font-semibold">$1</a>');
    // Newlines
    formatted = formatted.replace(/\n/g, '<br>');
    return formatted;
  }

  function renderFloatingWidgets() {
    const container = document.getElementById('floating-widgets-container');
    if (!container) return;

    if (!state.whatsappBotOpen) {
      container.innerHTML = `
        <!-- Floating WhatsApp Widget Toggle Button -->
        <div class="fixed bottom-6 right-6 z-40 flex items-center gap-3">
          <!-- Notification Tooltip -->
          <div class="hidden sm:flex items-center gap-2 bg-white text-stone-800 text-xs font-bold py-2 px-3.5 rounded-2xl shadow-xl border border-stone-200 animate-bounce">
            <span class="text-emerald-600">💬</span>
            <span>WhatsApp Assistant • Ask Kumar</span>
          </div>

          <!-- Pulsing WhatsApp Button -->
          <button onclick="lom.toggleWhatsAppBot()"
            title="Open WhatsApp Assistant"
            class="relative bg-emerald-600 hover:bg-emerald-700 text-white rounded-full h-14 w-14 flex items-center justify-center text-3xl shadow-2xl whatsapp-pulse transition transform hover:scale-110">
            <span>💬</span>
            <span class="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black h-5 w-5 rounded-full flex items-center justify-center border-2 border-white">
              1
            </span>
          </button>
        </div>
      `;
      return;
    }

    // Expanded WhatsApp Chatbot Dialog Window
    container.innerHTML = `
      <div class="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[94vw] sm:w-[400px] h-[580px] max-h-[85vh] bg-[#efeae2] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-stone-300 animate-in slide-in-from-bottom-8 duration-200">
        
        <!-- WhatsApp Header -->
        <div class="bg-[#075e54] text-white p-3.5 flex items-center justify-between shadow-md select-none">
          <div class="flex items-center gap-3">
            <div class="relative">
              <div class="h-10 w-10 rounded-full bg-amber-700 text-white flex items-center justify-center font-bold text-lg border-2 border-emerald-400 shadow">
                🛢️
              </div>
              <span class="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-400 border-2 border-[#075e54]"></span>
            </div>
            <div>
              <div class="font-bold text-sm flex items-center gap-1.5 leading-tight">
                <span>Latha Oil Mill (Kumar)</span>
                <span class="text-emerald-300 text-xs" title="Verified Business">✓</span>
              </div>
              <div class="text-[11px] text-emerald-200">
                online • replies instantly
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <!-- Open Real WhatsApp Button -->
            <a href="https://wa.me/919514761496?text=Vanakkam%20Kumar%20Sir%2C%20I%20have%20an%20inquiry%20about%20Latha%20Oil%20Mill."
              target="_blank"
              title="Open directly in WhatsApp Web / App"
              class="p-1.5 text-xs bg-emerald-700 hover:bg-emerald-600 rounded-lg text-emerald-100 transition flex items-center gap-1">
              <span>↗ App</span>
            </a>
            <!-- Minimize Button -->
            <button onclick="lom.toggleWhatsAppBot()" class="text-emerald-100 hover:text-white p-1 text-lg font-bold">
              ✕
            </button>
          </div>
        </div>

        <!-- Chat Conversation Body -->
        <div id="whatsapp-messages-box" class="flex-1 p-3.5 overflow-y-auto space-y-3 text-xs bg-[radial-gradient(#d1d7db_1px,transparent_1px)] [background-size:16px_16px]">
          
          <!-- End-to-End Encryption Banner -->
          <div class="text-center my-1">
            <span class="inline-block bg-[#ffeecd] text-stone-700 text-[10px] font-semibold px-3 py-1 rounded-lg shadow-sm border border-amber-200/60 max-w-[90%]">
              🔒 Messages are secured directly with Latha Oil Mill, Villianur.
            </span>
          </div>

          <!-- Messages Stream -->
          ${state.whatsappMessages.map(msg => `
            <div class="flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}">
              <div class="max-w-[85%] rounded-2xl p-3 shadow-sm text-stone-800 ${
                msg.sender === 'user' 
                  ? 'bg-[#d9fdd3] rounded-tr-none' 
                  : 'bg-white rounded-tl-none border border-stone-200/80'
              }">
                <div class="leading-relaxed">
                  ${formatWhatsAppText(msg.text)}
                </div>
                
                <div class="flex items-center justify-end gap-1 mt-1 text-[10px] text-stone-400">
                  <span>${msg.time || 'now'}</span>
                  ${msg.sender === 'user' ? '<span class="text-blue-500 font-bold">✓✓</span>' : ''}
                </div>

                ${msg.quickReplies && msg.quickReplies.length ? `
                  <div class="mt-2.5 pt-2 border-t border-stone-100 flex flex-wrap gap-1.5">
                    ${msg.quickReplies.map(qr => `
                      <button onclick="lom.sendWhatsAppQuickReply('${qr}')"
                        class="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[11px] px-2.5 py-1 rounded-full transition shadow-xs">
                        ${qr}
                      </button>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            </div>
          `).join('')}

          ${state.whatsappTyping ? `
            <div class="flex justify-start">
              <div class="bg-white rounded-2xl rounded-tl-none px-4 py-2.5 shadow-sm border border-stone-200 flex items-center gap-1.5 text-stone-500 text-[11px]">
                <span class="animate-bounce">●</span>
                <span class="animate-bounce [animation-delay:0.2s]">●</span>
                <span class="animate-bounce [animation-delay:0.4s]">●</span>
                <span class="ml-1 font-semibold text-emerald-800">Kumar is typing...</span>
              </div>
            </div>
          ` : ''}

        </div>

        <!-- Input Footer Form -->
        <form onsubmit="lom.submitWhatsAppInput(event)" class="bg-[#f0f2f5] p-2.5 border-t border-stone-300 flex items-center gap-2">
          <input type="text" id="whatsapp-input-field" placeholder="Type a message, option (1-6), or pincode..."
            autocomplete="off"
            class="flex-1 bg-white border border-stone-300 rounded-full px-4 py-2 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#075e54]">
          <button type="submit" class="bg-[#075e54] hover:bg-[#128c7e] text-white rounded-full h-9 w-9 flex items-center justify-center text-sm shadow transition shrink-0">
            ➤
          </button>
        </form>

      </div>
    `;

    // Auto-scroll to bottom of chat
    setTimeout(() => {
      const box = document.getElementById('whatsapp-messages-box');
      if (box) box.scrollTop = box.scrollHeight;
    }, 50);
  }

  function renderToast() {
    const toastElem = document.getElementById('toast-notification');
    if (!toastElem) return;

    if (!state.toast) {
      toastElem.classList.add('hidden');
      return;
    }

    toastElem.classList.remove('hidden');
    toastElem.innerHTML = `
      <div class="fixed bottom-6 left-6 z-50 bg-stone-900 text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-stone-700 animate-in slide-in-from-bottom-5">
        <span>${state.toast.type === 'error' ? '❌' : '✅'}</span>
        <span>${state.toast.message}</span>
      </div>
    `;
  }

  function renderAll() {
    renderHeader();
    renderHero();
    renderCategoryTabs();
    renderProducts();
    renderBestSellers();
    renderAboutView();
    renderContactView();
    renderAdminView();
    renderCartDrawer();
    renderProductModal();
    renderCheckoutModal();
    renderOrderConfirmation();
    renderFooter();
    renderFloatingWidgets();
  }

  // --- Exposed Global App Controller (lom) ---
  window.lom = {
    navigate: (tab) => {
      state.currentTab = tab;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      renderAll();
      if (tab === 'admin' && state.adminToken) {
        lom.fetchAdminData();
      }
    },

    selectCategory: (catId) => {
      state.selectedCategory = catId;
      state.currentTab = 'shop';
      renderAll();
    },

    clearSearch: () => {
      state.searchQuery = '';
      renderCategoryTabs();
      renderProducts();
    },

    toggleCart: () => {
      state.cartOpen = !state.cartOpen;
      renderCartDrawer();
    },

    onCardVariantChange: (productId) => {
      const select = document.getElementById(`variant-select-${productId}`);
      const priceElem = document.getElementById(`card-price-${productId}`);
      if (select && priceElem) {
        const selectedOpt = select.options[select.selectedIndex];
        priceElem.innerText = `₹${selectedOpt.getAttribute('data-price')}`;
      }
    },

    addSelectedCardVariantToCart: (productId) => {
      const product = state.products.find(p => p._id === productId);
      if (!product) return;

      const select = document.getElementById(`variant-select-${productId}`);
      const variantId = select ? select.value : product.variants[0].id;
      const variant = product.variants.find(v => v.id === variantId) || product.variants[0];

      lom.addItemToCart(product, variant);
    },

    addItemToCart: (product, variant) => {
      const existing = state.cart.find(i => i.productId === product._id && i.variantId === variant.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        state.cart.push({
          productId: product._id,
          variantId: variant.id,
          name: product.name,
          nameTamil: product.nameTamil,
          size: variant.size,
          price: variant.price,
          unitPriceText: variant.unitPriceText,
          isExternalUseOnly: !!product.isExternalUseOnly,
          quantity: 1,
          shippingWeightKg: variant.shippingWeightKg || 0.5,
          gstRate: product.gstRate || 5,
          hsnCode: product.hsnCode || '1515',
          image: product.images[0]
        });
      }

      saveCart();
      showToast(`Added ${product.name} (${variant.size}) to cart!`);
    },

    updateCartQty: (productId, variantId, delta) => {
      const index = state.cart.findIndex(i => i.productId === productId && i.variantId === variantId);
      if (index !== -1) {
        state.cart[index].quantity += delta;
        if (state.cart[index].quantity <= 0) {
          state.cart.splice(index, 1);
        }
        saveCart();
      }
    },

    removeCartItem: (productId, variantId) => {
      state.cart = state.cart.filter(i => !(i.productId === productId && i.variantId === variantId));
      saveCart();
    },

    openProductModal: (productId) => {
      const p = state.products.find(item => item._id === productId);
      if (p) {
        state.activeProductModal = p;
        renderProductModal();
      }
    },

    closeProductModal: () => {
      state.activeProductModal = null;
      renderProductModal();
    },

    selectModalVariant: (productId, variantId) => {
      const p = state.activeProductModal;
      if (!p) return;
      const v = p.variants.find(item => item.id === variantId);
      if (v) {
        p.variants.forEach(item => {
          const btn = document.getElementById(`modal-var-btn-${item.id}`);
          if (btn) {
            if (item.id === variantId) {
              btn.className = 'p-2.5 rounded-xl border text-left text-xs transition border-amber-600 bg-amber-50/50 font-bold';
            } else {
              btn.className = 'p-2.5 rounded-xl border text-left text-xs transition border-stone-200 hover:border-amber-300';
            }
          }
        });
        const priceElem = document.getElementById('modal-active-price');
        if (priceElem) priceElem.innerText = `₹${v.price}`;
      }
    },

    addActiveModalVariantToCart: () => {
      const p = state.activeProductModal;
      if (!p) return;
      // Default to first variant if none selected
      const selected = p.variants[0];
      lom.addItemToCart(p, selected);
      lom.closeProductModal();
      lom.toggleCart();
    },

    checkModalPincode: async () => {
      const input = document.getElementById('modal-pincode-input');
      const result = document.getElementById('modal-pincode-result');
      if (!input || !result) return;
      const pin = input.value.trim();
      if (pin.length !== 6) {
        result.innerText = 'Please enter a valid 6-digit Indian pincode.';
        return;
      }
      result.innerText = 'Checking courier aggregator...';
      const rates = await calculateShippingRates(pin);
      if (rates && rates.couriers) {
        result.innerHTML = `✓ Delivers to ${rates.zone}: ₹${rates.couriers[0].rate} (${rates.couriers[0].name}, ${rates.couriers[0].estimatedDays})`;
      } else {
        result.innerText = 'Pan-India standard courier available to this pincode.';
      }
    },

    checkCartPincode: async () => {
      const input = document.getElementById('cart-pincode-input');
      if (!input) return;
      const pin = input.value.trim();
      if (pin.length === 6) {
        state.pincode = pin;
        await calculateShippingRates(pin);
        renderCartDrawer();
      }
    },

    applyCoupon: async () => {
      const input = document.getElementById('coupon-code-input');
      if (!input) return;
      const code = input.value.trim();
      if (!code) return;

      try {
        const res = await fetch(`${API_BASE}/api/coupons/validate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, cartTotal: getCartSubtotal() })
        });
        const data = await res.json();
        if (data.success) {
          state.appliedCoupon = data;
          state.couponError = '';
          showToast(data.message);
        } else {
          state.couponError = data.message;
        }
      } catch (e) {
        state.couponError = 'Coupon validation failed.';
      }
      renderCartDrawer();
    },

    removeCoupon: () => {
      state.appliedCoupon = null;
      state.couponError = '';
      renderCartDrawer();
    },

    openCheckout: () => {
      state.cartOpen = false;
      state.checkoutOpen = true;
      renderCartDrawer();
      renderCheckoutModal();
    },

    closeCheckout: () => {
      state.checkoutOpen = false;
      renderCheckoutModal();
    },

    selectCourier: (courierId) => {
      if (state.shippingRates && state.shippingRates.couriers) {
        state.selectedCourier = state.shippingRates.couriers.find(c => c.id === courierId);
        // Update display total
        const totalElem = document.getElementById('checkout-grand-total');
        if (totalElem) {
          totalElem.innerText = formatCurrency(getGrandTotal());
        }
      }
    },

    onPaymentMethodChange: (method) => {
      const codFeeRow = document.getElementById('cod-fee-row');
      const totalElem = document.getElementById('checkout-grand-total');
      const optPrepaid = document.getElementById('pay-opt-prepaid');
      const optCod = document.getElementById('pay-opt-cod');

      if (method === 'cod') {
        codFeeRow?.classList.remove('hidden');
        optCod?.classList.add('border-amber-600', 'bg-amber-50/40');
        optPrepaid?.classList.remove('border-amber-600', 'bg-amber-50/40');
      } else {
        codFeeRow?.classList.add('hidden');
        optPrepaid?.classList.add('border-amber-600', 'bg-amber-50/40');
        optCod?.classList.remove('border-amber-600', 'bg-amber-50/40');
      }

      if (totalElem) {
        totalElem.innerText = formatCurrency(getGrandTotal(method));
      }
    },

    onStateChange: () => {
      const stateVal = document.getElementById('cust-state')?.value;
      // Triggers tax re-check display
    },

    onCheckoutPincodeChange: (pin) => {
      if (pin.length === 6) {
        state.pincode = pin;
        calculateShippingRates(pin).then(() => {
          renderCheckoutModal();
        });
      }
    },

    submitOrder: async (event) => {
      event.preventDefault();
      
      const hasExternal = hasNonEdibleItems();
      const ackCheckbox = document.getElementById('external-ack-checkbox');
      if (hasExternal && (!ackCheckbox || !ackCheckbox.checked)) {
        alert('Please acknowledge that pooja/medicinal oils are for external use only before ordering.');
        return;
      }

      const shippingAddress = {
        fullName: document.getElementById('cust-name').value.trim(),
        phone: document.getElementById('cust-phone').value.trim(),
        addressLine: document.getElementById('cust-address').value.trim(),
        city: document.getElementById('cust-city').value.trim(),
        state: document.getElementById('cust-state').value,
        pincode: document.getElementById('cust-pincode').value.trim(),
        email: document.getElementById('cust-email')?.value.trim() || ''
      };

      const paymentMethodRadio = document.querySelector('input[name="payment-method"]:checked');
      const paymentMethod = paymentMethodRadio ? paymentMethodRadio.value : 'razorpay';

      const orderPayload = {
        items: state.cart,
        shippingAddress,
        paymentMethod,
        selectedCourier: state.selectedCourier,
        couponCode: state.appliedCoupon?.code,
        discount: state.appliedCoupon?.discount || 0,
        externalUseAcknowledged: true
      };

      try {
        const btn = document.getElementById('place-order-btn');
        if (btn) btn.innerHTML = 'Processing Order with Mill...';

        const res = await fetch(`${API_BASE}/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderPayload)
        });
        const data = await res.json();

        if (data.success) {
          // Clear cart
          state.cart = [];
          saveCart();
          state.checkoutOpen = false;
          renderCheckoutModal();

          state.activeOrderConfirmation = data.order;
          renderOrderConfirmation();
          showToast('Order confirmed successfully!');
        } else {
          alert('Error placing order: ' + data.message);
        }
      } catch (err) {
        console.error('Submit order error:', err);
        alert('Could not submit order. Please check network.');
      }
    },

    closeOrderConfirmation: () => {
      state.activeOrderConfirmation = null;
      renderOrderConfirmation();
      lom.navigate('home');
    },

    // Admin Handlers
    adminLogin: async (event) => {
      event.preventDefault();
      const username = document.getElementById('admin-user').value.trim();
      const password = document.getElementById('admin-pass').value.trim();

      try {
        const res = await fetch(`${API_BASE}/api/auth/admin-login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (data.success) {
          state.adminToken = data.token;
          localStorage.setItem('lom_admin_token', data.token);
          showToast('Signed in as Kumar (Proprietor)!');
          lom.fetchAdminData();
        } else {
          alert(data.message);
        }
      } catch (e) {
        alert('Login failed. Check server.');
      }
    },

    adminLogout: () => {
      state.adminToken = null;
      localStorage.removeItem('lom_admin_token');
      renderAdminView();
    },

    fetchAdminData: async () => {
      try {
        const [statsRes, ordersRes] = await Promise.all([
          fetch(`${API_BASE}/api/admin/stats`),
          fetch(`${API_BASE}/api/orders`)
        ]);
        state.adminStats = (await statsRes.json()).stats;
        state.adminOrders = (await ordersRes.json()).orders || [];
        renderAdminView();
      } catch (e) {
        console.error('Fetch admin data error:', e);
      }
    },

    setAdminTab: (tabName) => {
      state.adminTab = tabName;
      renderAdminView();
    },

    updateAdminOrderStatus: async (orderId, newStatus) => {
      try {
        const res = await fetch(`${API_BASE}/api/orders/${orderId}/status`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: newStatus })
        });
        const data = await res.json();
        if (data.success) {
          showToast(`Order status updated to ${newStatus}`);
          lom.fetchAdminData();
        }
      } catch (e) {
        alert('Failed to update status');
      }
    },

    saveVariantUpdate: async (productId, variantIdx) => {
      const price = Number(document.getElementById(`price-${productId}-${variantIdx}`).value);
      const stock = Number(document.getElementById(`stock-${productId}-${variantIdx}`).value);
      const weight = Number(document.getElementById(`weight-${productId}-${variantIdx}`).value);

      const product = state.products.find(p => p._id === productId);
      if (!product) return;

      const updatedVariants = [...product.variants];
      updatedVariants[variantIdx] = {
        ...updatedVariants[variantIdx],
        price,
        stock,
        shippingWeightKg: weight,
        inStock: stock > 0
      };

      try {
        const res = await fetch(`${API_BASE}/api/products/${productId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ variants: updatedVariants })
        });
        const data = await res.json();
        if (data.success) {
          showToast(`Variant updated: ₹${price}, Stock: ${stock}`);
          fetchProducts();
        }
      } catch (e) {
        alert('Update failed');
      }
    },

    saveShippingSettings: async () => {
      const codFee = Number(document.getElementById('admin-cod-fee')?.value || 40);
      try {
        const res = await fetch(`${API_BASE}/api/shipping/settings`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ codHandlingFee: codFee })
        });
        showToast('Courier settings saved successfully!');
      } catch (e) {
        alert('Failed saving settings');
      }
    },

    // WhatsApp Chatbot Handlers
    toggleWhatsAppBot: () => {
      state.whatsappBotOpen = !state.whatsappBotOpen;
      renderFloatingWidgets();
      if (state.whatsappBotOpen) {
        setTimeout(() => {
          document.getElementById('whatsapp-input-field')?.focus();
        }, 100);
      }
    },

    submitWhatsAppInput: (event) => {
      event.preventDefault();
      const input = document.getElementById('whatsapp-input-field');
      if (!input) return;
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      lom.sendWhatsAppMessage(text);
    },

    sendWhatsAppQuickReply: (replyText) => {
      // If quick reply starts with a number like "1. Oil Prices", clean it or send as is
      lom.sendWhatsAppMessage(replyText);
    },

    sendWhatsAppMessage: async (text) => {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      
      // 1. Append User Message
      state.whatsappMessages.push({
        id: Date.now(),
        sender: 'user',
        text,
        time: timeStr
      });
      state.whatsappTyping = true;
      renderFloatingWidgets();

      try {
        // 2. Query Bot Endpoint
        const res = await fetch(`${API_BASE}/api/whatsapp/simulate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: state.user?.phone || '919514761496',
            message: text
          })
        });
        const data = await res.json();

        // 3. Append Bot Reply
        state.whatsappMessages.push({
          id: Date.now() + 1,
          sender: 'bot',
          text: data.reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          quickReplies: data.quickReplies || []
        });
      } catch (err) {
        console.error('WhatsApp Bot connection error:', err);
        state.whatsappMessages.push({
          id: Date.now() + 1,
          sender: 'bot',
          text: 'Vanakkam! Our automated server is temporarily busy. You can call or chat with Kumar directly at +91 9514761496 on WhatsApp: https://wa.me/919514761496',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          quickReplies: ['Talk to Kumar']
        });
      } finally {
        state.whatsappTyping = false;
        renderFloatingWidgets();
      }
    }
  };

  // --- Bootloader ---
  document.addEventListener('DOMContentLoaded', () => {
    renderAll();
    fetchProducts();
  });

})();
