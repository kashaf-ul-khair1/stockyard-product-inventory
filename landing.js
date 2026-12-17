(function ($) {
  'use strict';

  var LOW_STOCK = 5;
  var PLACEHOLDER = 'data:image/svg+xml;base64,' + btoa(
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="100%" height="100%" fill="#dee2e6"/>' +
    '<text x="50%" y="50%" font-size="16" text-anchor="middle" dominant-baseline="middle" fill="#6c757d" font-family="sans-serif">No image</text></svg>'
  );

  var products = [];

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function statusOf(qty) {
    if (qty === 0) return 'Out of stock';
    if (qty < LOW_STOCK) return 'Low stock';
    return 'In stock';
  }

  function card(p) {
    var status = statusOf(p.quantity);
    var cls = status === 'In stock' ? 'success' : status === 'Low stock' ? 'warning' : 'danger';
    return '<div class="col">' +
      '<article class="card h-100 shadow-sm border-0">' +
      '<img src="' + esc(p.image || PLACEHOLDER) + '" class="card-img-top" width="300" height="200" ' +
      'loading="lazy" alt="' + esc(p.product_name) + '">' +
      '<div class="card-body">' +
      '<p class="small text-secondary mb-1">' + esc(p.category) + '</p>' +
      '<h2 class="h6 card-title">' + esc(p.product_name) + '</h2>' +
      '<p class="small mb-2">' + esc(p.brand) + '</p>' +
      '<p class="fw-semibold mb-2">' + Number(p.price).toFixed(2) + '</p>' +
      '<span class="badge text-bg-' + cls + '">' + status + '</span>' +
      '</div></article></div>';
  }

  function render() {
    var q = $.trim($('#searchInput').val()).toLowerCase();
    var cat = $('#categoryFilter').val();
    var list = products.filter(function (p) {
      var text = (p.product_name + ' ' + p.brand + ' ' + p.category).toLowerCase();
      return (!q || text.indexOf(q) !== -1) && (!cat || p.category === cat);
    });
    $('#productGrid').html(list.map(card).join(''));
    $('#emptyMsg').text(products.length === 0 ? 'No products yet.' : 'No products match your search.')
      .toggleClass('d-none', list.length > 0);
  }

  function load() {
    $('#loading').removeClass('d-none');
    $('#errorBox').addClass('d-none');

    fetch('api/public/products', { cache: 'no-store' })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error(data.error || 'Could not load products. Please try again.');
          return data;
        });
      })
      .then(function (data) {
        products = data.products;
        render();
      })
      .catch(function (err) {
        $('#errorBox').text(err.message).removeClass('d-none');
      })
      .then(function () {
        $('#loading').addClass('d-none');
      });
  }

  $(function () {
    $('#searchInput').on('input', render);
    $('#categoryFilter').on('change', render);
    load();
  });
})(jQuery);
