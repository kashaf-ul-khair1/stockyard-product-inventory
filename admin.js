(function ($) {
  'use strict';

  var CATEGORIES = ['Electronics', 'Clothing', 'Accessories', 'Home Appliances', 'Beauty', 'Other'];
  var LOW_STOCK = 5;
  var MAX_IMAGE_BYTES = 500 * 1024;
  var MAX_PICK_BYTES = 10 * 1024 * 1024;
  var ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  var PLACEHOLDER = 'data:image/svg+xml;base64,' + btoa(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="100%" height="100%" fill="#dee2e6"/>' +
    '<text x="50%" y="50%" font-size="11" text-anchor="middle" dominant-baseline="middle" fill="#6c757d" font-family="sans-serif">No image</text></svg>'
  );

  var products = [];
  var table;
  var currentId = null;   // null = adding, number = editing
  var newImage = null;    // data URL chosen in the form, or null = keep current
  var deleteId = null;
  var currentStatus = '';

  var formModal, viewModal, deleteModal;

  // ---------- helpers ----------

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

  function money(n) {
    return Number(n).toFixed(2);
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function notify(message, type) {
    var cls = type === 'error' ? 'danger' : 'success';
    var $alert = $('<div class="alert alert-dismissible fade show" role="alert"></div>')
      .addClass('alert-' + cls)
      .text(message)
      .append('<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>');
    $('#notice').empty().append($alert);
    setTimeout(function () { $alert.remove(); }, 4000);
  }

  // Calls the API. Sends the user to the login page if the session is missing.
  function api(path, options) {
    options = options || {};
    var init = { method: options.method || 'GET', credentials: 'same-origin', headers: {} };
    if (options.body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
    return fetch(path, init).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (res.status === 401) {
          window.location.href = 'login.html';
          throw new Error('Your session has ended. Please log in again.');
        }
        if (!res.ok) {
          var err = new Error(data.error || 'Something went wrong. Please try again.');
          err.fields = data.fields || {};
          throw err;
        }
        return data;
      });
    }, function () {
      throw new Error('Cannot reach the server. Check your connection and try again.');
    });
  }

  // ---------- image handling ----------

  function readAsImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('This file could not be read as an image.')); };
      img.src = url;
    });
  }

  // Resizes and compresses the picture in the browser until it is under 500 KB.
  function shrinkImage(file) {
    if (ALLOWED_TYPES.indexOf(file.type) === -1) {
      return Promise.reject(new Error('Only JPG, PNG, or WebP images are allowed.'));
    }
    if (file.size > MAX_PICK_BYTES) {
      return Promise.reject(new Error('Choose an image under 10 MB.'));
    }
    return readAsImage(file).then(function (img) {
      var maxSide = 1200;
      var qualities = [0.9, 0.8, 0.7, 0.6, 0.5];
      for (var attempt = 0; attempt < 8; attempt++) {
        var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        for (var q = 0; q < qualities.length; q++) {
          var dataUrl = canvas.toDataURL('image/webp', qualities[q]);
          var bytes = Math.floor((dataUrl.length - dataUrl.indexOf(',') - 1) * 3 / 4);
          if (bytes <= MAX_IMAGE_BYTES) return dataUrl;
        }
        maxSide = Math.round(maxSide * 0.8);
      }
      throw new Error('This image is still too large after resizing. Choose a smaller image.');
    });
  }

  // ---------- table ----------

  function imageCell(data, type, row) {
    if (type !== 'display') return data ? 'image' : '';
    return '<img src="' + esc(data || PLACEHOLDER) + '" width="48" height="48" class="img-thumbnail" ' +
      'alt="' + esc(row.product_name) + '" data-action="view-image" data-id="' + row.id + '" role="button" tabindex="0">';
  }

  function textCell(data, type) {
    return type === 'display' ? esc(data) : data;
  }

  function moneyCell(data, type) {
    return type === 'display' ? money(data) : data;
  }

  function qtyCell(data, type) {
    if (type !== 'display') return data;
    return data < LOW_STOCK ? '<span class="text-danger fw-semibold">' + data + '</span>' : String(data);
  }

  function statusCell(data, type) {
    if (type !== 'display') return data;
    var cls = data === 'In stock' ? 'success' : data === 'Low stock' ? 'warning' : 'danger';
    return '<span class="badge text-bg-' + cls + '">' + esc(data) + '</span>';
  }

  function actionsCell(data, type, row) {
    if (type !== 'display') return '';
    return '<div class="btn-group btn-group-sm" role="group">' +
      '<button type="button" class="btn btn-outline-secondary" data-action="view" data-id="' + row.id + '">View</button>' +
      '<button type="button" class="btn btn-outline-primary" data-action="edit" data-id="' + row.id + '">Edit</button>' +
      '<button type="button" class="btn btn-outline-danger" data-action="delete" data-id="' + row.id + '">Delete</button>' +
      '</div>';
  }

  function initTable() {
    var exportCols = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    table = $('#productsTable').DataTable({
      data: [],
      columns: [
        { data: 'image', title: 'Image', orderable: false, searchable: false, render: imageCell, className: 'no-export' },
        { data: 'sku', title: 'SKU', render: textCell },
        { data: 'product_name', title: 'Name', render: textCell },
        { data: 'category', title: 'Category', render: textCell },
        { data: 'brand', title: 'Brand', render: textCell },
        { data: 'price', title: 'Price', render: moneyCell },
        { data: 'quantity', title: 'Quantity', render: qtyCell },
        { data: 'supplier_name', title: 'Supplier', render: textCell },
        { data: 'color', title: 'Color', render: textCell },
        { data: 'size', title: 'Size', render: textCell },
        { data: 'description', title: 'Description', render: textCell, className: 'text-truncate', orderable: false },
        { data: 'status', title: 'Status', render: statusCell },
        { data: null, title: 'Actions', orderable: false, searchable: false, render: actionsCell, className: 'text-nowrap no-export' }
      ],
      order: [[2, 'asc']],
      pageLength: 10,
      lengthMenu: [5, 10, 25, 50],
      autoWidth: false,
      dom: "<'row align-items-center mb-2'<'col-md-6'B><'col-md-6'f>>" +
           "<'row'<'col-12'tr>>" +
           "<'row align-items-center mt-2'<'col-md-5'i><'col-md-7'p>>",
      buttons: [
        {
          extend: 'csvHtml5',
          text: 'Export CSV',
          className: 'btn btn-outline-secondary btn-sm me-1',
          filename: 'products',
          exportOptions: { columns: exportCols }
        },
        {
          extend: 'print',
          text: 'Print',
          className: 'btn btn-outline-secondary btn-sm',
          exportOptions: { columns: exportCols }
        }
      ],
      language: { emptyTable: 'No products yet. Click Add product to create one.' }
    });
  }

  function applyFilters() {
    var cat = $('#categoryFilter').val();
    table.column(3).search(cat ? '^' + escapeRegex(cat) + '$' : '', true, false);
    table.column(11).search(currentStatus ? '^' + escapeRegex(currentStatus) + '$' : '', true, false);
    table.draw();
  }

  function renderSummary() {
    var total = products.length;
    var stock = products.reduce(function (s, p) { return s + p.quantity; }, 0);
    var value = products.reduce(function (s, p) { return s + p.price * p.quantity; }, 0);
    var low = products.filter(function (p) { return p.quantity < LOW_STOCK; }).length;
    $('#statTotal').text(total);
    $('#statStock').text(stock.toLocaleString());
    $('#statValue').text(value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    $('#statLow').text(low);
  }

  function loadProducts() {
    return api('api/products').then(function (data) {
      products = data.products;
      table.clear().rows.add(products.map(function (p) {
        return $.extend({}, p, { status: statusOf(p.quantity) });
      })).draw(false);
      applyFilters();
      renderSummary();
    }).catch(function (err) {
      notify(err.message, 'error');
    });
  }

  // ---------- add / edit form ----------

  var FIELDS = ['sku', 'product_name', 'category', 'brand', 'price', 'quantity',
                'supplier_name', 'color', 'size', 'description'];

  function clearFormErrors() {
    $('#productForm .form-control, #productForm .form-select').removeClass('is-invalid');
    $('#productForm [id^="err_"]').text('');
    $('#formError').addClass('d-none').text('');
  }

  function showFieldErrors(errors) {
    Object.keys(errors || {}).forEach(function (key) {
      $('#f_' + key).addClass('is-invalid');
      $('#err_' + key).text(errors[key]);
    });
  }

  function collectForm() {
    var body = {};
    FIELDS.forEach(function (name) { body[name] = $.trim($('#f_' + name).val()); });
    return body;
  }

  function validateForm(body) {
    var errors = {};
    if (!/^[A-Za-z0-9-]{3,40}$/.test(body.sku)) errors.sku = 'SKU must be 3 to 40 letters, numbers, or dashes.';
    if (!body.product_name) errors.product_name = 'Name is required.';
    if (CATEGORIES.indexOf(body.category) === -1) errors.category = 'Choose a category.';
    if (!body.price) errors.price = 'Price is required.';
    else if (!/^\d{1,9}(\.\d{1,2})?$/.test(body.price)) errors.price = 'Price must be 0 or more, with up to 2 decimals.';
    if (body.quantity === '') errors.quantity = 'Quantity is required.';
    else if (!/^\d{1,9}$/.test(body.quantity)) errors.quantity = 'Quantity must be a whole number, 0 or more.';
    return errors;
  }

  function openForm(product) {
    currentId = product ? product.id : null;
    newImage = null;
    clearFormErrors();
    $('#formTitle').text(product ? 'Edit product' : 'Add product');
    $('#productForm')[0].reset();
    FIELDS.forEach(function (name) {
      $('#f_' + name).val(product ? (product[name] == null ? '' : String(product[name])) : '');
    });
    $('#f_image').val('');
    var preview = product && product.image ? product.image : null;
    if (preview) {
      $('#previewImg').attr({ src: preview, alt: 'Current image of ' + product.product_name }).removeClass('d-none');
    } else {
      $('#previewImg').attr('src', '').addClass('d-none');
    }
    formModal.show();
  }

  function submitForm(e) {
    e.preventDefault();
    clearFormErrors();

    var body = collectForm();
    var errors = validateForm(body);
    if (Object.keys(errors).length) {
      showFieldErrors(errors);
      return;
    }
    if (newImage) body.image = newImage;

    var editing = currentId;
    var $btn = $('#saveBtn').prop('disabled', true).text('Saving...');

    var request = editing
      ? api('api/products/' + editing, { method: 'PUT', body: body })
      : api('api/products', { method: 'POST', body: body });

    request.then(function () {
      formModal.hide();
      notify(editing ? 'Product updated.' : 'Product added.');
      return loadProducts();
    }).catch(function (err) {
      if (err.fields && Object.keys(err.fields).length) showFieldErrors(err.fields);
      $('#formError').text(err.message).removeClass('d-none');
    }).then(function () {
      $btn.prop('disabled', false).text('Save');
    });
  }

  $('#f_image').on('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    $('#err_image').text('');
    shrinkImage(file).then(function (dataUrl) {
      newImage = dataUrl;
      $('#previewImg').attr({ src: dataUrl, alt: 'Selected image preview' }).removeClass('d-none');
    }).catch(function (err) {
      newImage = null;
      $('#f_image').val('');
      $('#err_image').text(err.message);
    });
  });

  // ---------- view / delete ----------

  function openView(product) {
    $('#viewTitle').text(product.product_name);
    $('#viewImage').attr({ src: product.image || PLACEHOLDER, alt: product.product_name });
    var $dl = $('#viewDetails').empty();
    var rows = [
      ['SKU', product.sku], ['Category', product.category], ['Brand', product.brand],
      ['Price', money(product.price)], ['Quantity', product.quantity],
      ['Status', statusOf(product.quantity)], ['Supplier', product.supplier_name],
      ['Color', product.color], ['Size', product.size], ['Description', product.description]
    ];
    rows.forEach(function (r) {
      $('<dt class="col-sm-4"></dt>').text(r[0]).appendTo($dl);
      $('<dd class="col-sm-8"></dd>').text(r[1] == null || r[1] === '' ? '-' : String(r[1])).appendTo($dl);
    });
    viewModal.show();
  }

  function openDelete(product) {
    deleteId = product.id;
    $('#deleteName').text(product.product_name);
    deleteModal.show();
  }

  function confirmDelete() {
    if (!deleteId) return;
    var $btn = $('#confirmDeleteBtn').prop('disabled', true);
    api('api/products/' + deleteId, { method: 'DELETE' }).then(function () {
      deleteModal.hide();
      notify('Product deleted.');
      return loadProducts();
    }).catch(function (err) {
      deleteModal.hide();
      notify(err.message, 'error');
    }).then(function () {
      deleteId = null;
      $btn.prop('disabled', false);
    });
  }

  // ---------- wiring ----------

  function findProduct(id) {
    for (var i = 0; i < products.length; i++) {
      if (products[i].id === id) return products[i];
    }
    return null;
  }

  function bindEvents() {
    $('#addBtn').on('click', function () { openForm(null); });
    $('#productForm').on('submit', submitForm);
    $('#confirmDeleteBtn').on('click', confirmDelete);

    $('#categoryFilter').on('change', applyFilters);
    $('#statusFilter').on('click', 'button', function () {
      $('#statusFilter button').removeClass('active');
      $(this).addClass('active');
      currentStatus = $(this).data('status');
      applyFilters();
    });

    $('#productsTable tbody').on('click', '[data-action]', function () {
      var id = Number($(this).data('id'));
      var product = findProduct(id);
      if (!product) return;
      var action = $(this).data('action');
      if (action === 'view' || action === 'view-image') openView(product);
      else if (action === 'edit') openForm(product);
      else if (action === 'delete') openDelete(product);
    });

    $('#logoutBtn').on('click', function () {
      fetch('api/logout', { method: 'POST', credentials: 'same-origin' })
        .finally(function () { window.location.href = 'index.html'; });
    });

    $('#themeToggle').on('click', toggleTheme);
  }

  function toggleTheme() {
    var next = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-bs-theme', next);
    localStorage.setItem('inv-theme', next);
    $('#themeToggle').text(next === 'dark' ? 'Light mode' : 'Dark mode');
  }

  function applySavedTheme() {
    var saved = localStorage.getItem('inv-theme');
    if (saved === 'dark' || saved === 'light') {
      document.documentElement.setAttribute('data-bs-theme', saved);
      $('#themeToggle').text(saved === 'dark' ? 'Light mode' : 'Dark mode');
    }
  }

  $(function () {
    formModal = new bootstrap.Modal('#formModal');
    viewModal = new bootstrap.Modal('#viewModal');
    deleteModal = new bootstrap.Modal('#deleteModal');

    applySavedTheme();
    initTable();
    bindEvents();

    api('api/session').then(function (s) {
      if (!s.logged_in) {
        window.location.href = 'login.html';
        return;
      }
      return loadProducts();
    }).catch(function (err) {
      notify(err.message, 'error');
    });
  });
})(jQuery);
