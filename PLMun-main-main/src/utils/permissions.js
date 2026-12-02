export const ROLES = {
  ORG_PRESIDENT: "Org President",
  BUSINESS_MANAGER: "Business Manager",
  TREASURER: "Treasurer",
  ADVISER: "Adviser",
  UPSO: "UPSO",
  OSA: "OSA",
  VPSLD: "VPSLD",
  UBC: "UBC",
};

// University-wide offices see all organizations; Org roles only see their own orgCode
export const UNIVERSITY_WIDE_ROLES = [
  ROLES.UPSO,
  ROLES.OSA,
  ROLES.VPSLD,
  ROLES.UBC,
];

export const isUniversityWide = (role) => UNIVERSITY_WIDE_ROLES.includes(role);

// Filters records so Org roles only see their assigned organization
export const filterByUserScope = (items, user, codeField = "orgCode") => {
  if (!user || isUniversityWide(user.role)) return items;
  return items.filter(
    (item) =>
      (item[codeField] || item.code || "").toUpperCase() ===
      (user.orgCode || "").toUpperCase()
  );
};

// Demo accounts for testing & capstone defense (Org-scoped vs University-wide)
export const DEMO_ACCOUNTS = [
  {
    id: "acc-1",
    name: "Juan Dela Cruz",
    email: "president.its@plmun.edu.ph",
    password: "123",
    role: ROLES.ORG_PRESIDENT,
    orgCode: "ITS",
  },
  {
    id: "acc-2",
    name: "Mark Reyes",
    email: "bm.its@plmun.edu.ph",
    password: "123",
    role: ROLES.BUSINESS_MANAGER,
    orgCode: "ITS",
  },
  {
    id: "acc-3",
    name: "Maria Santos",
    email: "treasurer.its@plmun.edu.ph",
    password: "123",
    role: ROLES.TREASURER,
    orgCode: "ITS",
  },
  {
    id: "acc-4",
    name: "Prof. Elena Cruz",
    email: "adviser.its@plmun.edu.ph",
    password: "123",
    role: ROLES.ADVISER,
    orgCode: "ITS",
  },
  {
    id: "acc-5",
    name: "UPSO Officer",
    email: "upso@plmun.edu.ph",
    password: "123",
    role: ROLES.UPSO,
    orgCode: "ALL",
  },
  {
    id: "acc-6",
    name: "OSA Director",
    email: "osa@plmun.edu.ph",
    password: "123",
    role: ROLES.OSA,
    orgCode: "ALL",
  },
  {
    id: "acc-7",
    name: "VPSLD Office",
    email: "vpsld@plmun.edu.ph",
    password: "123",
    role: ROLES.VPSLD,
    orgCode: "ALL",
  },
  {
    id: "acc-8",
    name: "UBC Cashier",
    email: "ubc@plmun.edu.ph",
    password: "123",
    role: ROLES.UBC,
    orgCode: "ALL",
  },
];

export const PERMISSIONS = {
  // Calendar of Activities: Org President & Business Manager only
  canPrepareCalendar: (role) =>
    [ROLES.ORG_PRESIDENT, ROLES.BUSINESS_MANAGER].includes(role),

  // Budget Preparation: Org President & Treasurer only
  canPrepareBudget: (role) =>
    [ROLES.ORG_PRESIDENT, ROLES.TREASURER].includes(role),

  // Budget Certification: Treasurer only
  canCertifyBudget: (role) => role === ROLES.TREASURER,

  // Budget Allocation Approval: Org President only (for their own org)
  canApproveBudgetAllocation: (role) => role === ROLES.ORG_PRESIDENT,

  // Budget Requests: Business Manager only
  canCreateBudgetRequest: (role) => role === ROLES.BUSINESS_MANAGER,

  // Budget Request Approval Chain: Adviser -> UPSO -> OSA -> VPSLD
  canApproveBudgetRequest: (role) =>
    [ROLES.ADVISER, ROLES.UPSO, ROLES.OSA, ROLES.VPSLD].includes(role),

  // Fund Withdrawal (Disbursements): UBC only
  canWithdrawFunds: (role) => role === ROLES.UBC,

  // Remittance (Membership Fees): UBC only
  canRecordRemittance: (role) => role === ROLES.UBC,

  // Liquidation (with O.R. Date): Treasurer only
  canManageLiquidation: (role) => role === ROLES.TREASURER,

  // Organizations Registry: ONLY UPSO and OSA can add/edit/delete organizations
  canManageOrganizations: (role) =>
    [ROLES.UPSO, ROLES.OSA].includes(role),
};