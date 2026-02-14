class CustomerForm {
  constructor(formOrId) {
    this.form = typeof formOrId === 'string' ? document.getElementById(formOrId) : formOrId;
    if (!this.form) return;

    this.init();
  }

  init() {
    this.form.addEventListener('submit', (e) => this.handleSubmit(e));
  }

  async handleSubmit(e) {
    e.preventDefault();
    this.clearMessages();
    this.setLoading(true);

    const formData = new FormData(this.form);
    const body = new URLSearchParams(formData);

    try {
      const response = await fetch(this.form.action, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body,
      });
      const responseUrl = response.url;
      const text = await response.text();

      this.handleResponse(responseUrl, text);

    } catch (error) {
      console.error('Submission error:', error);
      this.displayMessage('An unknown error occurred. Please try again.');
    } finally {
      this.setLoading(false);
    }
  }

  handleResponse(url, text) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/html');

    const errors = doc.querySelector('.errors') || doc.querySelector('.form-messages .errors');

    if (errors) {
      if (errors.classList.contains('form-messages')) {
        this.displayMessage(errors.innerHTML, 'raw');
      } else {
        this.displayMessage(errors.outerHTML, 'raw');
      }
      return false; // Error handled
    }

    return true; // No errors found
  }

  setLoading(isLoading) {
    const btn = this.form.querySelector('[type="submit"]');
    if (btn) {
      if (isLoading) {
        btn.classList.add('loading');
        btn.disabled = true;
        const span = btn.querySelector('span');
        if (span) span.innerText = 'Processing...';
      } else {
        btn.classList.remove('loading');
        btn.disabled = false;
        const span = btn.querySelector('span');
        if (span) {
          if (this.form.id === 'login-form') span.innerText = 'Log in';
          else if (this.form.id === 'register-form') span.innerText = 'Register in'; // As per HTML
          else if (this.form.id === 'recover-form') span.innerText = 'Reset password';
        }
      }
    }
  }

  clearMessages() {
    const container = this.form.querySelector('.form-messages');
    if (container) container.innerHTML = '';
  }

  displayMessage(content, type = 'error') {
    let container = this.form.querySelector('.form-messages');
    if (!container) {
      container = document.createElement('div');
      container.className = 'form-messages';
      this.form.prepend(container);
    }

    if (type === 'raw') {
      container.innerHTML = content;
    } else if (type === 'error') {
      container.innerHTML = `<div class="errors"><ul><li>${content}</li></ul></div>`;
    } else {
      container.innerHTML = `<p class="form-success">${content}</p>`;
    }

    container.style.display = 'block';
  }
}

class LoginForm extends CustomerForm {
  handleResponse(url, text) {
    if (!super.handleResponse(url, text)) return;

    if (url.includes('/account/login')) {
      window.location.reload();
    } else {
      window.location.href = url;
    }
  }
}

class RegisterForm extends CustomerForm {
  handleResponse(url, text) {
    if (url.includes('shopify.com/authentication')) {
      window.location.href = url;
      return;
    }

    if (!super.handleResponse(url, text)) return;

    window.location.href = url;
  }
}

class RecoverForm extends CustomerForm {
  handleResponse(url, text) {
    // 1. Check for errors
    if (!super.handleResponse(url, text)) return;
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/html');

    const successMessage = doc.querySelector('.form-message--success') || doc.querySelector('.form-success') || doc.querySelector('.note.form-success');

    if (successMessage) {
      this.displayMessage(successMessage.outerHTML, 'raw');
    } else {
      // Fallback if we can't find the element but assume success because no errors
      this.displayMessage('If that email address is in our system, you will receive an email to reset your password shortly.', 'success');
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('login-form')) new LoginForm('login-form');
  if (document.getElementById('register-form')) new RegisterForm('register-form');
  if (document.getElementById('recover-form')) new RecoverForm('recover-form');
});


// Code for update address
class AddressForm extends CustomerForm {
  init() {
    super.init();

    this.countrySelect = this.form.querySelector('select[name="address[country]"]');
    this.provinceSelect = this.form.querySelector('select[name="address[province]"]');
    this.provinceContainer = this.form.querySelector('[id^="AddressProvinceContainer"]');

    if (!this.countrySelect || !this.provinceSelect) return;

    this.countrySelect.addEventListener('change', this.handleCountryChange.bind(this));

    const countryDefault = this.countrySelect.getAttribute('data-default');
    if (countryDefault) {
      this.countrySelect.value = countryDefault;
    }

    const selectedCountryOption = this.countrySelect.options[this.countrySelect.selectedIndex];
    const provinces = selectedCountryOption.getAttribute('data-provinces');
    this.populateProvinces(provinces);
  }

  handleResponse(url, text) {
    if (!super.handleResponse(url, text)) return;
    window.location.reload();
  }

  handleCountryChange(event) {
    const target = event.target;
    const selectedOption = target.options[target.selectedIndex];
    const provinces = selectedOption.getAttribute('data-provinces');
    this.populateProvinces(provinces);
  }

  populateProvinces(provincesJSON) {
    let provinces = [];
    try {
      provinces = JSON.parse(provincesJSON);
    } catch (e) {
      provinces = [];
    }

    this.provinceSelect.innerHTML = '';

    if (provinces && provinces.length > 0) {
      const defaultProvince = this.provinceSelect.getAttribute('data-default');
      let optionsHtml = '';

      provinces.forEach(function (province) {
        const [name, code] = province;
        const isSelected = defaultProvince === name || defaultProvince === code;
        optionsHtml += `<option value="${name}" ${isSelected ? 'selected' : ''}>${name}</option>`;
      });

      this.provinceSelect.innerHTML = optionsHtml;

      if (this.provinceContainer) {
        this.provinceContainer.style.display = 'block';
      }
    } else {
      if (this.provinceContainer) {
        this.provinceContainer.style.display = 'none';
      }
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const addressForms = document.querySelectorAll('.wd-form-address');
  addressForms.forEach(form => {
    new AddressForm(form);
  });
});
