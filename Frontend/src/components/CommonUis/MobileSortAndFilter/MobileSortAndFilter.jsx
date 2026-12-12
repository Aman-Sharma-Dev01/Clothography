import { useContext, useEffect, useRef, useState } from "react";
import { FiSliders, FiChevronDown, FiX } from "react-icons/fi";
import DesktopSideFilter from "../DesktopSideFilter/DesktopSideFilter";
import { StoreContext } from "../../Context/StoreContext";
import "./MobileSortAndFilter.css";

export default function MobileSortAndFilter() {
  const { getActiveFiltersCount, sortBy, setSortBy, sortOptions } = useContext(StoreContext);
  const [panel, setPanel] = useState("");
  const dialog = useRef(null);
  const count = getActiveFiltersCount();

  useEffect(() => {
    if (!panel) return;
    const sheet = dialog.current;
    sheet.showModal();
    const desktop = window.matchMedia("(min-width: 992px)");
    const closeOnDesktop = () => { if (desktop.matches) sheet.close(); };
    desktop.addEventListener("change", closeOnDesktop);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      document.body.style.overflow = overflow;
    };
  }, [panel]);

  return (
    <div className="catalog-mobile">
      <div className="catalog-mobile-bar">
        <button onClick={() => setPanel("Filters")}><FiSliders />Filter {count > 0 && <span>({count})</span>}</button>
        <button onClick={() => setPanel("Sort by")}><FiChevronDown />Sort</button>
      </div>
      {panel && <dialog className="catalog-sheet" ref={dialog} aria-labelledby="catalog-panel-title"
        onClose={() => setPanel("")} onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }}>
        <div className="catalog-sheet-body">
          <header><h2 id="catalog-panel-title">{panel}</h2>
            <button aria-label="Close panel" onClick={() => dialog.current.close()}><FiX /></button></header>
          {panel === "Filters" ? <>
            <DesktopSideFilter sheet />
            <button className="catalog-sheet-done" onClick={() => dialog.current.close()}>Show results</button>
          </> : sortOptions.map(({ id, name }) => (
            <label className="catalog-sheet-option" key={id}>
              <input type="radio" name="catalog-sort" checked={sortBy === id}
                onChange={() => setSortBy(id)} onClick={() => dialog.current.close()} />{name}
            </label>
          ))}
        </div>
      </dialog>}
    </div>
  );
}
