document.addEventListener('DOMContentLoaded', function () {
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('mainNav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      nav.classList.toggle('open');
      toggle.classList.toggle('open');
    });

    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        toggle.classList.remove('open');
      });
    });

    document.addEventListener('click', (e) => {
      if (!nav.contains(e.target) && !toggle.contains(e.target) && nav.classList.contains('open')) {
        nav.classList.remove('open');
        toggle.classList.remove('open');
      }
    });
  }

  // Toast notification system
  function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-message">${message}</span>
      <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
    `;
    container.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
      if (toast.parentElement) toast.remove();
    }, 3000);
  }

  // Handle AJAX form submissions
  document.addEventListener('submit', async function(e) {
    const form = e.target;
    
    // Cart add
    if (form.classList.contains('add-to-cart-form') || form.action.includes('/cart/add/')) {
      e.preventDefault();
      const action = form.action;
      const formData = new FormData(form);
      
      try {
        const res = await fetch(action, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'X-Requested-With': 'XMLHttpRequest'
          },
          body: new URLSearchParams(formData)
        });
        
        const data = await res.json();
        if (data.success) {
          showToast('Added to cart!', 'success');
          updateCartCount(data.totalItems);
        } else {
          showToast(data.message || 'Error adding to cart', 'error');
        }
      } catch (err) {
        showToast('Error adding to cart', 'error');
        console.error(err);
      }
      return;
    }
  });

  function updateCartCount(count) {
    let cartCountEl = document.querySelector('.cart-badge');
    if (!cartCountEl) {
      const wrapper = document.querySelector('.cart-icon-wrapper');
      if (!wrapper) return;
      cartCountEl = document.createElement('span');
      cartCountEl.className = 'cart-badge';
      wrapper.appendChild(cartCountEl);
    }
    cartCountEl.textContent = count;
    cartCountEl.style.display = count > 0 ? 'flex' : 'none';
  }
});

// Make showToast globally available
window.showToast = function(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-message">${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
  `;
  container.appendChild(toast);
  
  setTimeout(() => {
    if (toast.parentElement) toast.remove();
  }, 3000);
};
