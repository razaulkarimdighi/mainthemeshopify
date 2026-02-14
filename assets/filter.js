class Filter{
    constructor() {
        this.init();
    }

    init(){
        this.cacheElements();
        this.bindEvents();
        this.initPriceSlider();
    }

    cacheElements(){
        this.selectors = {
            form: '#facet-filter-form',
            sortBy: '#sort-by',
            productGrid: '.wrapper-control-shop', // Main container for product grid
            productCountGrid: '#product-count-grid', // Product count found display
            filterBody: '.canvas-body',
            priceRange: '#price-value-range', // Price slider container
            priceMin: '#price-min-value', // Display text for min price
            priceMax: '#price-max-value', // Display text for max price
            inputMin: '#min_price', // Hidden input for min price
            inputMax: '#max_price', // Hidden input for max price
            appliedFilters: '#applied-filters', // Container for active filter tags
            removeAll: '#remove-all', // 'Remove All' button
            pagination: '#product-pagination' // Pagination container

        }

        this.form = document.querySelector(this.selectors.form);
        this.sortBy = document.querySelector(this.selectors.sortBy);
    }

    bindEvents(){
        if(this.form){
            this.form.addEventListener('change', this.onFilterChange.bind(this));
            this.form.addEventListener('submit', (e)=> e.preventDefault());
        }

        if(this.sortBy){
            this.sortBy.addEventListener('change', this.onSortChange.bind(this));
        }

        window.addEventListener('popstate', this.onHistoryChange.bind(this));

        document.addEventListener('click', (e) => {
            const link = e.target.closest('.remove-filter');
            if(link && link.href){
                e.preventDefault();
                this.onRemoveFilter(link.href);
            }
            const paginationLink = e.target.closest(`${this.selectors.pagination} a`);
            if(paginationLink && paginationLink.href){
                e.preventDefault();
                this.onPaginationClick(paginationLink.href);
            }
        })
    }

    onRemoveFilter(href){
        const url = new URL(href);
        const searchParams = url.searchParams.toString();
        this.updateUrl(searchParams);
        this.fetchSection(searchParams);
    }

    initPriceSlider() {
        const slider = document.querySelector(this.selectors.priceRange);
        if (!slider) return;

        const inputMin = document.querySelector(this.selectors.inputMin);
        const inputMax = document.querySelector(this.selectors.inputMax);
        const outputMin = document.querySelector(this.selectors.priceMin);
        const outputMax = document.querySelector(this.selectors.priceMax);

        const min = parseFloat(slider.dataset.min || 0);
        const max = parseFloat(slider.dataset.max || 1000);
        const currentMin = inputMin && inputMin.value ? parseFloat(inputMin.value) : min;
        const currentMax = inputMax && inputMax.value ? parseFloat(inputMax.value) : max;

        // Safely handle existing slider instances to prevent errors
        if (slider.noUiSlider || slider.classList.contains('noUi-target')) {
            if (slider.noUiSlider) {
                slider.noUiSlider.destroy();
            }
        }

        if (slider.noUiSlider) return;

        try {
            noUiSlider.create(slider, {
                start: [currentMin, currentMax],
                connect: true,
                step: 1,
                range: {
                    'min': min,
                    'max': max
                }
            });

            // Update hidden inputs and display text when slider moves
            slider.noUiSlider.on('update', (values, handle) => {
                const value = Math.round(values[handle]);
                if (handle === 0) {
                    if (outputMin) outputMin.textContent = value;
                    if (inputMin) inputMin.value = value;
                } else {
                    if (outputMax) outputMax.textContent = value;
                    if (inputMax) inputMax.value = value;
                }
            });

            // Trigger filter update when handle is dropped
            slider.noUiSlider.on('change', () => {
                this.updateSection();
            });
        } catch (e) {
            console.error("noUiSlider initialization failed:", e);
        }
    }

    onFilterChange(event){
        this.updateSection();
    }

    onSortChange(event){
        this.updateSection();
    }

    onHistoryChange(event){
        const searchParams = new URL(window.location).searchParams.toString();
        this.fetchSection(searchParams);
    }

    updateSection(){
        const searchParams = this.buildSearchParams();
        this.updateUrl(searchParams);
        this.fetchSection(searchParams);
    }

    onPaginationClick(href){
        const url = new URL(href);
        const searchParams = url.searchParams.toString();
        this.updateUrl(searchParams);
        this.fetchSection(searchParams);
    }

    buildSearchParams(){
        const formData = new FormData(this.form);
        const searchParams = new URLSearchParams(formData);

        if(this.sortBy){
            searchParams.set('sort_by', this.sortBy.value);
        }

        const keysForDel = [];
        searchParams.forEach((value, key) => {
            if(value === "") keysForDel.push(key);
        });
        keysForDel.forEach(key => searchParams.delete(key));

        return searchParams.toString();
    }

    updateUrl(searchParams){
        const newUrl = `${window.location.pathname}?${searchParams}`;
        window.history.pushState({path: newUrl}, '', newUrl);
    }

    fetchSection(searchParams){
        const sectionElement = document.getElementById('gridLayout').closest('.shopify-section');
        const sectionId = sectionElement.querySelector('.tf-shop-control').dataset.sectionId;

        const url = `${window.location.pathname}?section_id=${sectionId}&${searchParams}`;
        
        fetch(url)
            .then(response => response.text())
            .then(responseText => {
                this.renderSection(responseText);
            })
            .catch(error => {
                console.error('Error fetching section:', error);
            })
    }

    renderSection(responseText){
        const parser = new DOMParser();
        const html = parser.parseFromString(responseText, 'text/html');

        // update Grid Content
        const sourceGrid = html.querySelector(this.selectors.productGrid);
        const targerGrid = document.querySelector(this.selectors.productGrid);
        if(sourceGrid && targerGrid){
            targerGrid.innerHTML = sourceGrid.innerHTML;
        }

        // Update Filter Form
        const sourceForm = html.querySelector(this.selectors.form);
        const targetForm = document.querySelector(this.selectors.form);
        if(sourceForm && targetForm){
            targetForm.innerHTML = sourceForm.innerHTML;
        }

        // Update Pagination
        const sourcePagination = html.querySelector(this.selectors.pagination);
        const targetPagination = document.querySelector(this.selectors.pagination);
        if(sourcePagination && targetPagination){
            targetPagination.innerHTML = sourcePagination.innerHTML;
        }

        this.initPriceSlider();
    }
}

document.addEventListener('DOMContentLoaded', () =>{
    new Filter();
})