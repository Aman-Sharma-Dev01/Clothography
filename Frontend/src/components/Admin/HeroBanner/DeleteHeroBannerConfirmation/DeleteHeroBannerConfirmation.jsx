import { deleteHeroBanner } from "../../AdminServices/AdminServices";
import { StoreContext } from "../../../Context/StoreContext";
import { FiAlertTriangle } from "react-icons/fi";
import { toast } from "react-toastify";
import { useContext } from "react";

const DeleteHeroBannerConfirmation = ({ banner, onCancel, onConfirm }) => {
  const { token } = useContext(StoreContext);
  const handleBannerDeletion = async (id) => {
    toast.promise(
      deleteHeroBanner(token, id).then((res) => {
        if (res.data.success) {
          onConfirm();
        } else {
          console.log(
            res.data.message || "An error occurred while deleting banner."
          );
          return Promise.reject(
            new Error(res.data.message || "An error occurred")
          );
        }
        return res.data;
      }),
      {
        pending: "Deleting banner...",
        success: "Banner deleted successfully.",
        error: "Could not delete banner",
      }
    );
  };

  return (
    <div
      className="adm-modal-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-banner-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="adm-modal adm-modal--sm">
        <div className="adm-modal-body delete-modal-body">
          <span className="delete-modal-icon">
            <FiAlertTriangle />
          </span>
          <h3 className="delete-modal-title" id="delete-banner-title">
            Delete banner?
          </h3>
          <p className="delete-modal-message">
            The banner tagged{" "}
            <strong>{banner?.tag || "Untitled"}</strong> will be removed from
            the storefront immediately. This cannot be undone.
          </p>
        </div>
        <div className="adm-modal-footer">
          <button
            type="button"
            className="adm-btn adm-btn--ghost"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="adm-btn adm-btn--danger"
            onClick={() => {
              handleBannerDeletion(banner._id);
            }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteHeroBannerConfirmation;
