export const ROLES = Object.freeze({
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  EMPLOYEE: "EMPLOYEE",
});

export const LEGACY_ROLE_ALIASES = Object.freeze({
  USER: ROLES.EMPLOYEE,
  MODERATEUR: ROLES.MANAGER,
  MODERATOR: ROLES.MANAGER,
  SUPERADMIN: ROLES.ADMIN,
});

export const ROLE_LABELS = Object.freeze({
  [ROLES.ADMIN]: "Administrator",
  [ROLES.MANAGER]: "Manager",
  [ROLES.EMPLOYEE]: "Employee",
});
