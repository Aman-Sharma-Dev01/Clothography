import { StoreContext } from "../../components/Context/StoreContext";
import { useState, useRef, useEffect, useContext } from "react";
import { updateUserProfile } from "../../services/services";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaSignOutAlt,
  FaCheck,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaUserAltSlash,
} from "react-icons/fa";
import "./Profile.css";

const Profile = () => {
  const {
    token,
    user,
    setUser,
    setWishlistData,
    setCartData, setCartPreferences,
    setToken,
    authChecked,
  } = useContext(StoreContext);

  const [updatedProfileData, setUpdatedProfileData] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [imageError, setImageError] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [validations, setValidations] = useState({
    name: true,
    phone: true,
    address: true,
  });
  const [focused, setFocused] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  // Sync form state when user/token change
  useEffect(() => {
    if (token && user) {
      setUpdatedProfileData({
        name: user.name || "",
        phone: user.phone || "",
        address: user.address || "",
      });
      setValidations({ name: true, phone: true, address: true });
      setImageError(false);
    }
  }, [token, user]);

  // Clean up object URLs
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Revoke old preview when selecting a new file
  useEffect(() => {
    return () => {
      if (selectedFile && previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFile]);

  const validateField = (name, value) => {
    let isValid = true;

    switch (name) {
      case "name":
        isValid = value.trim().length >= 3;
        break;
      case "phone": {
        const digits = String(value || "").replace(/\D/g, "");
        // Optional: valid only if provided and exactly 10 digits
        isValid = digits.length === 0 || digits.length === 10;
        break;
      }
      case "address":
        // Optional: valid if empty or >= 5 chars
        isValid = value.trim().length === 0 || value.trim().length >= 5;
        break;
      default:
        isValid = true;
        break;
    }

    setValidations((prev) => ({
      ...prev,
      [name]: isValid,
    }));
    return isValid;
  };

  const validateAll = (data) => {
    const v = {
      name: (data.name || "").trim().length >= 3,
      phone: (() => {
        const d = String(data.phone || "").replace(/\D/g, "");
        return d.length === 0 || d.length === 10;
      })(),
      address: (data.address || "").trim().length === 0 || (data.address || "").trim().length >= 5,
    };
    setValidations(v);
    return Object.values(v).every(Boolean);
  };

  const isFormValid = () => Object.values(validations).every(Boolean);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUpdatedProfileData((prev) => ({ ...prev, [name]: value }));
    validateField(name, value);
  };

  const handleFocus = (field) => setFocused((prev) => ({ ...prev, [field]: true }));
  const handleBlur = (field) => setFocused((prev) => ({ ...prev, [field]: false }));

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Revoke previous preview
    if (previewUrl) URL.revokeObjectURL(previewUrl);

    setSelectedFile(file);
    const fileUrl = URL.createObjectURL(file);
    setPreviewUrl(fileUrl);
    setImageError(false);
  };

  const handleCancel = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setSelectedFile(null);
    setImageError(false);
    if (user) {
      setUpdatedProfileData({
        name: user.name || "",
        phone: user.phone || "",
        address: user.address || "",
      });
    }
    setValidations({ name: true, phone: true, address: true });
    setFocused({});
    setIsEditing(false);
  };

  const handleEditToggle = async () => {
    if (isEditing) {
      if (!validateAll(updatedProfileData)) {
        toast.error("Please fix the highlighted fields.");
        return;
      }

      const formData = new FormData();
      formData.append("newName", (updatedProfileData.name || "").trim());
      if (updatedProfileData.phone?.trim()) {
        formData.append("newPhone", updatedProfileData.phone.trim());
      }
      if (updatedProfileData.address?.trim()) {
        formData.append("newAddress", updatedProfileData.address.trim());
      }
      if (selectedFile) {
        formData.append("image", selectedFile);
      }

      setIsSaving(true);
      toast.promise(
        updateUserProfile(token, formData).then(async (res) => {
          if (res?.data?.success) {
            setUser(res.data.user);
            setIsEditing(false);
            if (previewUrl) {
              URL.revokeObjectURL(previewUrl);
              setPreviewUrl(null);
            }
            setSelectedFile(null);
            setImageError(false);
            return res.data;
          }
          const msg = res?.data?.message || "Could not update profile.";
          return Promise.reject(new Error(msg));
        }),
        {
          pending: "Updating profile...",
          success: "Profile updated successfully.",
          error: "Could not update profile.",
        }
      ).finally(() => setIsSaving(false));
    } else {
      setUpdatedProfileData({
        name: user?.name || "",
        phone: user?.phone || "",
        address: user?.address || "",
      });
      setValidations({ name: true, phone: true, address: true });
      setIsEditing(true);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setUser({
      name: "",
      email: "",
      profileImage: { url: "", filename: "" },
      _id: "",
    });
    setCartData({});
    setCartPreferences({});
    setWishlistData({});
    navigate("/");
  };

  if (!authChecked) {
    return (
      <div className="profile-container">
        <div className="orders-skeleton-grid" aria-hidden="true">
          {[0, 1].map((i) => (
            <div key={i} className="orders-skeleton-card" />
          ))}
        </div>
        <span className="visually-hidden">Checking your session…</span>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="profile-container">
        <h1 className="profile-title">Your Profile</h1>
        <div className="no-orders">
          <div className="no-orders-icon">
            <FaUserAltSlash aria-hidden="true" />
          </div>
          <h2>You're not signed in</h2>
          <p>Sign in to view and manage your profile details.</p>
          <Link to="/login" className="luxury-btn">
            Login / Signup
          </Link>
        </div>
      </div>
    );
  }

  const displayImage = isEditing && previewUrl
    ? previewUrl
    : user?.profileImage?.url || null;

  const initials = (user?.name || "").trim().charAt(0).toUpperCase() || "U";

  return (
    <div className="profile-container">
      <h1 className="profile-title">Your Profile</h1>

      <div className="profile-content">
        <aside className="profile-sidebar">
          <div className="profile-card">
            <div className="profile-image-container">
              {displayImage && !imageError ? (
                <img
                  src={displayImage}
                  alt="Profile"
                  className="profile-image"
                  onError={() => setImageError(true)}
                  loading="lazy"
                />
              ) : (
                <div className="profile-no-image" aria-hidden="true">
                  <span>{initials}</span>
                </div>
              )}
            </div>

            <h2 className="profile-name">{user?.name || "—"}</h2>

            <div className="profile-info">
              {user?.email && (
                <div className="profile-info-item">
                  <FaEnvelope className="profile-info-icon" aria-hidden="true" />
                  <span>{user.email}</span>
                </div>
              )}
              {user?.phone && (
                <div className="profile-info-item">
                  <FaPhone className="profile-info-icon" aria-hidden="true" />
                  <span>{user.phone}</span>
                </div>
              )}
              {user?.address && (
                <div className="profile-info-item">
                  <FaMapMarkerAlt className="profile-info-icon" aria-hidden="true" />
                  <span>{user.address}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              className="logout-btn"
              onClick={handleLogout}
              disabled={isSaving}
            >
              <FaSignOutAlt aria-hidden="true" />
              Logout
            </button>
          </div>
        </aside>

        <main className="profile-main">
          <section className="profile-section">
            <h2>Personal Information</h2>

            <form
              className="profile-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleEditToggle();
              }}
            >
              <div className="form-group">
                <div
                  className={`floating-input ${
                    focused.name || (updatedProfileData.name || "").trim()
                      ? "has-value"
                      : ""
                  } ${
                    validations.name && (updatedProfileData.name || "").trim()
                      ? "is-valid"
                      : ""
                  } ${!validations.name ? "is-invalid" : ""}`}
                >
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={updatedProfileData.name || ""}
                    onChange={handleInputChange}
                    onFocus={() => handleFocus("name")}
                    onBlur={() => handleBlur("name")}
                    disabled={!isEditing || isSaving}
                    required
                    autoComplete="name"
                    aria-invalid={!validations.name}
                    aria-describedby="name-help"
                  />
                  <label htmlFor="name">Full Name</label>
                  {validations.name &&
                    (updatedProfileData.name || "").trim() &&
                    isEditing && <FaCheck className="valid-icon" aria-hidden="true" />}
                </div>
                {!validations.name && (
                  <small id="name-help" className="field-help error">
                    Name must be at least 3 characters
                  </small>
                )}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <div
                    className={`floating-input ${
                      focused.phone || (updatedProfileData.phone || "").trim()
                        ? "has-value"
                        : ""
                    } ${
                      validations.phone && (updatedProfileData.phone || "").trim()
                        ? "is-valid"
                        : ""
                    } ${!validations.phone ? "is-invalid" : ""}`}
                  >
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={updatedProfileData.phone || ""}
                      onChange={handleInputChange}
                      onFocus={() => handleFocus("phone")}
                      onBlur={() => handleBlur("phone")}
                      disabled={!isEditing || isSaving}
                      maxLength={10}
                      inputMode="numeric"
                      autoComplete="tel"
                      aria-invalid={!validations.phone}
                      aria-describedby="phone-help"
                    />
                    <label htmlFor="phone">Phone Number (optional)</label>
                    {validations.phone &&
                      (updatedProfileData.phone || "").trim() &&
                      isEditing && <FaCheck className="valid-icon" aria-hidden="true" />}
                  </div>
                  {!validations.phone && (
                    <small id="phone-help" className="field-help error">
                      Enter a valid 10-digit phone number
                    </small>
                  )}
                </div>

                <div className="form-group">
                  <div
                    className={`floating-input ${
                      focused.address || (updatedProfileData.address || "").trim()
                        ? "has-value"
                        : ""
                    } ${
                      validations.address && (updatedProfileData.address || "").trim()
                        ? "is-valid"
                        : ""
                    } ${!validations.address ? "is-invalid" : ""}`}
                  >
                    <input
                      type="text"
                      id="address"
                      name="address"
                      value={updatedProfileData.address || ""}
                      onChange={handleInputChange}
                      onFocus={() => handleFocus("address")}
                      onBlur={() => handleBlur("address")}
                      disabled={!isEditing || isSaving}
                      autoComplete="street-address"
                      aria-invalid={!validations.address}
                      aria-describedby="address-help"
                    />
                    <label htmlFor="address">Address (optional)</label>
                    {validations.address &&
                      (updatedProfileData.address || "").trim() &&
                      isEditing && <FaCheck className="valid-icon" aria-hidden="true" />}
                  </div>
                  {!validations.address && (
                    <small id="address-help" className="field-help error">
                      Address must be at least 5 characters
                    </small>
                  )}
                </div>
              </div>

              <div className="form-group profile-picture-group">
                <label className="profile-section-label">Profile Picture</label>
                {isEditing ? (
                  <div className="file-upload-container">
                    <input
                      type="file"
                      id="profileImage"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/png, image/jpg, image/jpeg, image/webp"
                      className="file-input"
                      disabled={isSaving}
                    />
                    <button
                      type="button"
                      className="file-upload-btn"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isSaving}
                    >
                      Choose File
                    </button>
                    <span className="file-name">
                      {selectedFile ? selectedFile.name : "No file chosen"}
                    </span>
                  </div>
                ) : (
                  <div className="profile-field-readonly">
                    {user?.profileImage?.url && !imageError
                      ? "Profile picture uploaded"
                      : "No profile picture"}
                  </div>
                )}
              </div>

              <div className="profile-actions">
                <button
                  type="submit"
                  className={isEditing ? "save-profile-btn" : "edit-profile-btn"}
                  disabled={isSaving || (isEditing && !isFormValid())}
                >
                  {isEditing ? (isSaving ? "Saving..." : "Save Profile") : "Edit Profile"}
                </button>
                {isEditing && (
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={handleCancel}
                    disabled={isSaving}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
};

export default Profile;