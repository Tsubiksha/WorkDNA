export const roleOptions = [
  { value: "admin", label: "Admin" },
  { value: "manager", label: "Manager" },
  { value: "employee", label: "Employee" },
];

export const publicRoleOptions = [
  { value: "manager", label: "Manager" },
  { value: "employee", label: "Employee" },
];

export const roleLabel = (role) => roleOptions.find((option) => option.value === role)?.label || role || "Employee";

export const dashboardPath = (role) => {
  if (role === "admin") return "/admin";
  if (role === "manager") return "/manager";
  return "/employee";
};
