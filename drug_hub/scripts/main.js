// Estado global da aplicação
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let favorites = JSON.parse(localStorage.getItem('favorites')) || [];
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
let currentProduct = null;
let currentCategory = 'all';

// Inicialização da aplicação
document.addEventListener('DOMContentLoaded', function() {
    updateCartCount();
    checkUserStatus();
    loadPage('home');
    
    // Configurar evento de pesquisa
    document.getElementById('search-input').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            performSearch();
        }
    });
});

// Carregar página
async function loadPage(pageName, category = null) {
    try {
        let url = `pages/${pageName}.html`;
        
        if (pageName.startsWith('admin/')) {
            if (!currentUser || currentUser.role !== 'admin') {
                loadPage('login');
                return;
            }
            url = `pages/${pageName}.html`;
        }
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Página não encontrada');
        
        const content = await response.text();
        document.getElementById('main-content').innerHTML = content;
        
        // Atualizar navegação ativa
        updateActiveNav(pageName, category);
        
        // Executar scripts específicos da página
        executePageScripts(pageName, category);
        
        // Rolar para o topo
        window.scrollTo(0, 0);
        
    } catch (error) {
        console.error('Erro ao carregar página:', error);
        document.getElementById('main-content').innerHTML = `
            <div class="container mt-5">
                <div class="alert alert-danger">
                    <h4>Erro ao carregar a página</h4>
                    <p>${error.message}</p>
                    <button class="btn btn-primary" onclick="loadPage('home')">Voltar para Início</button>
                </div>
            </div>
        `;
    }
}

// Atualizar navegação ativa
function updateActiveNav(pageName, category) {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    if (pageName === 'home') {
        document.querySelector('[onclick="loadPage(\'home\')"]').classList.add('active');
    } else if (pageName === 'products' && category) {
        document.querySelector(`[onclick="loadPage('products', '${category}')"]`).classList.add('active');
    }
}

// Executar scripts específicos de cada página
function executePageScripts(pageName, category) {
    switch(pageName) {
        case 'home':
            loadFeaturedProducts();
            break;
        case 'products':
            currentCategory = category || 'all';
            loadProducts();
            break;
        case 'product-detail':
            if (currentProduct) {
                loadProductDetail(currentProduct);
            }
            break;
        case 'favorites':
            loadFavorites();
            break;
        case 'cart':
            loadCart();
            break;
        case 'checkout':
            loadCheckout();
            break;
        case 'admin/dashboard':
            loadAdminDashboard();
            break;
        case 'admin/products':
            loadAdminProducts();
            break;
        case 'admin/stock':
            loadAdminStock();
            break;
        case 'admin/suppliers':
            loadAdminSuppliers();
            break;
        case 'admin/employees':
            loadAdminEmployees();
            break;
        case 'admin/chat':
            loadAdminChat();
            break;
        case 'admin/stats':
            loadAdminStats();
            break;
    }
}

// Carregar produtos em destaque
async function loadFeaturedProducts() {
    try {
        const response = await fetch('data/products.json');
        const products = await response.json();
        
        const featuredProducts = products.filter(product => product.featured);
        const container = document.getElementById('featured-products');
        
        if (container) {
            container.innerHTML = featuredProducts.map(product => `
                <div class="col-md-6 col-lg-4 col-xl-3">
                    ${createProductCard(product)}
                </div>
            `).join('');
            
            // Adicionar eventos aos cards
            addProductCardEvents();
        }
    } catch (error) {
        console.error('Erro ao carregar produtos em destaque:', error);
    }
}

