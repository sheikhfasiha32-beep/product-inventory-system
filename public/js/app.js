
"use strict";

let products = [];
let table = null;
let selectedImageBase64 = "";
let selectedImageMime = "";

$(document).ready(function () {
    initializeMessageArea();
    initializeTable();
    initializeStatusFilter();
    setupEvents();
    checkLogin();
});

// Create message area automatically
function initializeMessageArea() {
    if ($("#messageArea").length === 0) {
        $(".container-fluid.p-4").prepend(
            '<div id="messageArea" class="mb-3"></div>'
        );
    }
}

// Check login and load products
async function checkLogin() {
    try {
        const response = await fetch("/api/products");

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load products.");
        }

        products = data.products || [];

        table.clear();
        table.rows.add(products);
        table.draw();

        updateSummary();

    } catch (error) {
        console.error(error);
        showMessage(error.message, "danger");
    }
}

// Initialize DataTable
function initializeTable() {
    table = $("#productTable").DataTable({
        data: [],
        pageLength: 10,
        order: [],
        columns: [
            {
                data: "image",
                render: function (data, type) {
                    if (type !== "display") return "";

                    if (!isValidImage(data)) {
                        return "No Image";
                    }

                    return `
                        <img
                            src="${data}"
                            alt="Product"
                            width="45"
                            height="45"
                            class="rounded img-thumbnail"
                            data-action="image"
                        >
                    `;
                }
            },
            {
                data: "product_name",
                render: $.fn.dataTable.render.text()
            },
            {
                data: "sku",
                render: $.fn.dataTable.render.text()
            },
            {
                data: "category",
                render: $.fn.dataTable.render.text()
            },
            {
                data: "brand",
                render: $.fn.dataTable.render.text()
            },
            {
                data: "supplier",
                render: $.fn.dataTable.render.text()
            },
            {
                data: "purchase_price",
                render: function (data) {
                    return Number(data || 0).toFixed(2);
                }
            },
            {
                data: "selling_price",
                render: function (data) {
                    return Number(data || 0).toFixed(2);
                }
            },
            {
                data: "quantity"
            },
            {
                data: "status",
                render: $.fn.dataTable.render.text()
            },
            {
                data: "description",
                render: $.fn.dataTable.render.text()
            },
            {
                data: "id",
                orderable: false,
                searchable: false,
                render: function (id) {
                    const safeId = Number(id);

                    return `
                        <div class="btn-group btn-group-sm">
                            <button
                                class="btn btn-info"
                                data-action="view"
                                data-id="${safeId}">
                                View
                            </button>

                            <button
                                class="btn btn-warning"
                                data-action="edit"
                                data-id="${safeId}">
                                Edit
                            </button>

                            <button
                                class="btn btn-danger"
                                data-action="delete"
                                data-id="${safeId}">
                                Delete
                            </button>
                        </div>
                    `;
                }
            }
        ],
        language: {
            emptyTable: "No products available. Click Add Product to begin.",
            search: "Search products:",
            lengthMenu: "Show _MENU_ products",
            info: "Showing _START_ to _END_ of _TOTAL_ products"
        }
    });
}

// Add status filter
function initializeStatusFilter() {
    const filter = $(`
        <div class="mb-3">
            <label for="statusFilter" class="form-label fw-bold">
                Filter by Status
            </label>

            <select id="statusFilter" class="form-select">
                <option value="">All Statuses</option>
                <option value="Available">Available</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
            </select>
        </div>
    `);

    $("#productTable").closest(".table-responsive").before(filter);

    $("#statusFilter").on("change", function () {
        const value = $(this).val();

        table.column(9).search(
            value ? "^" + $.fn.dataTable.util.escapeRegex(value) + "$" : "",
            true,
            false
        ).draw();
    });
}

// Event listeners
function setupEvents() {

    $("#addProductBtn").on("click", openAddModal);

    $("#productForm").on("submit", function (event) {
        event.preventDefault();
        saveProduct();
    });

    $("#productImage").on("change", function () {
        previewImage(this);
    });

    $("#productTable").on("click", "[data-action]", function () {
        const action = $(this).data("action");

        if (action === "image") {
            openImage($(this).attr("src"));
            return;
        }

        const id = Number($(this).data("id"));

        const product = products.find(
            item => Number(item.id) === id
        );

        if (!product) return;

        if (action === "view") viewProduct(product);
        if (action === "edit") openEditModal(product);
        if (action === "delete") deleteProduct(id);
    });

    $("#exportBtn").on("click", exportCSV);

    $("#printBtn").on("click", function () {
        window.print();
    });

    $("#logoutBtn").on("click", logout);

    $("#darkModeBtn").on("click", function () {
        document.body.classList.toggle("bg-dark");
        document.body.classList.toggle("text-white");

        document.querySelectorAll(".card, .modal-content, .table")
            .forEach(element => {
                element.classList.toggle("bg-dark");
                element.classList.toggle("text-white");
            });
    });
}

