import { useMemo, useCallback } from "react";
import { useAuth } from "../context/AuthContext";

const getMenuName = (menu) => {
    if (typeof menu === "string") return menu;

    return menu?.nama_menu
        ?? menu?.NAMA_MENU
        ?? menu?.namaMenu
        ?? menu?.name
        ?? "";
};

const toMenuNames = (menus) => {
    if (!Array.isArray(menus)) return [];
    return menus.map(getMenuName).filter(Boolean);
};

export const collectMenuNames = (user, activeRole = null) => {
    const roleMenus = Array.isArray(user?.jabatan_roles)
        ? user.jabatan_roles.flatMap((role) => toMenuNames(role?.menus))
        : [];

    return Array.from(new Set([
        ...toMenuNames(user?.menus),
        ...toMenuNames(activeRole?.menus),
        ...toMenuNames(user?.jabatan_aktif?.menus),
        ...roleMenus,
    ]));
};

export const useMenuAccess = () => {
    const { user, activeRole } = useAuth();
    const userMenus = useMemo(
        () => collectMenuNames(user, activeRole),
        [user, activeRole],
    );

    const hasMenuAccess = useCallback(
        (...menuNames) => menuNames.some((menuName) => userMenus.includes(menuName)),
        [userMenus],
    );
    
    return {userMenus , hasMenuAccess};
};
