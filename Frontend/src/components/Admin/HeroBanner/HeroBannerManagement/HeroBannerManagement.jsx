import DeleteHeroBannerConfirmation from "../DeleteHeroBannerConfirmation/DeleteHeroBannerConfirmation";
import { AdminConetxt } from "../../AdminContext/AdminContext";
import { StoreContext } from "../../../Context/StoreContext";
import { useContext, useState } from "react";
import { toast } from "react-toastify";
import {
  FiEdit2,
  FiTrash2,
  FiPlus,
  FiArrowUp,
  FiArrowDown,
  FiX,
  FiImage,
  FiEye,
  FiUpload,
} from "react-icons/fi";
import {
  addNewHeroBanner,
  editHeroBanner,
  updateHeroBannersOrder,
} from "../../AdminServices/AdminServices";
import "./HeroBannerManagement.css";

const EMPTY_BANNER = {
  tag: "",
  title: "",
  discount: "",
  description: "",
  image: "",
  imageFile: null,
  imagePreview: null,
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/* The add and edit dialogs share one field list so the two forms can never
   drift apart. `errors` is passed with an `edit` prefix already applied by the
   caller, so the same markup works for both. */
const BANNER_FIELDS = [
  {
    name: "tag",
    label: "Tag",
    type: "text",
    placeholder: "e.g. #Summer Collection",
    maxLength: 20,
  },
  {
    name: "title",
    label: "Title",
    type: "text",
    placeholder: "e.g. New Arrivals!",
    maxLength: 20,
  },
  {
    name: "discount",
    label: "Discount Text",
    type: "text",
    placeholder: "e.g. Up to 30% OFF!",
    maxLength: 20,
  },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    placeholder: "Enter a compelling description for your banner...",
    maxLength: 100,
  },
];

