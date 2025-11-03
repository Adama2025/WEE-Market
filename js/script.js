/* WEE Market - script.js
   Prototype: gestion utilisateurs, paiement simulé, dashboard, produits, marché simulé.
   Stockage: localStorage (users, market sample).
*/

const APP = {
  usersKey: 'weem_users_v1',
  marketKey: 'weem_market_v1',
  currentUser: null,
  simVisitorsInterval: null
};

/* ---------- Helpers ---------- */
function qs(sel){ return document.querySelector(sel) }
function qsa(sel){ return Array.from(document.querySelectorAll(sel)) }
function saveUsers(users){ localStorage.setItem(APP.usersKey, JSON.stringify(users)) }
function loadUsers(){ return JSON.parse(localStorage.getItem(APP.usersKey) || '[]') }
function saveMarket(data){ localStorage.setItem(APP.marketKey, JSON.stringify(data)) }
function loadMarketData(){ return JSON.parse(localStorage.getItem(APP.marketKey) || 'null') }

/* Escape html to avoid injection when inserting text content */
function escapeHtml(s=''){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;') }

/* ---------- AUTH: register / login ---------- */
qs('#btn-show-register').addEventListener('click', ()=>{ qs('#login-form').classList.add('hidden'); qs('#register-form').classList.remove('hidden'); })
qs('#btn-show-login').addEventListener('click', ()=>{ qs('#register-form').classList.add('hidden'); qs('#login-form').classList.remove('hidden'); })

qs('#btn-register').addEventListener('click', ()=>{
  const name = qs('#reg-name').value.trim();
  const email = qs('#reg-email').value.trim().toLowerCase();
  const pass = qs('#reg-pass').value;
  const pass2 = qs('#reg-pass2').value;
  const msg = qs('#reg-msg');
  msg.textContent = '';
  if(!name || !email || !pass){ msg.textContent = 'Tous les champs sont obligatoires.'; return; }
  if(pass !== pass2){ msg.textContent = 'Les mots de passe ne correspondent pas.'; return; }
  let users = loadUsers();
  if(users.find(u=>u.email===email)){ msg.textContent = 'Email déjà utilisé.'; return; }
  const account = {
    name, email, pass,
    boutique: name,
    shopDesc: '',
    shopColor: '#f97316',
    shopLogo: '', // base64
    produits: [],
    sales: 0,
    visitors: 0,
    hasPaid: false
  };
  users.push(account);
  saveUsers(users);
  msg.textContent = 'Compte créé ✅ Connecte-toi.';
  setTimeout(()=>{ qs('#register-form').classList.add('hidden'); qs('#login-form').classList.remove('hidden'); }, 800);
});

qs('#btn-login').addEventListener('click', ()=>{
  const email = qs('#login-email').value.trim().toLowerCase();
  const pass = qs('#login-pass').value;
  const msg = qs('#login-msg');
  msg.textContent = '';
  let users = loadUsers();
  const user = users.find(u=>u.email===email && u.pass===pass);
  if(!user){ msg.textContent = 'Email ou mot de passe incorrect.'; return; }
  APP.currentUser = user;
  // go to payment or dashboard
  qs('#auth-area').classList.add('hidden');
  if(user.hasPaid){
    showDashboard();
  } else {
    qs('#payment-area').classList.remove('hidden');
  }
});

/* ---------- PAYMENT (simulé) ---------- */
let selectedPaymentMethod = null;
qsa('.payment-method').forEach(el=>{
  el.addEventListener('click', ()=> {
    qsa('.payment-method').forEach(x=>x.classList.remove('selected'));
    el.classList.add('selected');
    selectedPaymentMethod = el.dataset.method || el.textContent;
  });
});
qs('#btn-pay-cancel').addEventListener('click', ()=> {
  qs('#payment-area').classList.add('hidden'); qs('#auth-area').classList.remove('hidden'); APP.currentUser = null;
});

qs('#btn-pay').addEventListener('click', ()=>{
  const msg = qs('#pay-msg');
  if(!selectedPaymentMethod){ msg.textContent = 'Sélectionne un moyen de paiement.'; return; }
  msg.textContent = 'Paiement simulé en cours...';
  setTimeout(()=>{
    // success
    msg.textContent = `Paiement effectué via ${selectedPaymentMethod} ✅`;
    APP.currentUser.hasPaid = true;
    // save user
    let users = loadUsers();
    users = users.map(u=> u.email === APP.currentUser.email ? APP.currentUser : u);
    saveUsers(users);
    setTimeout(()=>{
      qs('#payment-area').classList.add('hidden');
      showDashboard();
    }, 900);
  }, 900);
});

/* ---------- DASHBOARD UI ---------- */
function showDashboard(){
  // header display
  qs('#site-title').textContent = 'WEE Market';
  qs('#top-nav').classList.remove('hidden');
  qs('#dashboard').classList.remove('hidden');
  qs('#auth-area').classList.add('hidden');
  qs('#payment-area').classList.add('hidden');

  // apply shop settings
  applyShopSettingsToUI();
  renderStats();
  renderProductsList();
  renderMarket();
  startVisitorSimulation();
}

/* navigation */
qsa('.menu-btn').forEach(btn=>{
  btn.addEventListener('click', ()=> showSection(btn.dataset.section));
});
qs('#nav-logout').addEventListener('click', logout);
qs('#btn-logout-side').addEventListener('click', logout);

function showSection(name){
  qsa('.section').forEach(s=> s.classList.add('hidden'));
  qs('#section-'+name).classList.remove('hidden');
  // set active menu style
  qsa('.menu-btn').forEach(b=> b.classList.toggle('active', b.dataset.section===name));
}

/* apply shop settings in sidebar/header */
function applyShopSettingsToUI(){
  const user = APP.currentUser;
  qs('#shop-name-display').textContent = user.boutique || user.name;
  qs('#shop-desc-display').textContent = user.shopDesc || 'Personnalise ta boutique depuis Paramètres';
  // color
  document.documentElement.style.setProperty('--primary', user.shopColor || '#f97316');
  // logo
  if(user.shopLogo){
    qs('#shop-logo').src = user.shopLogo;
    qs('#shop-logo').classList.remove('hidden');
    qs('#shop-logo-placeholder').classList.add('hidden');
    qs('#global-logo').src = user.shopLogo; qs('#global-logo').classList.remove('hidden');
  } else {
    qs('#shop-logo').classList.add('hidden');
    qs('#shop-logo-placeholder').classList.remove('hidden');
    qs('#global-logo').classList.add('hidden');
  }
  // fill settings inputs
  qs('#shop-name').value = user.boutique || '';
  qs('#shop-email').value = user.email || '';
  qs('#shop-color').value = user.shopColor || '#f97316';
  qs('#shop-desc').value = user.shopDesc || '';
}

/* ---------- PRODUCTS ---------- */
qs('#btn-new-product').addEventListener('click', ()=> {
  showSection('products');
  openAddProductForm();
});
qs('#center-add').addEventListener('click', ()=> openAddProductForm());
qs('#btn-cancel-prod').addEventListener('click', ()=> closeAddProductForm());
qs('#btn-save-prod').addEventListener('click', saveProduct);

function openAddProductForm(){
  qs('#product-form').classList.remove('hidden');
  qs('#empty-placeholder').classList.add('hidden');
  // clear
  qs('#prod-name').value=''; qs('#prod-price').value=''; qs('#prod-desc').value=''; qs('#prod-specs').value=''; qs('#prod-img').value='';
  qs('#prod-msg').textContent='';
}

function closeAddProductForm(){
  qs('#product-form').classList.add('hidden');
  qs('#empty-placeholder').classList.remove('hidden');
  qs('#prod-msg').textContent='';
}

/* Read file input to base64 */
function fileToBase64(file, cb){
  if(!file){ cb(''); return; }
  const r = new FileReader();
  r.onload = e => cb(e.target.result);
  r.onerror = ()=> cb('');
  r.readAsDataURL(file);
}

/* Save product */
function saveProduct(){
  const name = qs('#prod-name').value.trim();
  const price = parseFloat(qs('#prod-price').value);
  const desc = qs('#prod-desc').value.trim();
  const specs = qs('#prod-specs').value.trim();
  const fileInput = qs('#prod-img');
  const msg = qs('#prod-msg');
  msg.textContent = '';
  if(!name || isNaN(price)){ msg.textContent = 'Nom et prix obligatoires.'; return; }
  const file = fileInput.files[0];
  fileToBase64(file, (imgData)=>{
    const prod = { id: Date.now()+Math.random(), name, price, desc, specs, img: imgData || '' };
    APP.currentUser.produits.unshift(prod);
    updateCurrentUserStorage();
    renderProductsList();
    renderStats();
    msg.textContent = 'Produit ajouté ✅';
    setTimeout(()=>{ closeAddProductForm(); qs('#prod-msg').textContent = ''; }, 900);
  });
}

/* Render products in dashboard */
function renderProductsList(){
  const list = qs('#prod-list');
  list.innerHTML = '';
  if(!APP.currentUser.produits.length){
    qs('#empty-placeholder').classList.remove('hidden');
    qs('#product-form').classList.add('hidden');
  } else {
    qs('#empty-placeholder').classList.add('hidden');
    APP.currentUser.produits.forEach(p=>{
      const el = document.createElement('div');
      el.className = 'prod-card card';
      el.innerHTML = `
        ${p.img? `<img src="${p.img}" alt="${escapeHtml(p.name)}">` : ''}
        <h4>${escapeHtml(p.name)}</h4>
        <p class="muted">${escapeHtml(p.desc || '')}</p>
        <p><strong>${p.price} €</strong></p>
        <p class="muted small">Caractéristiques: ${escapeHtml(p.specs || '')}</p>
        <div class="row" style="margin-top:8px">
          <button class="btn" data-action="edit" data-id="${p.id}">Modifier</button>
          <button class="btn" data-action="delete" data-id="${p.id}">Supprimer</button>
          <button class="btn primary" data-action="view" data-id="${p.id}">Voir</button>
        </div>
      `;
      list.appendChild(el);
    });
    // attach actions
    qsa('[data-action="delete"]').forEach(btn=>{
      btn.addEventListener('click', e=>{
        const id = e.target.dataset.id;
        APP.currentUser.produits = APP.currentUser.produits.filter(p=> String(p.id) !== String(id));
        updateCurrentUserStorage();
        renderProductsList();
        renderMarket();
        renderStats();
      });
    });
    qsa('[data-action="edit"]').forEach(btn=>{
      btn.addEventListener('click', e=>{
        const id = e.target.dataset.id;
        const p = APP.currentUser.produits.find(x=> String(x.id)===String(id));
        if(!p) return;
        // fill form with product and open
        qs('#prod-name').value = p.name;
        qs('#prod-price').value = p.price;
        qs('#prod-desc').value = p.desc;
        qs('#prod-specs').value = p.specs;
        qs('#product-form').classList.remove('hidden');
        qs('#empty-placeholder').classList.add('hidden');
        // edit mode: remove product then saving will re-add
        APP.currentUser.produits = APP.currentUser.produits.filter(x=> String(x.id)!==String(id));
        updateCurrentUserStorage();
      });
    });
    qsa('[data-action="view"]').forEach(btn=>{
      btn.addEventListener('click', e=>{
        const id = e.target.dataset.id;
        const p = APP.currentUser.produits.find(x=> String(x.id)===String(id));
        if(!p) return;
        // show simple modal
        alert(`Produit: ${p.name}\nPrix: ${p.price} €\n\n${p.desc}\n\nCaractéristiques: ${p.specs}`);
      });
    });
  }
}

/* ---------- MARKET (simulé) ---------- */
function generateSampleMarket(){
  // create 12-18 shops with products
  const shopNames = ['SunShop','NdiayeStore','UrbanVibes','SoleilBoutique','BazarX','BlueMarket','WEEStore','LocalGoods','KeurKroon','MansaShop','CocoMarket','Tendance'];
  const productNames = ['Casquette', 'T-shirt', 'Sac', 'Chaussures', 'Montre', 'Bracelet', 'Pantalon', 'Robe', 'Lunettes', 'Hauts'];
  const market = [];
  const shopsCount = 12 + Math.floor(Math.random()*7); // 12-18
  for(let i=0;i<shopsCount;i++){
    const name = shopNames[Math.floor(Math.random()*shopNames.length)] + (Math.random()<0.5? '':' '+(Math.floor(Math.random()*99)));
    const shop = { id: 's'+i, name, products: [] };
    const prodCount = 2 + Math.floor(Math.random()*6); // 2-7 products
    for(let j=0;j<prodCount;j++){
      const pn = productNames[Math.floor(Math.random()*productNames.length)];
      const price = (5 + Math.floor(Math.random()*95)) + (Math.random()<0.5?0.99:0);
      const p = {
        id: `${i}-${j}`,
        name: pn + (Math.random()<0.4? ' '+(Math.floor(Math.random()*999)):''),
        price: price.toFixed(2),
        desc: `Produit ${pn} de qualité - idéal pour votre boutique.`,
        specs: 'Taille: M, Couleur: Noir',
        img: '' // keep empty to avoid heavy data
      };
      shop.products.push(p);
    }
    market.push(shop);
  }
  saveMarket(market);
  return market;
}

function renderMarket(){
  let market = loadMarketData();
  if(!market){
    market = generateSampleMarket();
  }
  const list = qs('#market-list');
  list.innerHTML = '';
  market.forEach(shop=>{
    shop.products.forEach(p=>{
      const el = document.createElement('div');
      el.className = 'prod-card card';
      el.innerHTML = `
        <h4>${escapeHtml(p.name)}</h4>
        <p class="muted">${escapeHtml(p.desc)}</p>
        <p><strong>${p.price} €</strong> — Boutique: ${escapeHtml(shop.name)}</p>
        <div class="row">
          <button class="btn" data-buy-sim="${escapeHtml(p.name)}">Simuler achat</button>
        </div>
      `;
      list.appendChild(el);
    });
  });
  qsa('[data-buy-sim]').forEach(btn=>{
    btn.addEventListener('click', e=>{
      // when user "buys" product from market, increment their sales
      APP.currentUser.sales = (APP.currentUser.sales || 0) + 1;
      updateCurrentUserStorage();
      renderStats();
      alert('Achat simulé — vente enregistrée pour ta boutique');
    });
  });
}

/* ---------- SETTINGS ---------- */
qs('#btn-save-settings').addEventListener('click', ()=>{
  const name = qs('#shop-name').value.trim();
  const email = qs('#shop-email').value.trim().toLowerCase();
  const color = qs('#shop-color').value;
  const desc = qs('#shop-desc').value.trim();
  const logoFile = qs('#shop-logo-input').files[0];
  const msg = qs('#settings-msg');
  msg.textContent = '';
  // handle logo if provided
  fileToBase64(logoFile, (data)=>{
    if(name) APP.currentUser.boutique = name;
    if(email) APP.currentUser.email = email;
    APP.currentUser.shopColor = color || APP.currentUser.shopColor;
    APP.currentUser.shopDesc = desc || APP.currentUser.shopDesc;
    if(data) APP.currentUser.shopLogo = data;
    updateCurrentUserStorage();
    applyShopSettingsToUI();
    msg.textContent = 'Paramètres enregistrés ✅';
    setTimeout(()=> msg.textContent = '', 1200);
  });
});

qs('#btn-reset-settings').addEventListener('click', ()=>{
  // reset to defaults
  APP.currentUser.shopColor = '#f97316';
  APP.currentUser.shopLogo = '';
  APP.currentUser.shopDesc = '';
  APP.currentUser.boutique = APP.currentUser.name;
  updateCurrentUserStorage();
  applyShopSettingsToUI();
});

/* ---------- Stats / Visitors / Sales ---------- */
function renderStats(){
  qs('#stat-sales').textContent = APP.currentUser.sales || 0;
  qs('#stat-products').textContent = APP.currentUser.produits.length || 0;
  qs('#stat-visitors').textContent = APP.currentUser.visitors || 0;
}

function updateCurrentUserStorage(){
  let users = loadUsers();
  users = users.map(u => u.email === APP.currentUser.email ? APP.currentUser : u);
  saveUsers(users);
}

/* Simulate visitors count increasing randomly while dashboard open */
function startVisitorSimulation(){
  if(APP.simVisitorsInterval) clearInterval(APP.simVisitorsInterval);
  APP.simVisitorsInterval = setInterval(()=>{
    // increment visitors randomly
    APP.currentUser.visitors = (APP.currentUser.visitors || 0) + Math.floor(Math.random()*3); // 0-2
    updateCurrentUserStorage();
    renderStats();
  }, 2500);
}

/* Quick simulate a sale (from your own product) */
qs('#btn-sim-sale').addEventListener('click', ()=>{
  APP.currentUser.sales = (APP.currentUser.sales || 0) + 1;
  updateCurrentUserStorage();
  renderStats();
  alert('Vente simulée — chiffre de vente incrémenté.');
});

/* ---------- Logout ---------- */
function logout(){
  APP.currentUser = null;
  if(APP.simVisitorsInterval) clearInterval(APP.simVisitorsInterval);
  qs('#dashboard').classList.add('hidden');
  qs('#auth-area').classList.remove('hidden');
  qs('#top-nav').classList.add('hidden');
  // clear login fields
  qs('#login-email').value = ''; qs('#login-pass').value = '';
}

/* ---------- Init: check if users exist and set sample market ---------- */
(function init(){
  // if no market sample, generate
  if(!loadMarketData()) generateSampleMarket();

  // Optional: if 0 users, create a demo account (for testing)
  const users = loadUsers();
  if(users.length === 0){
    // leave empty — user will register
  }

  // top nav actions
  qs('#nav-dashboard')?.addEventListener('click', ()=> {
    if(APP.currentUser && APP.currentUser.hasPaid) showDashboard();
  });

  // prepare home section content
  showSection('home');
})();
