import "../../AddProduct/AddProduct.css";
import { editProduct } from "../../AdminServices/AdminServices";
import { AdminConetxt } from "../../AdminContext/AdminContext";
import { StoreContext } from "../../../Context/StoreContext";
import {
  colorsList as allColorsList,
  sizesList as allSizesList,
} from "../../../../assets/data.js";
import { useContext, useEffect, useRef, useState } from "react";
import { FiX, FiUpload, FiPlus } from "react-icons/fi";
import { toast } from "react-toastify";
import "./ProductEditModal.css";
import "../../sizeStock.css";

const MAX_IMAGES_PER_COLOR = 5;
const MAX_GALLERY_IMAGES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpg", "image/jpeg", "image/webp"];

const ProductEditModal = ({ product, onCancel, onSave }) => {
  const { fetchTagsList, tagsList } = useContext(AdminConetxt);
  const { token } = useContext(StoreContext);
  const [editedProduct, setEditedProduct] = useState({ ...product });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCustomColor, setShowCustomColor] = useState(false);
  const [customColorInput, setCustomColorInput] = useState("");

  // { [color]: [{ _id?, file?, url }] } -- seeded from what the server already
  // stores so an edit that does not touch photos sends no new files.
  const [colorImages, setColorImages] = useState(() => {
    const seeded = {};
    (product.colorImages || []).forEach((entry) => {
      seeded[entry.color] = (entry.images || []).map((img) => ({ ...img }));
    });
    return seeded;
  });

  // Per-colour per-size stock: { [color]: { [size]: number } }.
  // Seeded from product.variantStock if present; otherwise derived from
  // product.sizeStock (legacy) by putting the per-size total on every colour.
  const [variantStock, setVariantStock] = useState(() => {
    const vs = product.variantStock || [];
    if (vs.length > 0) {
      return vs.reduce((acc, row) => {
        if (!acc[row.color]) acc[row.color] = {};
        acc[row.color][row.size] = String(row.stock ?? 0);
        return acc;
      }, {});
    }
    // Legacy fallback: product.sizeStock exists but no variantStock.
    // Distribute each size's stock evenly across all colors (or put on first color).
    const fallback = {};
    const sizes = product.sizes || [];
    const colors = product.colors || [];
    const sizeStockMap = (product.sizeStock || []).reduce((acc, row) => {
      acc[row.size] = Number(row.stock ?? 0);
      return acc;
    }, {});
    colors.forEach((color) => {
      fallback[color] = {};
      sizes.forEach((size) => {
        fallback[color][size] = String(sizeStockMap[size] || 0);
      });
    });
    return fallback;
  });

