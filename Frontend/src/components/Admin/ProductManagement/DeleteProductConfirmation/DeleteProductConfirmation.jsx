import { deleteProduct } from "../../AdminServices/AdminServices";
import { StoreContext } from "../../../Context/StoreContext";
import { FiAlertTriangle } from "react-icons/fi";
import { toast } from "react-toastify";
import { useContext } from "react";

const DeleteProductConfirmation = ({ product, onCancel, onConfirm }) => {
  const { token } = useContext(StoreContext);
  const handleProductDeletion = async (id) => {
    toast.promise(
      deleteProduct(token, id).then((res) => {
        if (res.data.success) {
          onConfirm();
        } else {
          console.log(
            res.data.message || "An error occurred while deleting product."
          );
          return Promise.reject(
            new Error(res.data.message || "An error occurred")
          );
        }
        return res.data;
      }),
      {
        pending: "Deleting product...",
        success: "Product deleted successfully.",
        error: "Could not delete product",
      }
    );
  };

  return (
    <div
      className="adm-modal-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-product-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="adm-modal adm-modal--sm">
        <div className="adm-modal-body delete-modal-body">
          <span className="delete-modal-icon">
            <FiAlertTriangle />
          </span>
          <h3 className="delete-modal-title" id="delete-product-title">
            Delete product?
          </h3>
          <p className="delete-modal-message">
            <strong>{product.name}</strong> will be removed from the store along
            with its uploaded images. This cannot be undone.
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
              handleProductDeletion(product._id);
            }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteProductConfirmation;