// Open Add Product Modal
function openAddModal() {
    $("#productForm")[0].reset();

    $("#productId").val("");
    $("#modalTitle").text("Add New Product");

    $("#imagePreview")
        .attr("src", "")
        .addClass("d-none");

    $("#productImage").val("");

    selectedImageBase64 = "";
    selectedImageMime = "";

    $("#formMessage")
        .text("")
        .addClass("d-none");

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("productModal")
    ).show();
}

// Open Edit Product Modal
function openEditModal(product) {
    $("#productForm")[0].reset();

    $("#productId").val(product.id);
    $("#productName").val(product.product_name);
    $("#sku").val(product.sku);
    $("#category").val(product.category);
    $("#brand").val(product.brand);
    $("#supplier").val(product.supplier);
    $("#purchasePrice").val(product.purchase_price);
    $("#sellingPrice").val(product.selling_price);
    $("#quantity").val(product.quantity);
    $("#status").val(product.status);
    $("#description").val(product.description || "");

    $("#productImage").val("");

    selectedImageBase64 = "";
    selectedImageMime = "";

    if (isValidImage(product.image)) {
        $("#imagePreview")
            .attr("src", product.image)
            .removeClass("d-none");
    } else {
        $("#imagePreview")
            .attr("src", "")
            .addClass("d-none");
    }

    $("#modalTitle").text("Edit Product");

    $("#formMessage")
        .text("")
        .addClass("d-none");

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("productModal")
    ).show();
}

// Image upload and resize
async function previewImage(input) {
    const file = input.files[0];

    selectedImageBase64 = "";
    selectedImageMime = "";

    if (!file) return;

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        showFormMessage(
            "Only JPG, PNG and WebP images are allowed.",
            "danger"
        );

        input.value = "";
        return;
    }

    try {
        const image = await createImageBitmap(file);

        const maxDimension = 1200;

        const scale = Math.min(
            1,
            maxDimension / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext("2d");

        context.drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
        );

        let quality = 0.85;

        let dataUrl = canvas.toDataURL(
            "image/jpeg",
            quality
        );

        while (
            dataUrl.length * 0.75 > 500 * 1024 &&
            quality > 0.3
        ) {
            quality -= 0.1;

            dataUrl = canvas.toDataURL(
                "image/jpeg",
                quality
            );
        }

        const base64 = dataUrl.split(",")[1];

        if (base64.length * 0.75 > 500 * 1024) {
            throw new Error(
                "Image is too large. Please select a smaller image."
            );
        }

        selectedImageBase64 = base64;
        selectedImageMime = "image/jpeg";

        $("#imagePreview")
            .attr("src", dataUrl)
            .removeClass("d-none");

        $("#formMessage")
            .text("")
            .addClass("d-none");

        image.close();

    } catch (error) {
        showFormMessage(
            error.message || "Unable to process image.",
            "danger"
        );

        input.value = "";
    }
}

// Save Product
async function saveProduct() {
    const id = $("#productId").val();

    const productData = {
        product_name: $("#productName").val().trim(),
        sku: $("#sku").val().trim(),
        category: $("#category").val().trim(),
        brand: $("#brand").val().trim(),
        supplier: $("#supplier").val().trim(),
        purchase_price: Number($("#purchasePrice").val()),
        selling_price: Number($("#sellingPrice").val()),
        quantity: Number($("#quantity").val()),
        status: $("#status").val(),
        description: $("#description").val().trim()
    };

    if (
        !productData.product_name ||
        !productData.sku ||
        !productData.category ||
        !productData.brand ||
        !productData.supplier ||
        !productData.status
    ) {
        showFormMessage(
            "Please complete all required fields.",
            "danger"
        );
        return;
    }

    if (
        !Number.isFinite(productData.purchase_price) ||
        !Number.isFinite(productData.selling_price) ||
        !Number.isInteger(productData.quantity) ||
        productData.purchase_price < 0 ||
        productData.selling_price < 0 ||
        productData.quantity < 0
    ) {
        showFormMessage(
            "Enter valid prices and quantity.",
            "danger"
        );
        return;
    }

    if (selectedImageBase64) {
        productData.imageBase64 = selectedImageBase64;
        productData.imageMime = selectedImageMime;
    }

    const button = $("#saveProductBtn");

    button.prop("disabled", true).text("Saving...");

    try {
        const response = await fetch(
            id
                ? `/api/product?id=${encodeURIComponent(id)}`
                : "/api/product",
            {
                method: id ? "PUT" : "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(productData)
            }
        );

        const data = await response.json();

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to save product."
            );
        }

        bootstrap.Modal.getInstance(
            document.getElementById("productModal")
        ).hide();

        await checkLogin();

        showMessage(
            id
                ? "Product updated successfully!"
                : "Product added successfully!",
            "success"
        );

    } catch (error) {
        showFormMessage(error.message, "danger");

    } finally {
        button.prop("disabled", false).text("Save Product");
    }
}

