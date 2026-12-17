$(function () {
  $('#loginForm').on('submit', async function (e) {
    e.preventDefault();

    const email = $('#email').val().trim();
    const password = $('#password').val();
    const errors = {};

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
    if (!password) errors.password = 'Enter your password.';

    $('.form-control').removeClass('is-invalid');
    $('#loginError').addClass('d-none').text('');
    for (const [field, msg] of Object.entries(errors)) {
      $('#' + field).addClass('is-invalid');
      $('#err_' + field).text(msg);
    }
    if (Object.keys(errors).length) return;

    const $btn = $('#loginBtn').prop('disabled', true).text('Logging in...');
    try {
      const res = await fetch('api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: email, password: password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Log in failed. Please try again.');
      window.location.href = 'admin.html';
    } catch (err) {
      $('#loginError').text(err.message).removeClass('d-none');
      $('#password').val('');
    } finally {
      $btn.prop('disabled', false).text('Log in');
    }
  });
});
