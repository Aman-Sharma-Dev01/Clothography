import { colorsList, sizesList } from "../../../assets/data.js";
import { addProduct } from "../AdminServices/AdminServices";
import { AdminConetxt } from "../AdminContext/AdminContext";
import { StoreContext } from "../../Context/StoreContext";
import { useContext, useEffect, useRef, useState } from "react";
import { FiUpload, FiX, FiPlus } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "../sizeStock.css";
import "./AddProduct.css";

const MAX_IMAGES_PER_COLOR = 5;
const MAX_GALLERY_IMAGES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = [
  "image/png",
  "image/jpg",
  "image/jpeg",
  "image/webp",
];

const AddProduct = () => {
  const { fetchTagsList, tagsList, setProducts, fetchProductsCount } = useContext(AdminConetxt);
  const { token } = useContext(StoreContext);
  const [tagIsOpen, setTagIsOpen] = useState(false);
  const [product, setProduct] = useState({
    name: "",
    description: "",
    price: "",
    category: "Jackets",
    discount: 0,
    tags: ["Todays For You"],
    colors: [],
    sizes: [],
    features: [],
    images: [],
    margin: "0",
  });
  // Per-colour per-size stock: { [color]: { [size]: number } }.
  // The total and size-level aggregates are derived for the API.
  const [variantStock, setVariantStock] = useState({});
  const totalStock = Object.values(variantStock).reduce(
    (sum, colorMap) =>
      sum +
      Object.values(colorMap).reduce((s, v) => s + (Number(v) || 0), 0),
    0
  );
  // { [colorName]: [{ file, url }] } -- photos the customer sees when they
  // pick that swatch on the product page.
  const [colorImages, setColorImages] = useState({});
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCustomColor, setShowCustomColor] = useState(false);
  const [customColorInput, setCustomColorInput] = useState("");
  const navigate = useNavigate();

  // Object URLs are only needed while the form is mounted; revoke them all on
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
    event.target.value = ""; // allow re-picking the same file
    if (files.length === 0) return;

    const accepted = files.filter(isValidImageFile);
    const room = MAX_GALLERY_IMAGES - product.images.length;
    if (room <= 0) {
      toast.error(`You can upload a maximum of ${MAX_GALLERY_IMAGES} images.`);
      return;
    }
    if (accepted.length > room) {
      toast.error(`You can upload a maximum of ${MAX_GALLERY_IMAGES} images.`);
    }

    const newImages = accepted.slice(0, room).map((file) => ({
      file,
      url: trackPreview(URL.createObjectURL(file)),
    }));

    setProduct((prevProduct) => ({
      ...prevProduct,
      images: [...prevProduct.images, ...newImages],
    }));
  };

  const removeImage = (index) => {
    setProduct((prevProduct) => {
      const removed = prevProduct.images[index];
      if (removed?.url?.startsWith("blob:")) {
        URL.revokeObjectURL(removed.url);
      }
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

    setColorImages((prev) => ({
      ...prev,
      [color]: [...(prev[color] || []), ...additions],
    }));
  };

  const removeColorImage = (color, index) => {
    setColorImages((prev) => {
      const target = prev[color] || [];
      const removed = target[index];
      if (removed?.url?.startsWith("blob:")) {
        URL.revokeObjectURL(removed.url);
      }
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

  useEffect(() => {
    fetchTagsList().catch(() => toast.error("Could not load campaign tags."));
  }, [fetchTagsList]);

  // The dropdown panels are absolutely positioned with a high z-index, so an
  // open one covers the fields below it. Without this they could only be
  // closed by clicking their own trigger again.
  const tagDropdownRef = useRef(null);
  const colorDropdownRef = useRef(null);
  const sizeDropdownRef = useRef(null);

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

  const handleTagChange = (tag) => {
    setProduct((prevProduct) => ({
      ...prevProduct,
      tags: prevProduct.tags.includes(tag)
        ? prevProduct.tags.filter((t) => t !== tag)
        : [...prevProduct.tags, tag],
    }));
  };

  const [colorIsOpen, setColorIsOpen] = useState(false);
  const colorsListData = colorsList;

const handleColorChange = (color) => {
    const isSelected = product.colors.includes(color);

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
      product.sizes.forEach((size) => {
        nextVariantStock[color][size] = 0;
      });
      setVariantStock(nextVariantStock);
    }

    setProduct((prevProduct) => ({
      ...prevProduct,
      colors: isSelected
        ? prevProduct.colors.filter((c) => c !== color)
        : [...prevProduct.colors, color],
    }));
  };

  const [sizeIsOpen, setSizeIsOpen] = useState(false);
  const sizesListData = sizesList;
  // const sizesList = [
  //   "XS",
  //   "S",
  //   "M",
  //   "L",
  //   "XL",
  //   "XXL",
  //   "6",
  //   "7",
  //   "8",
  //   "9",
  //   "10",
  // ];
const handleSizeChange = (size) => {
    const isRemoving = product.sizes.includes(size);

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
      product.colors.forEach((color) => {
        if (!nextVariantStock[color]) nextVariantStock[color] = {};
        nextVariantStock[color][size] = 0;
      });
      setVariantStock(nextVariantStock);
    }

    setProduct((prevProduct) => ({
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
    if (product.features.length < 10 && featureInput.trim() !== "") {
      setProduct({
        ...product,
        features: [...product.features, featureInput.trim()],
      });
      setFeatureInput("");
    }
  };
  const handleRemoveFeature = (index) => {
    setProduct({
      ...product,
      features: product.features.filter((_, i) => i !== index),
    });
  };

  const handleCustomColor = () => {
    const color = customColorInput.trim();
    if (!color) return;
    if (!product.colors.includes(color)) {
      setProduct((prev) => ({
        ...prev,
        colors: [...prev.colors, color],
      }));
      const nextVariantStock = { ...variantStock };
      nextVariantStock[color] = {};
      product.sizes.forEach((size) => {
        nextVariantStock[color][size] = 0;
      });
      setVariantStock(nextVariantStock);
    }
    setCustomColorInput("");
    setShowCustomColor(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProduct({
      ...product,
      [name]: value,
    });
  };

  const validateForm = () => {
    const newErrors = {};

    // if (!product.name.trim()) newErrors.name = "Product name is required";

    // if (
    //   !product.price ||
    //   isNaN(product.price) ||
    //   Number.parseFloat(product.price) <= 0
    // ) {
    //   newErrors.price = "Price must be a positive number";
    // }

    // if (!product.description.trim())
    //   newErrors.description = "Description is required";

    if (product.colors.length === 0) {
      newErrors.colors = "At least one color must be selected";
    } else if (product.colors.length > 5) {
      newErrors.colors = "Max 5 colors can be selected.";
    }

    // Every selected colour needs its own photos -- otherwise the product page
    // has nothing to display when a customer picks that swatch.
    if (product.colors.length > 0) {
      const missing = product.colors.filter(
        (color) => (colorImages[color] || []).length === 0
      );
      if (missing.length > 0) {
        newErrors.colorImages = `Upload at least one image for: ${missing.join(", ")}.`;
      }
    }

if (product.sizes.length === 0) {
      newErrors.sizes = "At least one size must be selected";
    } else if (product.sizes.length > 5) {
      newErrors.sizes = "Max 5 sizes can be selected.";
    } else {
      // Every offered colour+size combination needs a stock number.
      const blank = [];
      product.colors.forEach((color) => {
        product.sizes.forEach((size) => {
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

    if (product.images.length === 0) {
      newErrors.images = "At least one image is required.";
    } else if (product.images.length > MAX_GALLERY_IMAGES) {
      newErrors.images = `Max ${MAX_GALLERY_IMAGES} can be selected.`;
    }

    if (product.features.length === 0) {
      newErrors.features = "At least one feature is required";
    } else if (product.features.length > 10) {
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
      // Surface the problem where the admin is looking: scroll to the colour
      // section if that is what failed, otherwise the top of the form.
      const target = errors.colorImages
        ? document.querySelector(".color-images-section")
        : document.querySelector(".add-product-form");
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const formData = new FormData();

    // Append text fields
    formData.append("name", product.name);
    formData.append("description", product.description);
    formData.append("price", Number(product.price));
    formData.append("category", product.category);
    formData.append("discount", Number(product.discount));
    formData.append("margin", Number(product.margin));

// Convert arrays to JSON strings and append
    formData.append("tags", JSON.stringify(product.tags));
    formData.append("colors", JSON.stringify(product.colors));
    formData.append("sizes", JSON.stringify(product.sizes));
    formData.append("features", JSON.stringify(product.features));
    // Per-colour per-size units. The backend derives sizeStock and total stock.
    const variantStockPayload = [];
    product.colors.forEach((color) => {
      product.sizes.forEach((size) => {
        const stock = Number(variantStock[color]?.[size]) || 0;
        variantStockPayload.push({ color, size, stock });
      });
    });
    formData.append("variantStock", JSON.stringify(variantStockPayload));
    // Keep the size-level field for API versions that do not yet understand
    // the colour+size inventory payload.
    const sizeStockPayload = product.sizes.map((size) => ({
      size,
      stock: product.colors.reduce(
        (sum, color) => sum + (Number(variantStock[color]?.[size]) || 0),
        0
      ),
    }));
    formData.append("sizeStock", JSON.stringify(sizeStockPayload));

    // Colour -> photo mapping. The backend cannot know which file belongs to
    // which colour, so the order is stated explicitly and each file is sent
    // under `colorImages__<index>`.
    formData.append(
      "colorImagesMeta",
      JSON.stringify(product.colors.map((color) => ({ color })))
    );
    product.colors.forEach((color, index) => {
      (colorImages[color] || []).forEach((img) => {
        formData.append(`colorImages__${index}`, img.file);
      });
    });

    // Append images
    product.images.forEach((img) => {
      formData.append("images", img.file);
    });

    setIsSubmitting(true);

    toast.promise(
      addProduct(token, formData).then(async (res) => {
        if (res.data.success) {
          setProducts((prev) => [...prev, res.data.product]);
          fetchProductsCount().catch(() => toast.error("Product saved. Refresh the dashboard to update its count."));
          navigate("/admin/products");
          return res.data;
        }
        return Promise.reject(
          new Error(res.data.message || "Could not add new product.")
        );
      }),
      {
        pending: "Adding new product...",
        success: "New product added successfully.",
        error: { render: ({ data }) => data?.message || "Could not add new product." },
      }
    ).catch(() => {}).finally(() => setIsSubmitting(false));
  };

  const handleCancel = () => navigate("/admin/products");

return (
    <div className="add-product adm-page">
      <header className="add-product-header adm-page-header">
        <div>
          <h2 className="adm-page-title">Add New Product</h2>
          <p className="add-product-subtitle">
            Every colour needs at least one photo, and every selected size needs
            a stock count. Total stock across sizes becomes the product total.
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="add-product-form needs-validation"
      >
        <div className="form-section">
          <h3 className="form-section-title">Basic Information</h3>

          {/* <div className="form-row"> */}
          <div className="form-group">
            <label htmlFor="name" className="form-label">
              Product Name :
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={product.name}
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
          {/* </div> */}

          <div className="form-group">
            <label htmlFor="description" className="form-label">
              Description :
            </label>
            <textarea
              id="description"
              name="description"
              value={product.description}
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

          <div className="form-group">
            <label htmlFor="price" className="form-label">
              Price :
            </label>
            <input
              type="number"
              id="price"
              name="price"
              value={product.price}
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

<div className="form-group">
            <label htmlFor="category" className="form-label">
              Select category :
            </label>
            <select
              id="category"
              name="category"
              value={product.category}
              onChange={handleChange}
              className="form-control"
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
          </div>

          <div className="form-group">
            <label htmlFor="discount" className="form-label">
              Discount :
            </label>
            <input
              type="number"
              id="discount"
              name="discount"
              value={product.discount}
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

          <div className="d-flex flex-column">
            <div className="multiselect-dropdown" ref={tagDropdownRef}>
              <label className="multiselect-label">Select Tags :</label>
              <div>
                <button
                  type="button"
                  className="dropdown-btn"
                  onClick={toggleTagDropdown}
                >
                  {product?.tags?.length > 0
                    ? product?.tags?.join(", ")
                    : "Select Tags"}
                  <span className="arrow">{tagIsOpen ? "▲" : "▼"}</span>
                </button>
                {tagIsOpen && (
                  <div className="dropdown-content">
                    {tagsList.map((tag) => (
                      <label key={tag} className="dropdown-item">
                        <input
                          type="checkbox"
                          checked={product?.tags?.includes(tag)}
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
                  {product?.colors?.length > 0
                    ? product?.colors?.join(", ")
                    : "Select at least one color"}
                  <span className="arrow">{colorIsOpen ? "▲" : "▼"}</span>
                </button>
                {errors.colors && (
                  <p className="error-message">{errors.colors}</p>
                )}
                {colorIsOpen && (
                  <div className="dropdown-content">
                    {colorsListData.map((color) => (
                      <label key={color} className="dropdown-item">
                        <input
                          type="checkbox"
                          checked={product?.colors?.includes(color)}
                          onChange={() => handleColorChange(color)}
                        />
                        <span>{color}</span>
                        <span
                          className="addproduct-color-sample"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        ></span>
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
<label className="multiselect-label">Select Sizes :</label>
              <div>
                <button
                  type="button"
                  className={`dropdown-btn ${errors.sizes ? "required" : ""}`}
                  onClick={toggleSizeDropdown}
                >
{product?.sizes?.length > 0
                    ? product?.sizes?.join(", ")
                    : "Select at least one size"}
                  <span className="arrow">{sizeIsOpen ? "▲" : "▼"}</span>
                </button>
                {errors.sizes && (
                  <p className="error-message">{errors.sizes}</p>
                )}
                {sizeIsOpen && (
                  <div className="dropdown-content">
                    {sizesListData.map((size) => (
                      <label key={size} className="dropdown-item">
                        <input
                          type="checkbox"
                          checked={product?.sizes?.includes(size)}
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
              {product?.features?.map((feature, index) => (
                <li key={index} className="feature-item">
                  {feature}
                  <button
                    type="button"
                    className="feature-item-remove"
                    onClick={() => handleRemoveFeature(index)}
                  >
                    x
                  </button>
                </li>
              ))}
            </ul>
          </div>

<div className="form-group size-stock-group">
            <div className="size-stock-head">
              <span className="form-label">
                Stock per colour & size
              </span>
              <span className="size-stock-total">
                Total{" "}
                <strong>{totalStock}</strong>{" "}
                {totalStock === 1 ? "unit" : "units"}
              </span>
            </div>

            {product.colors.length === 0 ? (
              <p className="size-stock-empty">
                Select at least one color above to set stock per size.
              </p>
            ) : product.sizes.length === 0 ? (
              <p className="size-stock-empty">
                Select at least one size above to set stock per color.
              </p>
            ) : (
              <div className="variant-stock-matrix" style={{ "--size-count": product.sizes.length }}>
                <div className="variant-stock-header">
                  <span className="variant-stock-color-label">Color</span>
                  {product.sizes.map((size) => (
                    <span key={size} className="variant-stock-size-label">
                      {size}
                    </span>
                  ))}
                </div>
                {product.colors.map((color) => (
                  <div key={color} className="variant-stock-row">
                    <span className="variant-stock-color-cell">
                      <span
                        className="addproduct-color-sample"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      {color}
                    </span>
                    {product.sizes.map((size) => {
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
              <div className="text-danger">{errors.sizeStock}</div>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="margin" className="form-label">
                Margin :
              </label>
              <input
                type="number"
                id="margin"
                name="margin"
                value={product.margin}
                onChange={handleChange}
                placeholder="0"
                step="0.01"
                min={0.0}
                max={100.0}
                required
                className="form-control"
              />
              <div className="invalid-feedback">
                Please enter a valid margin.
              </div>
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3 className="form-section-title">Gallery Images</h3>
          <p className="form-section-hint">
            The first image is used on product cards and in order summaries.
          </p>

          {product?.images?.length < MAX_GALLERY_IMAGES && (
            <div className="image-upload-area">
              <label
                htmlFor="image-upload"
                className="image-upload-placeholder form-label"
              >
                <FiUpload className="upload-icon" />
                <p>Click to browse</p>
                <span>
                  Supports JPG, PNG, WEBP (Max 5MB each, max{" "}
                  {MAX_GALLERY_IMAGES})
                </span>
                <input
                  type="file"
                  id="image-upload"
                  multiple
                  hidden
                  accept="image/png, image/jpg, image/jpeg, image/webp"
                  onChange={handleImageUpload}
                />
              </label>
            </div>
          )}
          {errors.images && (
            <div className="text-danger">{errors.images}</div>
          )}
          <div className="image-preview-container">
            {product?.images?.map((img, index) => (
              <div key={index} className="image-preview">
                <img src={img.url} alt={`Upload ${index + 1}`} />
                {index === 0 && <span className="image-preview-badge">Main</span>}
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
          </div>
        </div>

        <div className="form-section color-images-section">
          <h3 className="form-section-title">Color Images</h3>
          <p className="form-section-hint">
            Upload photos for each color you selected. Customers see only the
            photos of the color they pick on the product page.
          </p>

          {product.colors.length === 0 ? (
            <p className="color-images-empty">
              Select at least one color first, then add its images here.
            </p>
          ) : (
            product.colors.map((color, colorIndex) => {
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
                        {colorList.length}/
                        {MAX_IMAGES_PER_COLOR}
                      </span>
                    )}
                  </legend>

                  {colorList.length < MAX_IMAGES_PER_COLOR && (
                    <label
                      htmlFor={`color-upload-${colorIndex}`}
                      className="color-image-upload"
                    >
                      <FiUpload aria-hidden="true" />
                      <span>Add images for {color}</span>
                      <input
                        type="file"
                        id={`color-upload-${colorIndex}`}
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
                        <div key={imgIndex} className="color-image-preview">
                          <img
                            src={img.url}
                            alt={`${color} preview ${imgIndex + 1}`}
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

        <div className="form-actions">
          <button
            type="button"
            className="cancel-product-btn"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="save-product-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Adding..." : "Add Product"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;