// Criar card de produto
function createProductCard(product) {
    const isFavorite = favorites.includes(product.id);
    const favoriteClass = isFavorite ? 'active' : '';

    let tarjaBadge = '';
    if (product.tarja !== 'none') {
        const tarjaClass = `tarja-${product.tarja}`;
        tarjaBadge = `<span class="badge badge-tarja ${tarjaClass}">Tarja ${product.tarja}</span>`;
    }

    return `
        <div class="card product-card h-100">
            <div class="position-relative">
                <div class="product-image">
                    ${product.image}
                </div>
                ${tarjaBadge}
                <button class="btn btn-sm position-absolute top-0 start-0 m-2 favorite-btn ${favoriteClass}" data-product-id="${product.id}">
                    <i class="bi bi-heart${isFavorite ? '-fill' : ''}"></i>
                </button>
            </div>
            <div class="card-body d-flex flex-column">
                <h5 class="card-title">${product.name}</h5>
                <p class="card-text flex-grow-1">${product.description.substring(0, 100)}...</p>
                <div class="mt-auto">
                    <div class="price mb-2">R$ ${product.price.toFixed(2)}</div>
                    <button class="btn btn-primary w-100 add-to-cart" data-product-id="${product.id}">
                        <i class="bi bi-cart-plus"></i> Adicionar
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Adicionar eventos aos cards de produto
function addProductCardEvents() {
    // Evento para adicionar ao carrinho
    document.querySelectorAll('.add-to-cart').forEach(btn => {
        btn.addEventListener('click', function() {
            const productId = parseInt(this.getAttribute('data-product-id'));
            addToCart(productId);
        });
    });

    // Evento para favoritar
    document.querySelectorAll('.favorite-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const productId = parseInt(this.getAttribute('data-product-id'));
            toggleFavorite(productId);
            this.classList.toggle('active');
            this.querySelector('i').classList.toggle('bi-heart');
            this.querySelector('i').classList.toggle('bi-heart-fill');
        });
    });

    // Evento para ver detalhes do produto
    document.querySelectorAll('.product-card').forEach(card => {
        card.addEventListener('click', function(e) {
            if (!e.target.closest('.add-to-cart') && !e.target.closest('.favorite-btn')) {
                const productId = parseInt(this.querySelector('.favorite-btn').getAttribute('data-product-id'));
                showProductDetail(productId);
            }
        });
    });
}

// Mostrar detalhes do produto
async function showProductDetail(productId) {
    try {
        const response = await fetch('data/products.json');
        const products = await response.json();
        currentProduct = products.find(p => p.id === productId);
        
        if (currentProduct) {
            loadPage('product-detail');
        }
    } catch (error) {
        console.error('Erro ao carregar detalhes do produto:', error);
    }
}

// Adicionar produto ao carrinho
async function addToCart(productId, quantity = 1) {
    try {
        const response = await fetch('data/products.json');
        const products = await response.json();
        const product = products.find(p => p.id === productId);
        
        if (product) {
            const existingItem = cart.find(item => item.product.id === productId);
            
            if (existingItem) {
                existingItem.quantity += quantity;
            } else {
                cart.push({
                    product: product,
                    quantity: quantity
                });
            }
            
            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartCount();
            showNotification(`${product.name} adicionado ao carrinho!`);
        }
    } catch (error) {
        console.error('Erro ao adicionar produto ao carrinho:', error);
    }
}

// Atualizar contador do carrinho
function updateCartCount() {
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    const cartCount = document.getElementById('cart-count');
    if (cartCount) {
        cartCount.textContent = totalItems;
    }
}

// Mostrar notificação
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} notification`;
    notification.innerHTML = `
        <i class="bi bi-${type === 'success' ? 'check-circle' : 'exclamation-triangle'} me-2"></i>
        ${message}
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Verificar status do usuário
function checkUserStatus() {
    if (currentUser) {
        updateUserInterface();
    }
}

// Atualizar interface do usuário
function updateUserInterface() {
    const userMenu = document.getElementById('user-menu');
    let badgeClass = 'bg-secondary';
    let badgeText = 'Cliente';
    
    if (currentUser.role === 'admin') {
        badgeClass = 'admin-badge';
        badgeText = 'Admin';
    } else if (currentUser.role === 'delivery') {
        badgeClass = 'delivery-badge';
        badgeText = 'Entregador';
    }
    
    userMenu.innerHTML = `
        <div class="dropdown">
            <button class="btn btn-light dropdown-toggle" type="button" data-bs-toggle="dropdown">
                <i class="bi bi-person"></i> ${currentUser.name}
                <span class="badge ${badgeClass} user-badge">${badgeText}</span>
            </button>
            <ul class="dropdown-menu">
                <li><a class="dropdown-item" href="#" onclick="logoutUser()">Sair</a></li>
            </ul>
        </div>
    `;
}

// Login do usuário
function loginUser(event) {
    if (event) event.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const role = document.getElementById('login-role').value;
    
    if (email && password && role) {
        currentUser = {
            name: email.split('@')[0],
            email: email,
            role: role
        };
        
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        updateUserInterface();
        
        if (role === 'admin') {
            loadPage('admin/dashboard');
        } else {
            loadPage('home');
        }
        
        showNotification('Login realizado com sucesso!');
    } else {
        showNotification('Por favor, preencha todos os campos.', 'danger');
    }
}

// Logout do usuário
function logoutUser() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    
    document.getElementById('user-menu').innerHTML = `
        <button class="btn btn-light" onclick="loadPage('login')">
            <i class="bi bi-person"></i> Entrar
        </button>
    `;
    
    loadPage('home');
    showNotification('Logout realizado com sucesso!');
}

// Pesquisar produtos
async function performSearch() {
    const query = document.getElementById('search-input').value.trim();
    if (!query) return;

    try {
        const response = await fetch('data/products.json');
        const products = await response.json();
        
        const results = products.filter(product => 
            product.name.toLowerCase().includes(query.toLowerCase()) ||
            product.description.toLowerCase().includes(query.toLowerCase()) ||
            product.laboratory.toLowerCase().includes(query.toLowerCase())
        );

        // Armazenar resultados temporariamente
        sessionStorage.setItem('searchResults', JSON.stringify(results));
        sessionStorage.setItem('searchQuery', query);
        
        loadPage('search');
    } catch (error) {
        console.error('Erro ao pesquisar produtos:', error);
    }
}

// Carregar mais funções conforme necessário...
// As funções restantes seriam implementadas de forma similar