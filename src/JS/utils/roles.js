import { LEGACY_ROLE_ALIASES, ROLES } from "../constants/roles";

export const normalizeRoleValue = (value) => {
  if (!value) return null;
  const safeValue = String(value).trim().toUpperCase();
  return LEGACY_ROLE_ALIASES[safeValue] || safeValue;
};

export const normalizeRole = (role) => {
  if (!role) return null;
  const normalizedTitre = normalizeRoleValue(role.titre || role.name || role.code);
  if (!normalizedTitre) return role;
  return { ...role, titre: normalizedTitre };
};

export const getUserRole = (user) => {
  if (!user) return null;
  if (user.role) {
    const normalized = normalizeRole(user.role);
    return normalized?.titre || null;
  }
  return normalizeRoleValue(user.roleTitre);
};

export const getRoleLevel = (user) => {
  if (!user) return null;
  if (user.role && typeof user.role.level === "number") {
    return user.role.level;
  }
  return null;
};

export const hasRole = (user, ...roles) => {
  const normalizedRoles = roles.map(normalizeRoleValue);
  const targetRole = getUserRole(user);
  if (!targetRole) return false;
  return normalizedRoles.includes(targetRole);
};

export const isAdmin = (user) => {
  const level = getRoleLevel(user);
  if (typeof level === "number") {
    return level === 1;
  }
  return hasRole(user, ROLES.ADMIN);
};
export const isManager = (user) => hasRole(user, ROLES.MANAGER);
export const isEmployee = (user) => hasRole(user, ROLES.EMPLOYEE);
