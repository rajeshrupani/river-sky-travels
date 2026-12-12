'use strict';

(function () {
  const header = document.querySelector('[data-header]');
  const menuBtn = document.querySelector('[data-menu]');
  const nav = document.getElementById('site-nav');

  if (header) {
    const onScroll = () => {
      if (window.scrollY > 32) header.classList.add('is-scrolled');
      else header.classList.remove('is-scrolled');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.innerHTML = open
        ? '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg><span class="sr-only">Close menu</span>'
        : '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span class="sr-only">Menu</span>';
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Search tabs
  document.querySelectorAll('.search-panel [data-tab]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const panel = radio.closest('.search-panel');
      if (!panel) return;
      panel.querySelectorAll('.search-form').forEach((form) => {
        form.classList.toggle('is-active', form.dataset.panel === radio.value);
      });
      panel.querySelectorAll('.search-tab').forEach((tab) => {
        const input = tab.querySelector('input');
        tab.classList.toggle('is-active', Boolean(input && input.checked));
      });
    });
  });

  // Preview bar dismiss
  const preview = document.querySelector('[data-preview-bar]');
  const previewClose = document.querySelector('[data-preview-close]');
  if (preview && previewClose) {
    previewClose.addEventListener('click', () => preview.remove());
  }

  // Date inputs: keep return / checkout after departure
  document.querySelectorAll('input[name="date"]').forEach((input) => {
    const form = input.closest('form');
    const ret = form && form.querySelector('input[name="returnDate"]');
    if (!ret) return;
    const sync = () => { ret.min = input.value; if (ret.value && ret.value < input.value) ret.value = input.value; };
    input.addEventListener('change', sync);
    sync();
  });
  document.querySelectorAll('input[name="checkIn"]').forEach((input) => {
    const form = input.closest('form');
    const out = form && form.querySelector('input[name="checkOut"]');
    if (!out) return;
    const sync = () => { out.min = input.value; if (out.value && out.value <= input.value) out.value = input.value; };
    input.addEventListener('change', sync);
    sync();
  });

  // Copy buttons
  document.querySelectorAll('[data-copy-btn]').forEach((button) => {
    button.addEventListener('click', async () => {
      const value = button.getAttribute('data-copy-btn') || '';
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        const temp = document.createElement('textarea');
        temp.value = value;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        temp.remove();
      }
      const original = button.textContent;
      button.textContent = 'Copied';
      setTimeout(() => { button.textContent = original; }, 1600);
    });
  });

  // Payment
  const payButton = document.querySelector('[data-pay-start]');
  if (payButton && window.RS_PAY) {
    const pay = window.RS_PAY;

    const showError = (message) => {
      let box = document.querySelector('.pay-error');
      if (!box) {
        box = document.createElement('div');
        box.className = 'alert alert--error pay-error';
        payButton.parentElement.insertBefore(box, payButton);
      }
      box.textContent = message;
    };

    const submitDemo = () => {
      const form = document.createElement('form');
      form.method = 'post';
      form.action = '/pay/demo';
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'ref';
      input.value = pay.ref;
      form.appendChild(input);
      document.body.appendChild(form);
      form.submit();
    };

    const verify = async (payload) => {
      const response = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref: pay.ref, ...payload }),
      });
      const data = await response.json();
      if (!response.ok || data.error) throw new Error(data.error || 'Payment verification failed');
      window.location.href = `/ticket?ref=${encodeURIComponent(pay.ref)}&paid=1`;
    };

    payButton.addEventListener('click', async () => {
      payButton.disabled = true;
      const label = payButton.innerHTML;
      payButton.textContent = 'Preparing secure checkout…';
      try {
        const response = await fetch('/api/payments/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ref: pay.ref }),
        });
        const order = await response.json();
        if (!response.ok || order.error) throw new Error(order.error || 'Could not start payment');

        if (order.demo) {
          submitDemo();
          return;
        }

        if (order.provider === 'cashfree') {
          if (!window.Cashfree) throw new Error('Cashfree checkout could not load. Check your connection and retry.');
          payButton.textContent = 'Opening secure checkout…';
          const cashfree = window.Cashfree({ mode: order.mode === 'production' ? 'production' : 'sandbox' });
          await cashfree.checkout({
            paymentSessionId: order.paymentSessionId,
            redirectTarget: '_self',
          });
          return;
        }

        if (!window.Razorpay) throw new Error('Payment window could not load. Check your connection and retry.');
        const checkout = new window.Razorpay({
          key: order.keyId || pay.keyId,
          amount: order.amount,
          currency: order.currency || 'INR',
          name: pay.name,
          description: pay.description,
          order_id: order.orderId,
          prefill: pay.customer || {},
          notes: { booking_ref: pay.ref },
          theme: { color: '#063B4A' },
          modal: {
            ondismiss: () => {
              payButton.disabled = false;
              payButton.innerHTML = label;
            },
          },
          handler: async (result) => {
            try {
              await verify({
                razorpay_order_id: result.razorpay_order_id,
                razorpay_payment_id: result.razorpay_payment_id,
                razorpay_signature: result.razorpay_signature,
              });
            } catch (error) {
              showError(error.message);
              payButton.disabled = false;
              payButton.innerHTML = label;
            }
          },
        });
        checkout.on('payment.failed', (event) => {
          showError(event?.error?.description || 'The payment failed. Please try another method.');
          payButton.disabled = false;
          payButton.innerHTML = label;
        });
        checkout.open();
      } catch (error) {
        showError(error.message);
        payButton.disabled = false;
        payButton.innerHTML = label;
      }
    });
  }

  // Auto-submit airline filter when checkboxes change? Keep explicit Apply.
})();