// View Product Details
function viewProduct(product) {
    const container = $("#viewProductDetails");

    container.empty();

    if (isValidImage(product.image)) {
        $("<img>")
            .attr("src", product.image)
            .attr("alt", "Product image")
            .addClass("img-fluid rounded mb-3")
            .appendTo(container);
    }

    const fields = [
        ["Product Name", product.product_name],
        ["SKU", product.sku],
        ["Category", product.category],
        ["Brand", product.brand],
        ["Supplier", product.supplier],
        ["Purchase Price", Number(product.purchase_price).toFixed(2)],
        ["Selling Price", Number(product.selling_price).toFixed(2)],
        ["Quantity", product.quantity],
        ["Status", product.status],
        ["Description", product.description || "No description"]
    ];

    const list = $("<div>").addClass("list-group");

    fields.forEach(([label, value]) => {
        const row = $("<div>").addClass("list-group-item");

        $("<strong>")
            .text(label + ": ")
            .appendTo(row);

        $("<span>")
            .text(value ?? "")
            .appendTo(row);

        list.append(row);
    });

    container.append(list);

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("viewProductModal")
    ).show();
}

// Delete Product
async function deleteProduct(id) {
    if (!confirm("Are you sure you want to delete this product?")) {
        return;
    }

    try {
        const response = await fetch(
            `/api/product?id=${encodeURIComponent(id)}`,
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to delete product."
            );
        }

        await checkLogin();

        showMessage(
            "Product deleted successfully!",
            "success"
        );

    } catch (error) {
        showMessage(error.message, "danger");
    }
}

// Open Image Popup
function openImage(image) {
    if (!isValidImage(image)) return;

    $("#largeProductImage").attr("src", image);

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("imageModal")
    ).show();
}

// Update Summary Cards
function updateSummary() {
    const total = products.length;

    const stock = products.reduce((sum, product) => {
        return sum + Math.max(
            0,
            Number(product.quantity) || 0
        );
    }, 0);

    const value = products.reduce((sum, product) => {
        return sum +
            (Number(product.purchase_price) || 0) *
            (Number(product.quantity) || 0);
    }, 0);

    $("#totalProducts").text(total);
    $("#totalStock").text(stock);
    $("#inventoryValue").text(
        "Rs. " + value.toFixed(2)
    );
}

// Export CSV
function exportCSV() {
    if (products.length === 0) {
        showMessage(
            "There are no products to export.",
            "warning"
        );
        return;
    }

    const headers = [
        "Product Name",
        "SKU",
        "Category",
        "Brand",
        "Supplier",
        "Purchase Price",
        "Selling Price",
        "Quantity",
        "Status",
        "Description"
    ];

    const rows = products.map(product => [
        product.product_name,
        product.sku,
        product.category,
        product.brand,
        product.supplier,
        product.purchase_price,
        product.selling_price,
        product.quantity,
        product.status,
        product.description
    ]);

    const csv = [headers, ...rows]
        .map(row =>
            row.map(value =>
                `"${String(value ?? "").replace(/"/g, '""')}"`
            ).join(",")
        )
        .join("\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "products-inventory.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

// Logout
async function logout() {
    try {
        await fetch("/api/logout", {
            method: "POST"
        });

    } finally {
        window.location.href = "login.html";
    }
}

// Validate image data
function isValidImage(image) {
    return typeof image === "string" &&
        /^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(image);
}

// Show general messages
function showMessage(message, type) {
    const alert = $("<div>")
        .addClass(`alert alert-${type} alert-dismissible fade show`)
        .attr("role", "alert");

    alert.text(message);

    const close = $("<button>")
        .attr("type", "button")
        .addClass("btn-close")
        .attr("data-bs-dismiss", "alert")
        .attr("aria-label", "Close");

    alert.append(close);

    $("#messageArea").empty().append(alert);
}

// Show form messages
function showFormMessage(message, type) {
    $("#formMessage")
        .removeClass("d-none alert-danger alert-success alert-warning")
        .addClass("alert alert-" + type)
        .text(message);
}
