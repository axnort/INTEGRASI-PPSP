import React from "react";

function NavbarMenu({ tabs, activeTab, onTabChange }) {
  return (
    <div 
      className="d-flex border-bottom-0 flex-nowrap" 
      style={{ 
        margin: "-6px -12px", 
        paddingLeft: "4px",
        gap: "4px" 
      }}
    >
      {tabs.map((tab, index) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={`${tab.id}-${index}`}
            onClick={() => onTabChange(tab.id)}
            className={`btn py-2 px-3 fw-bold border-0 position-relative ${
              isActive ? "text-primary active" : "text-secondary"
            }`}
            style={{
              background: "transparent",
              borderRadius: 0,
              fontSize: "14px",
              whiteSpace: "nowrap",
              cursor: "pointer",
              transition: "color 0.15s ease-in-out",
            }}
          >
            {tab.label}
            {isActive && (
              <span
                style={{
                  position: "absolute",
                  bottom: "0",
                  left: "12px",
                  right: "12px",
                  height: "3px",
                  backgroundColor: "#0d6efd", // Bootstrap primary blue
                  borderRadius: "2px 2px 0 0",
                }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export default NavbarMenu;

