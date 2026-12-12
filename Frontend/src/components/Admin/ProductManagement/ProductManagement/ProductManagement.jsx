import { toast } from "react-toastify";
import DeleteProductConfirmation from "../DeleteProductConfirmation/DeleteProductConfirmation";
import ProductEditModal from "../ProductEditModal/ProductEditModal";
import { AdminConetxt } from "../../AdminContext/AdminContext";
import { FiEdit2, FiTrash2, FiSearch, FiPlus, FiEye } from "react-icons/fi";
import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ProductManagement.css";

// Product.status is derived from stock on the server; map it onto the shared
// badge palette so products, orders and coupons all read the same way.
const STATUS_TONE = {
  Active: "success",
  "Low Stock": "warning",
  "Out of Stock": "danger",
};

const toneForStatus = (status) => STATUS_TONE[status] ?? "";

const ProductManagement = () => {
  const { setProducts, allProducts, fetchProductsCount } = useContext(AdminConetxt);
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const navigate = useNavigate();

  // Derive the visible rows instead of overwriting the shared `products`
  // state -- the old version permanently narrowed the table, so clearing the
  // search box left it filtered until the component remounted.
  const visibleProducts = (allProducts || []).filter((currProduct) =>
    (currProduct.name || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSearch = (e) => setSearchTerm(e.target.value);

  const handleEdit = (product) => {
    setSelectedProduct(product);
    setEditModalOpen(true);
  };

  const handleDelete = (product) => {
    setSelectedProduct(product);
    setDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    setProducts((prevProducts) =>
      prevProducts.filter((p) => p._id !== selectedProduct._id)
    );
    setDeleteModalOpen(false);
    fetchProductsCount().catch(() => toast.error("Refresh the dashboard to update its count."));
  };

  const handleSaveEdit = (editedProduct) => {
    // Update both the table's source and the shared list so the change
    // survives navigating away and back.
    setProducts((prevProducts) =>
      prevProducts.map((p) => (p._id === editedProduct._id ? editedProduct : p))
    );
    setSelectedProduct(editedProduct);
    setEditModalOpen(false);
  };

  return (
    <div className="product-management adm-page">
      <header className="product-management-header adm-page-header">
        <div>
          <h2 className="adm-page-title">Product Management</h2>
          <p className="product-count">
            Showing <strong>{visibleProducts.length}</strong> of{" "}
            <strong>{allProducts?.length || 0}</strong> products
          </p>
        </div>
        <Link to="/admin/add-product" className="adm-btn adm-btn--primary">
          <FiPlus />
          Add Product
        </Link>
      </header>

      <div className="adm-toolbar">
        <div className="adm-search">
          <FiSearch className="adm-search-icon" aria-hidden="true" />
          <input
            type="text"
            placeholder="Search products by name..."
            value={searchTerm}
            onChange={handleSearch}
            className="adm-search-input"
            aria-label="Search products by name"
          />
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-table-wrap">
          <table className="adm-table product-table">
            <thead>
            <tr>
              <th>Image</th>
              <th>Product</th>
              <th className="num">Price</th>
              <th className="num">Discount</th>
              <th className="num">Margin</th>
              <th>Colors</th>
              <th className="num">Sales</th>
              <th className="num">Profit</th>
              <th className="num">Stock</th>
              <th>Status</th>
              <th className="center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleProducts.length > 0 ? (
              visibleProducts.map((product) => {
                const mainImageUrl =
                  product.colorImages?.[0]?.images?.[0]?.url ||
                  product.images?.[0]?.url ||
                  "/images/Lazy-Image.png";
                const colorCount = product.colors?.length || 0;
                // Colours with no photos would render as a dead swatch on the
                // product page, so surface the gap here instead.
                const missingPhotoColors = (product.colors || []).filter(
                  (color) =>
                    !product.colorImages?.some(
                      (entry) =>
                        entry.color === color && entry.images?.length > 0
                    )
                );

                return (
                  <tr key={product._id}>
                    <td>
                      <div className="admin-product-image">
                        <img src={mainImageUrl} alt={product.name} />
                      </div>
                    </td>
                    <td>
                      <div className="product-name-cell">
                        <span className="name">{product.name}</span>
                        <span className="category">{product.category}</span>
                      </div>
                    </td>
                    <td className="num">
                      ₹
                      {Math.floor(
                        product.price - (product.price * product.discount) / 100
                      ).toLocaleString("en-IN")}
                    </td>
                    <td className="num">{product.discount}%</td>
                    <td className="num">{product.margin}%</td>
                    <td>
                      <div className="color-chip-list">
                        {(product.colors || []).length === 0 ? (
                          <span className="product-name-cell category">None</span>
                        ) : (
                          <>
                            {(product.colors || [])
                              .slice(0, 5)
                              .map((color) => (
                                <span
                                  key={color}
                                  className="color-chip"
                                  style={{ backgroundColor: color }}
                                  title={color}
                                />
                              ))}
                            {colorCount > 5 && (
                              <span className="color-chip-more">
                                +{colorCount - 5}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                    <td className="num">{product.sale ?? 0}</td>
                    <td className="num">
                      ₹{Number(product.profit || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="num">
                      <span className="stock-total">{product.stock ?? 0}</span>
                      {(product.sizeStock || []).length > 0 && (
                        <span
                          className="stock-by-size"
                          title={product.sizeStock
                            .map((row) => `${row.size}: ${row.stock}`)
                            .join("   ")}
                        >
                          {product.sizeStock
                            .map((row) => `${row.size} ${row.stock}`)
                            .join(" · ")}
                        </span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`adm-badge adm-badge--${
                          toneForStatus(product.status) || "muted"
                        }`}
                      >
                        {product.status}
                      </span>
                      {missingPhotoColors.length > 0 && (
                        <span
                          className="color-photo-warning"
                          title={`No photos uploaded for: ${missingPhotoColors.join(", ")}`}
                        >
                          {missingPhotoColors.length} color
                          {missingPhotoColors.length === 1 ? "" : "s"} missing
                          photos
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="adm-icon-btn adm-icon-btn--info"
                          title="View Product"
                          aria-label={`View ${product.name}`}
                          onClick={() => navigate(`/product/${product._id}`)}
                        >
                          <FiEye />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn adm-icon-btn--primary"
                          title="Edit Product"
                          aria-label={`Edit ${product.name}`}
                          onClick={() => handleEdit(product)}
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn adm-icon-btn--danger"
                          title="Delete Product"
                          aria-label={`Delete ${product.name}`}
                          onClick={() => handleDelete(product)}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="11" className="adm-empty">
                    <p className="adm-empty-title">
                      {allProducts?.length > 0
                        ? "No matching products"
                        : "No products yet"}
                    </p>
                    <p className="adm-empty-body">
                      {allProducts?.length > 0
                        ? "Try a different search term."
                        : "Add your first product to start selling."}
                    </p>
                    {allProducts?.length === 0 && (
                      <Link
                        to="/admin/add-product"
                        className="adm-btn adm-btn--primary adm-btn--sm"
                      >
                        <FiPlus />
                        Add Product
                      </Link>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <DeleteProductConfirmation
          product={selectedProduct}
          onCancel={() => setDeleteModalOpen(false)}
          onConfirm={confirmDelete}
        />
      )}

      {/* Edit Product Modal */}
      {editModalOpen && (
        <ProductEditModal
          product={selectedProduct}
          onCancel={() => setEditModalOpen(false)}
          onSave={handleSaveEdit}
        />
      )}
    </div>
  );
};

export default ProductManagement;
