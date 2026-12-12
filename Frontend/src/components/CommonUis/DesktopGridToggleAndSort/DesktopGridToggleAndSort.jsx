import { StoreContext } from "../../Context/StoreContext";
import { IoGridOutline, IoList } from "react-icons/io5";
import "./DesktopGridToggleAndSort.css";
import { useContext } from "react";

const DesktopGridToggleAndSort = () => {
  const { viewMode, setViewMode, setSortBy, sortOptions, sortBy } =
    useContext(StoreContext);

  return (
    <div className="grid-toggle-and-sort">
      <div className="view-toggle">
        <button
          className={`view-btn ${viewMode === "grid" ? "active" : ""}`}
          aria-label="Grid view" aria-pressed={viewMode === "grid"} onClick={() => setViewMode("grid")}
        >
          <IoGridOutline />
        </button>
        <button
          className={`view-btn ${viewMode === "list" ? "active" : ""}`}
          aria-label="List view" aria-pressed={viewMode === "list"} onClick={() => setViewMode("list")}
        >
          <IoList />
        </button>
      </div>
      <div className="sort-controls">
        <select className="sort-toggle" aria-label="Sort products" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          {sortOptions.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
        </select>
      </div>
    </div>
  );
};
export default DesktopGridToggleAndSort;
