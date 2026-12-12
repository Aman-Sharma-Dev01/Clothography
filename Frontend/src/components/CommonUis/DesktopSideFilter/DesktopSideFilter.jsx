import { useContext } from "react";
import { FaChevronDown, FaChevronUp } from "react-icons/fa";
import { StoreContext } from "../../Context/StoreContext";
import "./DesktopSideFilter.css";

export default function DesktopSideFilter({ sheet = false }) {
  const { filters, openFilters, handleFilterChange, toggleFilterDropdown,
    getActiveFiltersCount, clearAllFilters, priceRanges, colors, sizes } = useContext(StoreContext);
  const groups = [
    { key: "priceRange", section: "price", title: "Price", options: priceRanges },
    { key: "color", section: "color", title: "Color", options: colors },
    { key: "size", section: "size", title: "Size", options: sizes },
  ];
  const count = getActiveFiltersCount();
  return (
    <div className="filter-sidebar">
      {!sheet && <div className="filter-header"><h3>Filters {count > 0 && <span>({count})</span>}</h3></div>}
      {groups.map(({ key, section, title, options }) => (
        <div className="filter-section" key={key}>
          <button type="button" className="filter-dropdown-header" aria-expanded={openFilters[section]}
            onClick={() => toggleFilterDropdown(section)}>
            <span>{title}</span>{openFilters[section] ? <FaChevronUp /> : <FaChevronDown />}
          </button>
          {openFilters[section] && <div className="filter-options-container open">
            <div className="filter-options">
              {options.map(({ id, name }) => (
                <label className="filter-option" key={id}>
                  <input type="checkbox" checked={filters[key] === id} onChange={() => handleFilterChange(key, id)} />
                  {key === "color" && id !== "none" && <span className="color-dot" style={{ backgroundColor: id }} />}
                  <span>{name}</span>
                </label>
              ))}
            </div>
          </div>}
        </div>
      ))}
      <button className="clear-all-btn" disabled={!count} onClick={clearAllFilters}>Clear all</button>
    </div>
  );
}