const totalStock = Object.values(variantStock).reduce(
    (sum, colorMap) =>
      sum +
      Object.values(colorMap).reduce((s, v) => s + (Number(v) || 0), 0),
    0
  );

  // Object URLs are only needed while the modal is mounted; revoke them all on
  // unmount instead of leaking one per picked file for the page's lifetime.
  const previewUrlsRef = useRef([]);
  const trackPreview = (url) => {
    previewUrlsRef.current.push(url);
    return url;
  };
  useEffect(
    () => () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    []
  );

  const isValidImageFile = (file) => {
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast.error(`"${file.name}" is not a supported image format.`);
      return false;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast.error(`"${file.name}" is larger than 5MB.`);
      return false;
    }
    return true;
  };

  const handleImageUpload = (event) => {
    const files = Array.from(event.target.files);
    event.target.value = "";
    if (files.length === 0) return;

    const accepted = files.filter(isValidImageFile);
    const room = MAX_GALLERY_IMAGES - editedProduct.images.length;
    if (room <= 0) {
      toast.error(`You can upload a maximum of ${MAX_GALLERY_IMAGES} images.`);
      return;
    }
    if (accepted.length > room) {
      toast.error(`Only ${room} more image(s) allowed. Extra files were skipped.`);
    }

    const newImages = accepted.slice(0, room).map((file) => ({
      file,
      url: trackPreview(URL.createObjectURL(file)),
    }));

    setEditedProduct((prevProduct) => ({
      ...prevProduct,
      images: [...prevProduct.images, ...newImages],
    }));
  };

  const removeImage = (index) => {
    setEditedProduct((prevProduct) => {
      const removed = prevProduct.images[index];
      if (removed?.url?.startsWith("blob:")) URL.revokeObjectURL(removed.url);
      return {
        ...prevProduct,
        images: prevProduct.images.filter((_, i) => i !== index),
      };
    });
  };

  /* ------------------------- per-colour images ------------------------- */

  const handleColorImageUpload = (color, event) => {
    const files = Array.from(event.target.files);
    event.target.value = "";
    if (files.length === 0) return;

    const accepted = files.filter(isValidImageFile);
    const existing = colorImages[color] || [];
    const room = MAX_IMAGES_PER_COLOR - existing.length;
    if (room <= 0) {
      toast.error(
        `You can upload a maximum of ${MAX_IMAGES_PER_COLOR} images for ${color}.`
      );
      return;
    }
    if (accepted.length > room) {
      toast.error(
        `Only ${room} more image(s) allowed for ${color}. Extra files were skipped.`
      );
    }

    const additions = accepted.slice(0, room).map((file) => ({
      file,
      url: trackPreview(URL.createObjectURL(file)),
    }));

    setColorImages((prev) => ({ ...prev, [color]: [...(prev[color] || []), ...additions] }));
  };

  const removeColorImage = (color, index) => {
    setColorImages((prev) => {
      const target = prev[color] || [];
      const removed = target[index];
      if (removed?.url?.startsWith("blob:")) URL.revokeObjectURL(removed.url);
      const next = target.filter((_, i) => i !== index);
      const nextState = { ...prev };
      if (next.length === 0) {
        delete nextState[color];
      } else {
        nextState[color] = next;
      }
      return nextState;
    });
  };

  const [tagIsOpen, setTagIsOpen] = useState(false);
  const handleTagChange = (tag) => {
    setEditedProduct((prevProduct) => ({
      ...prevProduct,
      tags: prevProduct.tags.includes(tag)
        ? prevProduct.tags.filter((t) => t !== tag)
        : [...prevProduct.tags, tag],
    }));
  };

  const [colorIsOpen, setColorIsOpen] = useState(false);
  const colorsList = allColorsList;