const HeroBannerManagement = () => {
  const { banners, setBanners } = useContext(AdminConetxt);
  const { token } = useContext(StoreContext);
  const [editingBanner, setEditingBanner] = useState(null);
  const [previewBanner, setPreviewBanner] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [newBanner, setNewBanner] = useState(EMPTY_BANNER);
  const [errors, setErrors] = useState({});

  const handleEdit = (banner) => {
    setEditingBanner({ ...banner, imagePreview: banner.image });
    setErrors({});
  };

  const handlePreview = (banner) => {
    setPreviewBanner(banner);
  };

  const handleDelete = (banner) => {
    setSelectedBanner(banner);
    setDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    setBanners((prevBanners) =>
      prevBanners.filter((b) => b._id !== selectedBanner._id)
    );
    setDeleteModalOpen(false);
  };

  const handleOpenAddModal = () => {
    setNewBanner(EMPTY_BANNER);
    setErrors({});
    setIsAddModalOpen(true);
  };

  const validateBanner = (banner, prefix) => {
    const nextErrors = {};

    if (!banner.tag.trim()) {
      nextErrors[`${prefix}tag`] = "Tag is required";
    }
    if (!banner.title.trim()) {
      nextErrors[`${prefix}title`] = "Title is required";
    }
    if (!banner.discount.trim()) {
      nextErrors[`${prefix}discount`] = "Discount text is required";
    }
    if (!banner.description.trim()) {
      nextErrors[`${prefix}description`] = "Description is required";
    }
    if (!banner.imagePreview) {
      nextErrors[`${prefix}image`] = "Banner image is required";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSaveEdit = () => {
    if (!validateBanner(editingBanner, "edit")) return;

    // FormData only when a replacement image was picked, so the common
    // text-only edit stays a lightweight JSON request.
    const hasNewImage = Boolean(editingBanner.imageFile);
    let payload;
    if (hasNewImage) {
      const formData = new FormData();
      formData.append("_id", editingBanner._id);
      formData.append("tag", editingBanner.tag);
      formData.append("title", editingBanner.title);
      formData.append("discount", editingBanner.discount);
      formData.append("description", editingBanner.description);
      formData.append("image", editingBanner.imageFile);
      payload = formData;
    } else {
      payload = {
        _id: editingBanner._id,
        tag: editingBanner.tag,
        title: editingBanner.title,
        discount: editingBanner.discount,
        description: editingBanner.description,
      };
    }

    toast.promise(
      editHeroBanner(token, payload).then((res) => {
        if (!res.data.success) {
          return Promise.reject(
            new Error(res.data.message || "Could not edit hero banner.")
          );
        }
        setBanners((prev) =>
          prev.map((banner) =>
            banner._id === editingBanner._id ? res.data.banner : banner
          )
        );
        setEditingBanner(null);
        return res.data;
      }),
      {
        pending: "Editing banner...",
        success: "Banner updated.",
        error: (err) => err?.message || "Could not edit banner.",
      }
    );
  };

  const handleSaveNew = () => {
    if (!validateBanner(newBanner, "")) return;

    toast.promise(
      addNewHeroBanner(token, {
        tag: newBanner.tag,
        title: newBanner.title,
        discount: newBanner.discount,
        description: newBanner.description,
        image: newBanner.imageFile,
      }).then((res) => {
        if (!res.data.success) {
          return Promise.reject(
            new Error(res.data.message || "Error while adding hero banner.")
          );
        }
        setBanners((prev) => [...prev, res.data.newBanner]);
        setIsAddModalOpen(false);
        return res.data;
      }),
      {
        pending: "Adding banner...",
        success: "Banner added.",
        error: (err) => err?.message || "Could not add banner.",
      }
    );
  };

  const handleCancelEdit = () => {
    setEditingBanner(null);
    setErrors({});
  };

  const handleCancelAdd = () => {
    setIsAddModalOpen(false);
    setErrors({});
  };

  const handleMove = async (id, direction) => {
    const index = banners.findIndex((banner) => banner._id === id);
    if (
      (direction === "up" && index > 0) ||
      (direction === "down" && index < banners.length - 1)
    ) {
      const newBanners = [...banners];
      const newIndex = direction === "up" ? index - 1 : index + 1;

      [newBanners[index], newBanners[newIndex]] = [
        newBanners[newIndex],
        newBanners[index],
      ];

      const updatedBanners = newBanners.map((banner, position) => ({
        ...banner,
        order: position,
      }));

      toast.promise(
        updateHeroBannersOrder(
          token,
          updatedBanners.map(({ _id, order }) => ({ _id, order }))
        ).then((res) => {
          if (!res.data.success) {
            return Promise.reject(
              new Error(res.data.message || "Error while reordering banners")
            );
          }
          setBanners(updatedBanners);
          return res.data;
        }),
        {
          pending: "Reordering banners...",
          success: "Banner order saved.",
          error: (err) => err?.message || "Could not reorder banners.",
        }
      );
    }
  };

  const handleChange = (setter) => (e) => {
    const { name, value } = e.target;
    setter((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = (setter, errorKey) => (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        [errorKey]: "Image size should not exceed 5MB",
      }));
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setter((prev) => ({ ...prev, imageFile: file, imagePreview: reader.result }));
      setErrors((prev) => {
        if (!prev[errorKey]) return prev;
        const next = { ...prev };
        delete next[errorKey];
        return next;
      });
    };
    reader.readAsDataURL(file);
  };

  const renderBannerFields = (banner, setter, prefix) => (
    <div className="hero-form-fields">
      {BANNER_FIELDS.map((field) => {
        const errorKey = `${prefix}${field.name}`;
        const error = errors[errorKey];
        const shared = {
          name: field.name,
          value: banner[field.name] || "",
          onChange: handleChange(setter),
          placeholder: field.placeholder,
          maxLength: field.maxLength,
          className: `${field.type === "textarea" ? "adm-textarea" : "adm-input"} ${
            error ? "error" : ""
          }`,
          "aria-invalid": error ? "true" : undefined,
        };

        return (
          <div className="adm-field" key={field.name}>
            <label className="adm-label" htmlFor={`${prefix}hero-${field.name}`}>
              {field.label} *
            </label>
            {field.type === "textarea" ? (
              <textarea {...shared} id={`${prefix}hero-${field.name}`} rows={4} />
            ) : (
              <input {...shared} id={`${prefix}hero-${field.name}`} type="text" />
            )}
            {error && <p className="adm-error">{error}</p>}
          </div>
        );
      })}
    </div>
  );

  const renderImagePanel = (banner, setter, prefix, uploadId) => {
    const errorKey = `${prefix}image`;
    const error = errors[errorKey];

    return (
      <div className="hero-image-panel">
        {!banner.imagePreview && (
          <div className="adm-field">
            <span className="adm-label">Banner Image *</span>
            <label
              htmlFor={uploadId}
              className={`hero-image-drop ${error ? "error" : ""}`}
            >
              <FiUpload aria-hidden="true" />
              <span className="hero-image-drop-title">
                Click to choose an image
              </span>
              <span className="hero-image-drop-hint">
                JPG, JPEG, PNG or WEBP · max 5MB · 16:9 works best
              </span>
              <input
                type="file"
                id={uploadId}
                hidden
                accept="image/png, image/jpg, image/jpeg, image/webp"
                onChange={handleImageUpload(setter, errorKey)}
              />
            </label>
            {error && <p className="adm-error">{error}</p>}
          </div>
        )}

        <div className="adm-field">
          <span className="adm-label">Preview</span>
          {banner.imagePreview ? (
            <div className="hero-image-preview">
              <img
                src={
                  typeof banner.imagePreview === "string"
                    ? banner.imagePreview
                    : banner.imagePreview.url || "/images/Lazy-Image.png"
                }
                alt="Banner preview"
              />
              <button
                type="button"
                className="hero-image-preview-remove"
                onClick={() =>
                  setter((prev) => ({
                    ...prev,
                    imageFile: null,
                    imagePreview: null,
                  }))
                }
                aria-label="Remove selected image"
              >
                <FiX />
              </button>
            </div>
          ) : (
            <div className="hero-image-preview hero-image-preview--empty">
              <FiImage aria-hidden="true" />
              <span>No image selected</span>
            </div>
          )}
        </div>

        <p className="adm-hint">
          Leave the image untouched to keep the current one. Replacing it
          deletes the old file from storage only after the save succeeds.
        </p>
      </div>
    );
  };

  const renderBannerModal = ({
    title,
    banner,
    setter,
    prefix,
    uploadId,
    onClose,
    onSave,
    saveLabel,
    saveIcon,
  }) => (
    <div
      className="adm-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="adm-modal hero-modal">
        <div className="adm-modal-header">
          <h3 className="adm-modal-title">{title}</h3>
          <button
            type="button"
            className="adm-modal-close"
            onClick={onClose}
            aria-label={`Close ${title.toLowerCase()}`}
          >
            <FiX />
          </button>
        </div>

        <div className="adm-modal-body hero-modal-body">
          <div className="hero-modal-grid">
            {renderBannerFields(banner, setter, prefix)}
            {renderImagePanel(banner, setter, prefix, uploadId)}
          </div>
        </div>

        <div className="adm-modal-footer">
          <button
            type="button"
            className="adm-btn adm-btn--ghost"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="adm-btn adm-btn--primary"
            onClick={onSave}
          >
            {saveIcon}
            {saveLabel}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="hero-management adm-page">
      <header className="adm-page-header">
        <div>
          <h2 className="adm-page-title">Hero Banners</h2>
          <p className="adm-page-sub">
            The first banner in the list is the one customers see on the
            storefront. Use the arrows to reorder.
          </p>
        </div>
        <div className="adm-toolbar-group">
          <span className="adm-badge">{banners.length} banners</span>
          <button
            type="button"
            className="adm-btn adm-btn--primary"
            onClick={handleOpenAddModal}
          >
            <FiPlus />
            Add Banner
          </button>
        </div>
      </header>

      {banners.length > 0 ? (
        <div className="adm-card">
          <div className="adm-table-wrap">
            <table className="adm-table hero-table">
              <thead>
                <tr>
                  <th>Banner</th>
                  <th>Tag</th>
                  <th>Title</th>
                  <th>Discount</th>
                  <th>Order</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {banners.map((banner, index) => (
                  <tr key={banner._id}>
                    <td>
                      <div className="hero-table-thumb">
                        <img
                          src={banner.image?.url || "/images/Lazy-Image.png"}
                          alt={banner.title}
                        />
                      </div>
                    </td>
                    <td>
                      <span className="adm-chip">{banner.tag}</span>
                    </td>
                    <td>{banner.title}</td>
                    <td>{banner.discount}</td>
                    <td>
                      <div className="hero-order-buttons">
                        <button
                          type="button"
                          className="adm-icon-btn"
                          onClick={() => handleMove(banner._id, "up")}
                          disabled={index === 0}
                          aria-label={`Move ${banner.title} up`}
                        >
                          <FiArrowUp />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          onClick={() => handleMove(banner._id, "down")}
                          disabled={index === banners.length - 1}
                          aria-label={`Move ${banner.title} down`}
                        >
                          <FiArrowDown />
                        </button>
                      </div>
                    </td>
                    <td className="right">
                      <div className="row-actions">
                        <button
                          type="button"
                          className="adm-icon-btn"
                          title="Preview"
                          aria-label={`Preview ${banner.title}`}
                          onClick={() => handlePreview(banner)}
                        >
                          <FiEye />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          title="Edit"
                          aria-label={`Edit ${banner.title}`}
                          onClick={() => handleEdit(banner)}
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn adm-icon-btn--danger"
                          title={
                            banners.length > 1 ? "Delete" : "Only one banner left"
                          }
                          aria-label={`Delete ${banner.title}`}
                          onClick={() => handleDelete(banner)}
                          disabled={banners.length === 1}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="adm-card">
          <div className="adm-card-body adm-empty">
            <p className="adm-empty-title">No banners yet</p>
            <p className="adm-empty-body">
              Add a banner to give the storefront a hero section.
            </p>
            <button
              type="button"
              className="adm-btn adm-btn--primary adm-btn--sm"
              onClick={handleOpenAddModal}
            >
              <FiPlus />
              Add Banner
            </button>
          </div>
        </div>
      )}

      {previewBanner && (
        <div
          className="adm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Banner preview"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPreviewBanner(null);
          }}
        >
          <div className="adm-modal hero-preview-modal">
            <div className="adm-modal-header">
              <h3 className="adm-modal-title">Banner Preview</h3>
              <button
                type="button"
                className="adm-modal-close"
                onClick={() => setPreviewBanner(null)}
                aria-label="Close preview"
              >
                <FiX />
              </button>
            </div>
            <div className="adm-modal-body">
              <div className="hero-preview">
                <div className="hero-preview-text">
                  <span className="adm-chip">{previewBanner.tag}</span>
                  <h4 className="hero-preview-title">{previewBanner.title}</h4>
                  <p className="hero-preview-discount">
                    {previewBanner.discount}
                  </p>
                  <p className="hero-preview-description">
                    {previewBanner.description}
                  </p>
                </div>
                <div className="hero-preview-image">
                  <img
                    src={previewBanner.image?.url || "/images/Lazy-Image.png"}
                    alt={previewBanner.title}
                  />
                </div>
              </div>
            </div>
            <div className="adm-modal-footer">
              <button
                type="button"
                className="adm-btn adm-btn--ghost"
                onClick={() => setPreviewBanner(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {editingBanner &&
        renderBannerModal({
          title: "Edit Banner",
          banner: editingBanner,
          setter: setEditingBanner,
          prefix: "edit",
          uploadId: "edit-image-upload",
          onClose: handleCancelEdit,
          onSave: handleSaveEdit,
          saveLabel: "Update Banner",
        })}

      {isAddModalOpen &&
        renderBannerModal({
          title: "Add New Banner",
          banner: newBanner,
          setter: setNewBanner,
          prefix: "new",
          uploadId: "new-image-upload",
          onClose: handleCancelAdd,
          onSave: handleSaveNew,
          saveLabel: "Add Banner",
        })}

      {deleteModalOpen && (
        <DeleteHeroBannerConfirmation
          banner={selectedBanner}
          onCancel={() => setDeleteModalOpen(false)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
};

export default HeroBannerManagement;