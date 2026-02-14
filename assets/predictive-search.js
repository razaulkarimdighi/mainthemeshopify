class PredictiveSearch extends HTMLElement {
    constructor(){
        super();

        this.input = this.querySelector('input[type="search"]');
        this.searchResults = this.querySelector('#predictive-search-results');
        if(this.searchResults){
            this.cacheResults = this.searchResults.innerHTML;
        }
        this.sectionId = this.dataset.sectionId;

        this.input.addEventListener('input', this.debounce((event) =>{
            this.onChange(event);
        }, 300).bind(this));
    }

    onChange(){
        const searchTerm = this.input.value.trim();

        if(!searchTerm.length){
            if(this.searchResults && this.cacheResults){
                this.searchResults.innerHTML = this.cacheResults;
            }
            return;
        }

        this.getResults(searchTerm);
    }
    getResults(searchTerm){
        fetch(`/search/suggest?q=${searchTerm}&section_id=${this.sectionId}`)
            .then((response) =>{
                if(!response.ok){
                    return response.text().then(msg => {
                        throw new Error(`Data fetched failed (${response.status}):${msg}`);
                    });
                }
                return response.text();
            })
            .then((text) => {
                const results = new DOMParser().parseFromString(text, 'text/html').querySelector('#predictive-search-results').innerHTML;
                this.searchResults.innerHTML = results;
            })
            .catch((error) => {
                console.error('Rendering failed:', error);
            })
    }

    debounce(fn, wait) {
        let t;
        return (...args) => {
            clearTimeout(t);
            t = setTimeout(() => fn.apply(this, args), wait);
        };
    }
}

customElements.define('predictive-search', PredictiveSearch)