const handleColorChange = (color) => {
    const isSelected = editedProduct.colors.includes(color);

    // Dropping a colour must also drop its photos and variant stock,
    // otherwise the next submit would send data for a colour that is no longer offered.
    if (isSelected) {
      const orphan = colorImages[color];
      orphan?.forEach((img) => {
        if (img?.url?.startsWith("blob:")) URL.revokeObjectURL(img.url);
      });
      if (orphan) {
        const nextColorImages = { ...colorImages };
        delete nextColorImages[color];
        setColorImages(nextColorImages);
      }
      // Also remove variant stock for this colour
      if (variantStock[color]) {
        const nextVariantStock = { ...variantStock };
        delete nextVariantStock[color];
        setVariantStock(nextVariantStock);
      }
    } else {
      // Initialize empty stock for each selected size when adding a new colour
      const nextVariantStock = { ...variantStock };
      nextVariantStock[color] = {};
      editedProduct.sizes.forEach((size) => {
        nextVariantStock[color][size] = 0;
      });
      setVariantStock(nextVariantStock);
    }

    setEditedProduct((prevProduct) => ({
      ...prevProduct,
      colors: isSelected
        ? prevProduct.colors.filter((c) => c !== color)
        : [...prevProduct.colors, color],
    }));
  };

  // Same overlay problem as AddProduct: an open panel covers the fields below
  // it and can only be dismissed with its own trigger.
  const colorDropdownRef = useRef(null);
  const sizeDropdownRef = useRef(null);
  const tagDropdownRef = useRef(null);

  useEffect(() => {
    const closeDropdowns = (event) => {
      if (!tagDropdownRef.current?.contains(event.target)) setTagIsOpen(false);
      if (!colorDropdownRef.current?.contains(event.target))
        setColorIsOpen(false);
      if (!sizeDropdownRef.current?.contains(event.target)) setSizeIsOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      setTagIsOpen(false);
      setColorIsOpen(false);
      setSizeIsOpen(false);
    };

    document.addEventListener("mousedown", closeDropdowns);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeDropdowns);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const toggleTagDropdown = () => {
    setTagIsOpen((prev) => !prev);
    setColorIsOpen(false);
    setSizeIsOpen(false);
  };

  const toggleColorDropdown = () => {
    setColorIsOpen((prev) => !prev);
    setTagIsOpen(false);
    setSizeIsOpen(false);
  };

  const toggleSizeDropdown = () => {
    setSizeIsOpen((prev) => !prev);
    setTagIsOpen(false);
    setColorIsOpen(false);
  };

  const [sizeIsOpen, setSizeIsOpen] = useState(false);
  const sizesList = allSizesList;
const handleSizeChange = (size) => {
    const isRemoving = editedProduct.sizes.includes(size);

    if (isRemoving) {
      // Remove this size from all colours' variant stock
      const nextVariantStock = { ...variantStock };
      Object.keys(nextVariantStock).forEach((color) => {
        delete nextVariantStock[color][size];
      });
      setVariantStock(nextVariantStock);
    } else {
      // Initialize stock=0 for this size across all selected colours
      const nextVariantStock = { ...variantStock };
      editedProduct.colors.forEach((color) => {
        if (!nextVariantStock[color]) nextVariantStock[color] = {};
        nextVariantStock[color][size] = 0;
      });
      setVariantStock(nextVariantStock);
    }

    setEditedProduct((prevProduct) => ({
      ...prevProduct,
      sizes: prevProduct.sizes.includes(size)
        ? prevProduct.sizes.filter((s) => s !== size)
        : [...prevProduct.sizes, size],
    }));
  };

const handleVariantStockChange = (color, size, value) => {
    const digits = value.replace(/\D/g, "");
    setVariantStock((prev) => {
      const next = { ...prev };
      if (!next[color]) next[color] = {};
      next[color][size] = digits;
      return next;
    });
  };

  const [featureInput, setFeatureInput] = useState("");
  const handleAddFeature = () => {
    if (editedProduct.features.length < 10 && featureInput.trim() !== "") {
      setEditedProduct({
        ...editedProduct,
        features: [...editedProduct.features, featureInput.trim()],
      });
      setFeatureInput("");
    }
  };
  const handleRemoveFeature = (index) => {
    setEditedProduct({
      ...editedProduct,
      features: editedProduct.features.filter((_, i) => i !== index),
    });
  };

  const handleCustomColor = () => {
    const color = customColorInput.trim();
    if (!color) return;
    if (!editedProduct.colors.includes(color)) {
      setEditedProduct((prev) => ({
        ...prev,
        colors: [...prev.colors, color],
      }));
      const nextVariantStock = { ...variantStock };
      nextVariantStock[color] = {};
      editedProduct.sizes.forEach((size) => {
        nextVariantStock[color][size] = 0;
      });
      setVariantStock(nextVariantStock);
    }
    setCustomColorInput("");
    setShowCustomColor(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setEditedProduct({
      ...editedProduct,
      [name]:
        name === "price" || name === "stock" ? Number.parseFloat(value) : value,
    });
  };

  const validateForm = () => {
    const newErrors = {};

    if (editedProduct.colors.length === 0) {
      newErrors.colors = "At least one color must be selected";
    } else if (editedProduct.colors.length > 5) {
      newErrors.colors = "Max 5 colors can be selected.";
    }

    if (editedProduct.colors.length > 0) {
      const missing = editedProduct.colors.filter(
        (color) => (colorImages[color] || []).length === 0
      );
      if (missing.length > 0) {
        newErrors.colorImages = `Upload at least one image for: ${missing.join(
          ", "
        )}.`;
      }
    }

    if (editedProduct.images.length === 0) {
      newErrors.images = "At least one image is required.";
    } else if (editedProduct.images.length > MAX_GALLERY_IMAGES) {
      newErrors.images = `You can only upload max ${MAX_GALLERY_IMAGES} images.`;
    }

if (editedProduct.sizes.length === 0) {
      newErrors.sizes = "At least one size must be selected";
    } else {
      // Every offered colour+size combination needs a stock number.
      const blank = [];
      editedProduct.colors.forEach((color) => {
        editedProduct.sizes.forEach((size) => {
          const val = variantStock[color]?.[size];
          if (val === undefined || val === "") {
            blank.push(`${color} / ${size}`);
          }
        });
      });
      if (blank.length > 0) {
        newErrors.sizeStock = `Enter stock for: ${blank.join(", ")}.`;
      } else if (totalStock === 0) {
        newErrors.sizeStock = "Total stock cannot be zero.";
      }
    }

    if (editedProduct.features.length === 0) {
      newErrors.features = "At least one feature is required";
    } else if (editedProduct.features.length > 10) {
      newErrors.features = "Features should not exceed 10";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    const form = e.target;

    form.classList.add("was-validated");
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    if (!validateForm()) {
      const target = errors.colorImages
        ? document.querySelector(".color-images-section")
        : document.querySelector(".edit-form");
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const formData = new FormData();

    // Append text fields
    formData.append("id", editedProduct._id);
    formData.append("name", editedProduct.name);
    formData.append("description", editedProduct.description);
    formData.append("price", editedProduct.price);
    formData.append("category", editedProduct.category);
    formData.append("discount", editedProduct.discount);
    formData.append("margin", editedProduct.margin);
    formData.append("sale", editedProduct.sale);
    formData.append("profit", editedProduct.profit);

// Convert arrays to JSON strings and append
    formData.append("tags", JSON.stringify(editedProduct.tags));
    formData.append("colors", JSON.stringify(editedProduct.colors));
    formData.append("sizes", JSON.stringify(editedProduct.sizes));
    formData.append("features", JSON.stringify(editedProduct.features));
    // Per-colour per-size units; the backend derives sizeStock and total.
    const variantStockPayload = [];
    editedProduct.colors.forEach((color) => {
      editedProduct.sizes.forEach((size) => {
        const stock = Number(variantStock[color]?.[size]) || 0;
        if (stock > 0 || stock === 0) {
          variantStockPayload.push({ color, size, stock });
        }
      });
    });
    formData.append("variantStock", JSON.stringify(variantStockPayload));

    // Send only the existing images' _id to backend
    const existingImages = editedProduct.images.filter(
      (currImage) => currImage._id
    ); // Images already stored in DB
    const newImages = editedProduct.images.filter(
      (currImage) => currImage.file
    ); // Newly uploaded images

    // Append existing images as JSON
    formData.append("existingImages", JSON.stringify(existingImages));

    // Append only new images as files
    newImages.forEach((image) => {
      formData.append("newImages", image.file);
    });

    // Colour photos: tell the backend which stored images survive (by _id)
    // and in what order the new files belong to which colour.
    formData.append(
      "colorImagesMeta",
      JSON.stringify(editedProduct.colors.map((color) => ({ color })))
    );
    formData.append(
      "keptColorImages",
      JSON.stringify(
        editedProduct.colors.reduce((acc, color) => {
          acc[color] = (colorImages[color] || [])
            .filter((img) => img._id)
            .map((img) => img._id);
          return acc;
        }, {})
      )
    );
    editedProduct.colors.forEach((color, index) => {
      (colorImages[color] || [])
        .filter((img) => img.file)
        .forEach((img) => {
          formData.append(`colorImages__${index}`, img.file);
        });
    });

    setIsSubmitting(true);

    toast.promise(
      editProduct(token, formData).then(async (res) => {
        if (res.data.success) {
          onSave(res.data.product);
          return res.data;
        }
        return Promise.reject(
          new Error(res.data.message || "Product not edited.")
        );
      }),
      {
        pending: "Editing product...",
        success: "Product edited successfully.",
        error: (err) => err?.message || "Error while editing product.",
      }
    ).finally(() => setIsSubmitting(false));
  };

  useEffect(() => {
    fetchTagsList().catch(() => toast.error("Could not load campaign tags."));
  }, [fetchTagsList]);

  return (
<div
      className="adm-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Edit product"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="adm-modal">
        <div className="adm-modal-header">
          <h3 className="adm-modal-title">
            Edit Product
            {editedProduct.name ? ` — ${editedProduct.name}` : ""}
          </h3>
          <button
            type="button"
            className="adm-modal-close"
            onClick={onCancel}
            aria-label="Close edit product dialog"
          >
            <FiX />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="adm-modal-body needs-validation"
        >
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name" className="form-label">
                Product Name :
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={editedProduct.name}
                className="form-control"
                onChange={handleChange}
                placeholder="Enter product name"
                minLength={5}
                maxLength={50}
                required
              />
              <div className="invalid-feedback">
                Please enter a valid product name.
              </div>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description" className="form-label">
              Description :
            </label>
            <textarea
              id="description"
              name="description"
              value={editedProduct.description}
              onChange={handleChange}
              className="form-control"
              rows="2"
              placeholder="Enter product description"
              minLength={5}
              maxLength={200}
              required
            ></textarea>
            <div className="invalid-feedback">
              Please enter a valid product description.
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="price" className="form-label">
                Price :
              </label>
              <input
                type="number"
                id="price"
                name="price"
                value={editedProduct.price}
                onChange={handleChange}
                className="form-control"
                min={0}
                max={1000000}
                placeholder="Enter product price"
                required
              />
              <div className="invalid-feedback">
                Please enter a valid product price.
              </div>
            </div>

            {/* <div className="form-row"> */}
            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={editedProduct.category}
                onChange={handleChange}
                className={errors.category ? "error" : ""}
              >
                <option value="Jackets" defaultValue>
                  Jackets
                </option>
                <option value="T-Shirts">T-Shirts</option>
                <option value="Shirts">Shirts</option>
                <option value="Pants">Pants</option>
                <option value="Shoes">Shoes</option>
                <option value="Bags">Bags</option>
                <option value="Watches">Watches</option>
                <option value="Caps">Caps</option>
              </select>
              {errors.category && (
                <div className="error-message">{errors.category}</div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="discount" className="form-label">
                Discount :
              </label>
              <input
                type="number"
                id="discount"
                name="discount"
                value={editedProduct.discount}
                onChange={handleChange}
                className="form-control"
                min={0}
                max={100}
                placeholder="Enter discount without '%'"
              />
              <div className="invalid-feedback">
                Discount must be between 0 to 100.
              </div>
            </div>

<div className="form-group size-stock-group">
              <div className="size-stock-head">
                <span className="form-label">Stock per colour & size</span>
                <span className="size-stock-total">
                  Total <strong>{totalStock}</strong>{" "}
                  {totalStock === 1 ? "unit" : "units"}
                </span>
              </div>

              {editedProduct.colors.length === 0 ? (
                <p className="size-stock-empty">
                  Select at least one color above to set stock per size.
                </p>
              ) : editedProduct.sizes.length === 0 ? (
                <p className="size-stock-empty">
                  Select at least one size above to set stock per color.
                </p>
              ) : (
                <div
                  className="variant-stock-matrix"
                  style={{ "--size-count": editedProduct.sizes.length }}
                >
                  <div className="variant-stock-header">
                    <span className="variant-stock-color-label">Color</span>
                    {editedProduct.sizes.map((size) => (
                      <span key={size} className="variant-stock-size-label">
                        {size}
                      </span>
                    ))}
                  </div>
                  {editedProduct.colors.map((color) => (
                    <div key={color} className="variant-stock-row">
                      <span className="variant-stock-color-cell">
                        <span
                          className="addproduct-color-sample"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        {color}
                      </span>
                      {editedProduct.sizes.map((size) => {
                        const value = variantStock[color]?.[size];
                        const isBlank = value === undefined || value === "";
                        return (
                          <input
                            key={size}
                            type="number"
                            className={`variant-stock-input ${
                              errors.sizeStock && isBlank ? "has-error" : ""
                            }`}
                            value={isBlank ? "" : value}
                            min={0}
                            step={1}
                            inputMode="numeric"
                            placeholder="0"
                            aria-label={`Units in stock for ${color} / ${size}`}
                            aria-invalid={errors.sizeStock && isBlank}
                            onChange={(e) =>
                              handleVariantStockChange(color, size, e.target.value)
                            }
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}

              {errors.sizeStock && (
                <div className="error-message">{errors.sizeStock}</div>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="margin">Margin : </label>
              <input
                type="number"
                id="margin"
                name="margin"
                value={editedProduct.margin}
                onChange={handleChange}
                step="0.01"
                min="0"
                max="100"
              />
            </div>
            <div className="form-group">
              <label htmlFor="margin">Sales : </label>
              <input
                type="number"
                id="sales"
                name="sale"
                value={editedProduct.sale}
                onChange={handleChange}
                min="0"
              />
            </div>
            <div className="form-group">
              <label htmlFor="margin">Profit : </label>
              <input
                type="number"
                id="profit"
                name="profit"
                value={editedProduct.profit}
                onChange={handleChange}
                step="0.01"
                min="0"
              />
            </div>
          </div>

          <div className="d-flex flex-column">
            <div className="multiselect-dropdown" ref={tagDropdownRef}>
              <label className="multiselect-label">Select Tags :</label>
              <div>
                <button
                  type="button"
                  className="dropdown-btn"
                  onClick={toggleTagDropdown}
                >
                  {editedProduct?.tags?.length > 0
                    ? editedProduct?.tags?.join(", ")
                    : "Select Tags"}
                  <span className="arrow">{tagIsOpen ? "▲" : "▼"}</span>
                </button>
                {tagIsOpen && (
                  <div className="dropdown-content">
                    {tagsList.map((tag) => (
                      <label key={tag} className="dropdown-item">
                        <input
                          type="checkbox"
                          checked={editedProduct?.tags?.includes(tag)}
                          onChange={() => handleTagChange(tag)}
                        />
                        {tag}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

<div className="multiselect-dropdown" ref={colorDropdownRef}>
              <label className="multiselect-label">Select Colors :</label>
              <div>
                <button
                  type="button"
                  className={`dropdown-btn ${errors.colors ? "required" : ""}`}
                  onClick={toggleColorDropdown}
                >
                  {editedProduct?.colors?.length > 0
                    ? editedProduct?.colors?.join(", ")
                    : "Select at least one color"}
                  <span className="arrow">{colorIsOpen ? "▲" : "▼"}</span>
                </button>
                {errors.colors && (
                  <p className="error-message">{errors.colors}</p>
                )}
                {colorIsOpen && (
                  <div className="dropdown-content">
                    {colorsList.map((color) => (
                      <label key={color} className="dropdown-item form-label">
                        <input
                          type="checkbox"
                          checked={editedProduct?.colors?.includes(color)}
                          onChange={() => handleColorChange(color)}
                        />
                        {color}
                        <div
                          className="addproduct-color-sample"
                          style={{ backgroundColor: color }}
                        ></div>
                      </label>
                    ))}
                    <hr className="dropdown-divider" />
                    {showCustomColor ? (
                      <div className="custom-color-input">
                        <input
                          type="text"
                          value={customColorInput}
                          onChange={(e) => setCustomColorInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleCustomColor()}
                          placeholder="Enter custom color name"
                          autoFocus
                        />
                        <button
                          type="button"
                          className="adm-btn adm-btn--sm adm-btn--primary"
                          onClick={handleCustomColor}
                        >
                          Add
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="custom-color-trigger"
                        onClick={() => setShowCustomColor(true)}
                      >
                        <FiPlus size={14} /> Add custom color
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="multiselect-dropdown" ref={sizeDropdownRef}>
              <label className="multiselect-label form-label">
                Select Sizes :
              </label>
              <div>
                <button
                  type="button"
                  className={`dropdown-btn ${errors.sizes ? "required" : ""}`}
                  onClick={toggleSizeDropdown}
                >
                  {editedProduct?.sizes?.length > 0
                    ? editedProduct?.sizes?.join(", ")
                    : "Select at least one size"}
                  <span className="arrow">{sizeIsOpen ? "▲" : "▼"}</span>
                </button>
                {errors.sizes && (
                  <p className="error-message">{errors.sizes}</p>
                )}
                {sizeIsOpen && (
                  <div className="dropdown-content">
                    {sizesList.map((size) => (
                      <label key={size} className="dropdown-item">
                        <input
                          type="checkbox"
                          checked={editedProduct?.sizes?.includes(size)}
                          onChange={() => handleSizeChange(size)}
                        />
                        {size}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Product Features:</label>
            <div className="feature-input">
              <input
                type="text"
                className={`${errors.features ? "required" : ""}`}
                value={featureInput}
                onChange={(e) => setFeatureInput(e.target.value)}
                placeholder="Enter a feature"
              />
              <button
                type="button"
                className="luxury-btn"
                onClick={handleAddFeature}
              >
                Add
              </button>
            </div>
            {errors.features && (
              <div className="text-danger">{errors.features}</div>
            )}

            <ul className="feature-list">
              {editedProduct?.features?.map((feature, index) => (
                <li key={index} className="feature-item">
                  {feature}
                  <button
                    type="button"
                    className="feature-item-remove"
                    onClick={() => handleRemoveFeature(index)}
                  >
                    <FiX />
                  </button>
                </li>
              ))}
            </ul>
          </div>

<div className="form-row">
              <div className="form-group">
                <span className="form-label">Gallery Images</span>
                <div className="image-preview-container">
                {editedProduct.images.map((currImage, index) => (
                  <div className="image-preview" key={index}>
                    <img
                      src={currImage.url || "/images/Lazy-Image.png"}
                      alt={currImage.filename || `Gallery image ${index + 1}`}
                    />
                    {index === 0 && (
                      <span className="image-preview-badge">Main</span>
                    )}
                    <button
                      type="button"
                      className="admin-product-image-remove-btn"
                      onClick={() => removeImage(index)}
                      aria-label={`Remove gallery image ${index + 1}`}
                    >
                      <FiX />
                    </button>
                  </div>
                ))}
                {editedProduct.images.length < MAX_GALLERY_IMAGES ? (
                  <label
                    htmlFor="image-upload"
                    className="image-upload-placeholder form-label"
                  >
                    <div className="upload-button">
                      <input
                        type="file"
                        id="image-upload"
                        multiple
                        hidden
                        accept="image/png, image/jpg, image/jpeg, image/webp"
                        onChange={handleImageUpload}
                      />
                      <FiUpload aria-hidden="true" />
                      <span>Upload Image</span>
                    </div>
                  </label>
                ) : null}
              </div>
              {errors.images && (
                <div className="text-danger">{errors.images}</div>
              )}
            </div>
          </div>

          <div className="color-images-section">
            <h4 className="color-images-heading">Color Images</h4>
            <p className="form-section-hint">
              Each color needs at least one photo. Customers only see the
              photos belonging to the color they select.
            </p>

            {editedProduct.colors.length === 0 ? (
              <p className="color-images-empty">
                Select at least one color first, then add its images here.
              </p>
            ) : (
              editedProduct.colors.map((color, colorIndex) => {
                const colorList = colorImages[color] || [];
                const isMissing = colorList.length === 0;
                return (
                  <fieldset
                    key={color}
                    className={`color-image-block ${isMissing ? "is-missing" : ""}`}
                  >
                    <legend className="color-image-legend">
                      <span
                        className="addproduct-color-sample"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      {color}
                      {isMissing ? (
                        <span className="color-image-required">
                          Required &mdash; add at least one image
                        </span>
                      ) : (
                        <span className="color-image-count">
                          {colorList.length}/{MAX_IMAGES_PER_COLOR}
                        </span>
                      )}
                    </legend>

                    {colorList.length < MAX_IMAGES_PER_COLOR && (
                      <label
                        htmlFor={`edit-color-upload-${colorIndex}`}
                        className="color-image-upload"
                      >
                        <FiUpload aria-hidden="true" />
                        <span>Add images for {color}</span>
                        <input
                          type="file"
                          id={`edit-color-upload-${colorIndex}`}
                          multiple
                          hidden
                          accept="image/png, image/jpg, image/jpeg, image/webp"
                          onChange={(event) =>
                            handleColorImageUpload(color, event)
                          }
                        />
                      </label>
                    )}

                    {colorList.length > 0 && (
                      <div className="color-image-preview-container">
                        {colorList.map((img, imgIndex) => (
                          <div
                            key={img._id || imgIndex}
                            className="color-image-preview"
                          >
                            <img
                              src={img.url}
                              alt={`${color} ${imgIndex + 1}`}
                            />
                            <button
                              type="button"
                              className="admin-product-image-remove-btn"
                              onClick={() => removeColorImage(color, imgIndex)}
                              aria-label={`Remove ${color} image ${imgIndex + 1}`}
                            >
                              <FiX />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </fieldset>
                );
              })
            )}

            {errors.colorImages && (
              <div className="text-danger" role="alert">
                {errors.colorImages}
              </div>
            )}
          </div>

<div className="edit-modal-actions">
            <button
              type="button"
              className="adm-btn adm-btn--ghost"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="adm-btn adm-btn--primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductEditModal;
