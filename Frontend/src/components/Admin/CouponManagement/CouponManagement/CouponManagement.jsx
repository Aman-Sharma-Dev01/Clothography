import DeleteCouponConfirmation from "../DeleteCouponConfirmation/DeleteCouponConfirmation";
import { addNewCoupon, editCoupon } from "../../AdminServices/AdminServices";
import { AdminConetxt } from "../../AdminContext/AdminContext";
import { StoreContext } from "../../../Context/StoreContext";
import CouponModal from "../CouponModal/CouponModal";
import { useContext, useState } from "react";
import { toast } from "react-toastify";
import {
  FiEdit2,
  FiTrash2,
  FiPlus,
  FiSearch,
  FiFilter,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";
import "./CouponManagement.css";

// Coupon status uses the shared badge tones, like product and payment status.
const COUPON_TONE = {
  Active: "success",
  Scheduled: "info",
  Expired: "danger",
};

const CouponManagement = () => {
  const { coupons, setCoupons } = useContext(AdminConetxt);
  const { token } = useContext(StoreContext);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedType, setSelectedType] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [sortConfig, setSortConfig] = useState({
    key: "_id",
    direction: "ascending",
  });

  // Status options for filter
  const statuses = ["All", "Active", "Expired"];
  const types = ["All", "Percentage", "Fixed"];

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  const toggleFilter = () => {
    setFilterOpen(!filterOpen);
  };

  const openAddModal = () => {
    setEditingCoupon(null);
    setModalOpen(true);
  };

  const openEditModal = (coupon) => {
    setEditingCoupon(coupon);
    setModalOpen(true);
  };

  const handleDelete = (coupon) => {
    setSelectedCoupon(coupon);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    setCoupons(coupons.filter((c) => c._id !== selectedCoupon._id));
    setDeleteModalOpen(false);
  };

  const handleSaveCoupon = async (couponData) => {
    if (editingCoupon) {
      // Update existing coupon

      toast.promise(
        editCoupon(token, couponData).then(async (res) => {
          if (res.data.success) {
            setCoupons(
              coupons.map((c) => (c._id === couponData._id ? couponData : c))
            );
          } else {
            return Promise.reject(
              new Error(res.data.message || "An error occurred")
            ); // Reject promise to prevent success toast
          }
          return res.data;
        }),
        {
          pending: "Editing coupon...",
          success: "Coupon edited successfully.",
          error: "could not edit couopon",
        }
      );
    } else {
      // Add new coupon
      toast.promise(
        addNewCoupon(token, couponData).then(async (res) => {
          if (res.data.success) {
            setCoupons([...coupons, res.data.newCoupon]);
          } else {
            return Promise.reject(
              new Error(res.data.message || "An error occurred")
            ); // Reject promise to prevent success toast
          }
          return res.data;
        }),
        {
          pending: "Adding new coupon.",
          success: "New coupon added successfully.",
          error: "could not add new couopon",
        }
      );
    }
    setModalOpen(false);
  };

  const requestSort = (key) => {
    let direction = "ascending";
    if (sortConfig.key === key && sortConfig.direction === "ascending") {
      direction = "descending";
    }
    setSortConfig({ key, direction });
  };

  const getClassNamesFor = (name) =>
    sortConfig.key === name ? "is-sorted" : "";

  const sortArrow = (name) => {
    if (sortConfig.key !== name) return "↕";
    return sortConfig.direction === "ascending" ? "↑" : "↓";
  };

  const sortAria = (name) => {
    if (sortConfig.key !== name) return "none";
    return sortConfig.direction === "ascending" ? "ascending" : "descending";
  };

  const activeFilterCount =
    (selectedStatus === "All" ? 0 : 1) + (selectedType === "All" ? 0 : 1);

  const clearFilters = () => {
    setSelectedStatus("All");
    setSelectedType("All");
  };

  // Filter and sort coupons
  const filteredCoupons = coupons
    .filter((coupon) => {
      const matchesSearch = coupon.code
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesStatus =
        selectedStatus === "All" || coupon.status === selectedStatus;
      const matchesType =
        selectedType === "All" || coupon.type === selectedType;
      return matchesSearch && matchesStatus && matchesType;
    })
    .sort((a, b) => {
      if (a[sortConfig.key] < b[sortConfig.key]) {
        return sortConfig.direction === "ascending" ? -1 : 1;
      }
      if (a[sortConfig.key] > b[sortConfig.key]) {
        return sortConfig.direction === "ascending" ? 1 : -1;
      }
      return 0;
    });

  return (
    <div className="coupon-management adm-page">
      <header className="coupon-management-header adm-page-header">
        <div>
          <h2 className="adm-page-title">Coupon Management</h2>
          <p className="coupon-count">
            Showing <strong>{filteredCoupons.length}</strong> of{" "}
            <strong>{coupons?.length || 0}</strong> coupons
          </p>
        </div>
        <button className="adm-btn adm-btn--primary" onClick={openAddModal}>
          <FiPlus />
          Add New Coupon
        </button>
      </header>

      <div className="adm-toolbar">
        <div className="adm-search">
          <FiSearch className="adm-search-icon" aria-hidden="true" />
          <input
            type="text"
            placeholder="Search by coupon code..."
            value={searchTerm}
            onChange={handleSearch}
            className="adm-search-input"
            aria-label="Search coupons by code"
          />
        </div>

        <div className="adm-toolbar-group">
          {activeFilterCount > 0 && (
            <button className="adm-btn adm-btn--ghost" onClick={clearFilters}>
              Clear filters
            </button>
          )}
          <button
            className="adm-btn adm-btn--secondary"
            onClick={toggleFilter}
            aria-expanded={filterOpen}
          >
            <FiFilter />
            <span>Filter</span>
            {filterOpen ? <FiChevronUp /> : <FiChevronDown />}
          </button>
        </div>
      </div>

      {filterOpen && (
        <section className="adm-card">
          <div className="adm-card-body filter-panel">
            <div className="filter-group">
              <span className="adm-label">Status</span>
              <div className="adm-segment">
                {statuses.map((status) => (
                  <button
                    key={status}
                    className={`adm-segment-btn ${
                      selectedStatus === status ? "is-active" : ""
                    }`}
                    aria-pressed={selectedStatus === status}
                    onClick={() => setSelectedStatus(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <span className="adm-label">Type</span>
              <div className="adm-segment">
                {types.map((type) => (
                  <button
                    key={type}
                    className={`adm-segment-btn ${
                      selectedType === type ? "is-active" : ""
                    }`}
                    aria-pressed={selectedType === type}
                    onClick={() => setSelectedType(type)}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="adm-card">
        <div className="adm-table-wrap">
          <table className="adm-table coupon-table">
            <thead>
              <tr>
                <th
                  onClick={() => requestSort("code")}
                  className={`is-sortable ${getClassNamesFor("code")}`}
                  aria-sort={sortAria("code")}
                >
                  Code
                  <span className="adm-sort-icon">{sortArrow("code")}</span>
                </th>
                <th
                  onClick={() => requestSort("type")}
                  className={`is-sortable ${getClassNamesFor("type")}`}
                  aria-sort={sortAria("type")}
                >
                  Type
                  <span className="adm-sort-icon">{sortArrow("type")}</span>
                </th>
                <th
                  onClick={() => requestSort("value")}
                  className={`num is-sortable ${getClassNamesFor("value")}`}
                  aria-sort={sortAria("value")}
                >
                  Value
                  <span className="adm-sort-icon">{sortArrow("value")}</span>
                </th>
                <th
                  onClick={() => requestSort("minPurchase")}
                  className={`num is-sortable ${getClassNamesFor("minPurchase")}`}
                  aria-sort={sortAria("minPurchase")}
                >
                  Min Purchase
                  <span className="adm-sort-icon">
                    {sortArrow("minPurchase")}
                  </span>
                </th>
                <th
                  onClick={() => requestSort("status")}
                  className={`is-sortable ${getClassNamesFor("status")}`}
                  aria-sort={sortAria("status")}
                >
                  Status
                  <span className="adm-sort-icon">{sortArrow("status")}</span>
                </th>
                <th
                  onClick={() => requestSort("usageCount")}
                  className={`is-sortable ${getClassNamesFor("usageCount")}`}
                  aria-sort={sortAria("usageCount")}
                >
                  Usage
                  <span className="adm-sort-icon">
                    {sortArrow("usageCount")}
                  </span>
                </th>
                <th className="center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCoupons.length > 0 ? (
                filteredCoupons.map((coupon) => {
                  // usageCount is optional in older records, so fall back to 0
                  // rather than rendering NaN in the progress bar.
                  const usageCount = Number(coupon.usageCount || 0);
                  const usageLimit = Number(coupon.usageLimit || 0);
                  const usageRatio =
                    usageLimit > 0
                      ? Math.min(100, Math.round((usageCount / usageLimit) * 100))
                      : 0;

                  return (
                    <tr key={coupon._id}>
                      <td>
                        <span className="coupon-code">{coupon.code}</span>
                      </td>
                      <td>{coupon.type}</td>
                      <td className="num">
                        {coupon.type === "Percentage"
                          ? `${coupon.value}%`
                          : `₹${coupon.value}`}
                      </td>
                      <td className="num">
                        {coupon.minPurchase > 0
                          ? `₹${coupon.minPurchase}`
                          : "None"}
                      </td>
                      <td>
                        <span
                          className={`adm-badge adm-badge--${
                            COUPON_TONE[coupon.status] || "placed"
                          }`}
                        >
                          {coupon.status}
                        </span>
                      </td>
                      <td>
                        <div className="usage-info">
                          <div className="usage-text">
                            {usageCount} of {usageLimit} used
                          </div>
                          <div
                            className="usage-bar"
                            role="progressbar"
                            aria-valuenow={usageRatio}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${coupon.code} usage`}
                          >
                            <div
                              className="usage-progress"
                              style={{ width: `${usageRatio}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="adm-icon-btn adm-icon-btn--primary"
                            title={`Edit ${coupon.code}`}
                            aria-label={`Edit coupon ${coupon.code}`}
                            onClick={() => openEditModal(coupon)}
                          >
                            <FiEdit2 />
                          </button>
                          <button
                            type="button"
                            className="adm-icon-btn adm-icon-btn--danger"
                            title={`Delete ${coupon.code}`}
                            aria-label={`Delete coupon ${coupon.code}`}
                            onClick={() => handleDelete(coupon)}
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
                  <td colSpan="7" className="adm-empty">
                    <p className="adm-empty-title">
                      {coupons?.length === 0
                        ? "No coupons yet"
                        : "No matching coupons"}
                    </p>
                    <p className="adm-empty-body">
                      {coupons?.length === 0
                        ? "Create a coupon to run a promotion."
                        : "Try clearing the filters or search box."}
                    </p>
                    {coupons?.length === 0 && (
                      <button
                        type="button"
                        className="adm-btn adm-btn--primary adm-btn--sm"
                        onClick={openAddModal}
                      >
                        <FiPlus />
                        Add New Coupon
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Coupon Modal */}
      {modalOpen && (
        <CouponModal
          coupon={editingCoupon}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveCoupon}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <DeleteCouponConfirmation
          coupon={{
            name: `Coupon: ${selectedCoupon.code}`,
            id: selectedCoupon._id,
          }}
          onCancel={() => setDeleteModalOpen(false)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
};

export default CouponManagement;
