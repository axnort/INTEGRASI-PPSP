import { useAuth } from "../context/AuthContext.jsx";
import { Navigate } from "react-router";
import Forbidden from "../page/errors/Forbidden.jsx";

const Authorize = ({ menu, children }) => {
    const { user } = useAuth();

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const userJabatanNames = Array.isArray(user.jabatan) ? user.jabatan.map((jabatan) => jabatan.deskripsi_jabatan) : [];
    // const isSuperAdmin = userJabatanNames.includes("Super Admin");

    // if (isSuperAdmin) {
    //     return children;
    // }

    const allowedMenus = Array.isArray(menu) ? menu : [menu];

    console.log("Allowed Menus:", allowedMenus);
    
    const userMenus = Array.isArray(user.menus) ? user.menus.map(m => m.nama_menu) : [];
    
    const hasAccess = allowedMenus.some(m => userMenus.includes(m));

    if (!hasAccess) {
        return <Forbidden />;
    }

    return children;
};

export default Authorize;
