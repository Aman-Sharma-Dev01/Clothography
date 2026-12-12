import "../../ProductManagement/DeleteProductConfirmation/DeleteProductConfirmation";
import { deleteCoupon } from "../../AdminServices/AdminServices";
import { StoreContext } from "../../../Context/StoreContext";
import { FiAlertTriangle } from "react-icons/fi";
import { toast } from "react-toastify";
import { useContext } from "react";

const DeleteCouponConfirmation = ({ coupon, onCancel, onConfirm }) => {
  const { token } = useContext(StoreContext);
  const handleProductDeletion = async (id) => {
    toast.promise(
      deleteCoupon(token, id).then(async (res) => {
        if (res.data.success) {
          onConfirm();
        } else {
          return Promise.reject(
            new Error(
              res.data.message || "An error occurred while deleting the coupon."
            )
          ); // Reject promise to prevent success toast
        }
        return res.data;
      }),
      {
        pending: "Deleting the coupon...",
        success: "Coupon deleted successfully.",
        error: "Could not delete the coupon",
      }
    );
  };

  return (
    <div
      className="adm-modal-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-coupon-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="adm-modal adm-modal--sm">
        <div className="adm-modal-body delete-modal-body">
          <span className="delete-modal-icon">
            <FiAlertTriangle />
          </span>
          <h3 className="delete-modal-title" id="delete-coupon-title">
            Delete coupon?
          </h3>
          <p className="delete-modal-message">
            Coupon <strong>{coupon.code || coupon.name}</strong> will be removed
            and customers will no longer be able to apply it. This cannot be
            undone.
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
              handleProductDeletion(coupon.id);
            }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteCouponConfirmation;
