import { useState } from "react";

import MainLayout from "./components/Mainlayout";

import RequestsApprovals from "./pages/RequestsApprovals";
import Disbursements from "./pages/Disbursements";
import Dashboard from "./pages/Dashboards";
import Organization from "./pages/Organizations";
import MembershipFees from "./pages/MembershipFees";
import BudgetManagement from "./pages/BudgetManagement";
import Liquidation from "./pages/Liquidation";
import IncomeExpenses from "./pages/IncomeExpenses";
import Reports from "./pages/Report";
import Settings from "./pages/Settings/settings";
import Calendar from "./pages/Monitoring/calendar";
import AuditTrail from "./pages/Reports/audittrail";
import Login from "./pages/login";

import "./styles/dashboard.css";

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem("isLoggedIn") === "true";
  });

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem("plmun_current_user");
    return saved ? JSON.parse(saved) : null;
  });

  const [page, setPage] = useState("Dashboard");

  const pages = {
    "Requests & Approvals": RequestsApprovals,
    "Requests and Approvals": RequestsApprovals,
    "Budget Requests": RequestsApprovals,
    "Disbursement": Disbursements,
    "Disbursements": Disbursements,
    "Dashboard": Dashboard,
    "Organization": Organization,
    "Organizations": Organization,
    "Membership Fees": MembershipFees,
    "Budget Management": BudgetManagement,
    "Liquidation": Liquidation,
    "Income & Expenses": IncomeExpenses,
    "Reports": Reports,
    "Settings": Settings,
    "Calendar": Calendar,
    "Audit Trail": AuditTrail,
  };

  const handleLoginSuccess = (account) => {
    localStorage.setItem("isLoggedIn", "true");
    if (account) {
      localStorage.setItem("plmun_current_user", JSON.stringify(account));
      setCurrentUser(account);
    }
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("plmun_current_user");
    setCurrentUser(null);
    setIsLoggedIn(false);
  };

  if (!isLoggedIn || !currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const ActivePage = pages[page];

  return (
    <MainLayout
      activePage={page}
      onPageChange={setPage}
      onLogout={handleLogout}
      currentUser={currentUser}
    >
      {ActivePage ? (
        <ActivePage currentUser={currentUser} />
      ) : (
        <div className="page-placeholder">
          <h1>{page}</h1>
          <p>
            The {page} module is currently under
            development.
          </p>
        </div>
      )}
    </MainLayout>
  );
}