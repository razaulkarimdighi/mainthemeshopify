class MainCart extends HTMLElement {
    constructor() {
        super();
        this.sectionId = this.dataset.sectionId;
        this.cartContainer = this.querySelector('#mainCartPage');
        this.debounceTimer = null;
    }

    connectedCallback() {
        this.bindEvents();
        this.setupCheckoutAgreement();
    }

    bindEvents() {
        this.addEventListener('change', (e) => {
            if (e.target.name === 'updates[]') {
                this.handleQuantityChange(e.target);
            }
        });

        this.addEventListener('click', (e) => {
            const input = e.target.closest('.wg-quantity')?.querySelector('input[name="updates[]"]');
            if (e.target.closest('.btnincrease') && input) {
                input.value = parseInt(input.value) + 1;
                input.dispatchEvent(new Event('change', { bubbles: true }));
            } else if (e.target.closest('.btndecrease') && input) {
                const newValue = parseInt(input.value) - 1;
                input.value = Math.max(0, newValue);
                input.dispatchEvent(new Event('change', { bubbles: true }));
            } else if (e.target.closest('.remove-cart')) {
                e.preventDefault();
                const item = e.target.closest('.tf-cart-item');
                this.handleRemoveItem(item);
            }
        });
    }

    setupCheckoutAgreement() {
        const agreeCheckbox = document.getElementById('check-agree');
        const checkoutButton = document.querySelector('button[name="checkout"][form="cart-main-form"]');

        if (agreeCheckbox && checkoutButton) {
            const updateButton = () => {
                checkoutButton.disabled = !agreeCheckbox.checked;
                checkoutButton.style.opacity = agreeCheckbox.checked ? '1' : '0.5';
            };
            agreeCheckbox.addEventListener('change', updateButton);
            updateButton();
        }
    }

    handleRemoveItem(itemElement) {
        const input = itemElement.querySelector('input[name="updates[]"]');
        if (!input) return;
        const lineIndex = input.dataset.index;
        this.updateCartItem(lineIndex, 0, itemElement);
    }

    handleQuantityChange(input) {
        const lineIndex = input.dataset.index;
        const newQuantity = parseInt(input.value);

        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            this.updateCartItem(lineIndex, newQuantity, input);
        }, 300);
    }

    updateCartItem(lineIndex, quantity, targetElement = null) {
        this.setLoadingState(true, targetElement);

        fetch('/cart/change.js', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                line: lineIndex,
                quantity: quantity
            })
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error('Failed to update cart');
                }
                return response.json();
            })
            .then(cart => {
                this.renderSections();
            })
            .catch(error => {
                console.error('Error updating cart:', error);
                this.renderSections();
            })
            .finally(() => {
                this.setLoadingState(false, targetElement);
            });
    }

    renderSections() {
        const sections = this.getSectionsToRender();
        const sectionNames = sections.map(s => s.section).join(',');

        fetch(`${window.Shopify.routes.root}?sections=${sectionNames}`)
            .then((res) => res.json())
            .then((data) => {
                const parser = new DOMParser();
                sections.forEach(({ section, selector }) => {
                    const html = data[section];
                    if (!html) return;

                    const container = document.querySelector(selector);
                    if (!container) return;

                    const doc = parser.parseFromString(html, 'text/html');
                    const newContainer = doc.querySelector(selector);

                    if (newContainer) {
                        container.innerHTML = newContainer.innerHTML;
                    }
                });

                this.reinitializeComponents();
            });
    }

    reinitializeComponents() {
        this.setupCheckoutAgreement();

        if (typeof window.CountDown !== 'undefined') {
            const timers = this.querySelectorAll('.js-countdown');
            timers.forEach(timer => new window.CountDown(timer));
        }

        // If there are other components like tooltips or whatever, re-init them here.
    }

    getSectionsToRender() {
        return [
            {
                id: 'main-cart-page',
                section: 'main-cart',
                selector: '#mainCartPage'
            },
            {
                id: 'cart-icon',
                section: 'cart-icon',
                selector: '#header-cart-icon'
            }
        ];
    }

    setLoadingState(isLoading, targetElement = null) {
        if (targetElement) {
            const lineItem = targetElement.closest('.tf-cart-item');
            if (lineItem) {
                if (isLoading) {
                    lineItem.classList.add('loading');
                    this.addLoaderToItem(lineItem);
                } else {
                    lineItem.classList.remove('loading');
                    this.removeLoaderFromItem(lineItem);
                }
            }
        } else {
            if (isLoading) {
                if (this.cartContainer) this.cartContainer.classList.add('loading');
            } else {
                if (this.cartContainer) this.cartContainer.classList.remove('loading');
            }
        }
    }

    addLoaderToItem(lineItem) {
        if (lineItem.querySelector('.line-item-loader')) return;

        const loader = document.createElement('div');
        loader.className = 'line-item-loader';
        loader.innerHTML = `
          <div class="line-item-loader-overlay"></div>
          <div class="line-item-loader-spinner"></div>
      `;

        loader.style.position = 'absolute'; // Ensure it covers the relative parent
        lineItem.appendChild(loader);
    }

    removeLoaderFromItem(lineItem) {
        const loader = lineItem.querySelector('.line-item-loader');
        if (loader) {
            loader.remove();
        }
    }
}

customElements.define('main-cart', MainCart);
