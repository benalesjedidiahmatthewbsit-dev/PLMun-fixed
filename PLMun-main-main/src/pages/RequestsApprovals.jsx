import React, { useState, useEffect } from "react";
import {
  FileText,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Lock,
  Send,
  ArrowRight,
} from "lucide-react";
import "../styles/requestsApprovals.css";
import {
  ROLES,
  PERMISSIONS,
  filterByUserScope,
  isUniversityWide,
} from "../utils/permissions";

const REQUEST_STORAGE_KEY = "plmun_budget_requests";
const ORG_STORAGE_KEY = "plmun_membership_fees";

const APPROVAL_STAGES = [
  { role: ROLES.ADVISER, status: "Pending Adviser", label: "1. Adviser" },
  { role: ROLES.UPSO, status: "Pending UPSO", label: "2. UPSO" },
  { role: ROLES.OSA, status: "Pending OSA", label: "3. OSA" },
  { role: ROLES.VPSLD, status: "Pending VPSLD", label: "4. VPSLD" },
];

export default function RequestsApprovals({ currentUser }) {
  const user =
    currentUser ||
    JSON.parse(localStorage.getItem("plmun_current_user") || "null");

  const canCreate = PERMISSIONS.canCreateBudgetRequest(user?.role);
  const universityWide = isUniversityWide(user?.role);

  const [requests, setRequests] = useState(() => {
    const saved = localStorage.getItem(REQUEST_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  const [organizations] = useState(() => {
    const saved = localStorage.getItem(ORG_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  const [isAdding, setIsAdding] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [formData, setFormData] = useState({
    title: "",
    category: "Event / Activity",
    amount: "",
    activityDate: new Date().toISOString().split("T")[0],
    purpose: "",
  });

  useEffect(() => {
    localStorage.setItem(REQUEST_STORAGE_KEY, JSON.stringify(requests));
  }, [requests]);

  // Business Manager submits a new Budget Request for their own organization
  const handleCreateRequest = (e) => {
    e.preventDefault();
    if (!canCreate || !formData.title.trim() || !formData.amount) return;

    const userOrgCode = (user?.orgCode || "ITS").toUpperCase();
    const matchedOrg = organizations.find(
      (o) => (o.code || "").toUpperCase() === userOrgCode
    );

    const newRequest = {
      id: `req-${Date.now()}`,
      orgCode: userOrgCode,
      orgName: matchedOrg?.name || userOrgCode,
      title: formData.title.trim(),
      category: formData.category,
      amount: parseFloat(formData.amount) || 0,
      activityDate: formData.activityDate,
      purpose: formData.purpose.trim(),
      requestedBy: user?.name || "Business Manager",
      dateSubmitted: new Date().toISOString().split("T")[0],
      status: "Pending Adviser",
      approvals: {
        adviser: null,
        upso: null,
        osa: null,
        vpsld: null,
      },
      remarks: "",
    };

    setRequests((prev) => [newRequest, ...prev]);
    setFormData({
      title: "",
      category: "Event / Activity",
      amount: "",
      activityDate: new Date().toISOString().split("T")[0],
      purpose: "",
    });
    setIsAdding(false);
  };

  // Check if the logged-in user is the active approver for a specific request
  const canActOnRequest = (req) => {
    if (!user) return false;
    if (req.status === "Pending Adviser" && user.role === ROLES.ADVISER) return true;
    if (req.status === "Pending UPSO" && user.role === ROLES.UPSO) return true;
    if (req.status === "Pending OSA" && user.role === ROLES.OSA) return true;
    if (req.status === "Pending VPSLD" && user.role === ROLES.VPSLD) return true;
    return false;
  };

  // Advance request to next approval stage (Adviser -> UPSO -> OSA -> VPSLD -> Approved by VPSLD)
  const handleApproveStage = (req) => {
    if (!canActOnRequest(req)) return;
    const today = new Date().toISOString().split("T")[0];

    setRequests((prev) =>
      prev.map((item) => {
        if (item.id !== req.id) return item;

        if (item.status === "Pending Adviser") {
          return {
            ...item,
            status: "Pending UPSO",
            approvals: { ...item.approvals, adviser: `${user.name} (${today})` },
          };
        }
        if (item.status === "Pending UPSO") {
          return {
            ...item,
            status: "Pending OSA",
            approvals: { ...item.approvals, upso: `${user.name} (${today})` },
          };
        }
        if (item.status === "Pending OSA") {
          return {
            ...item,
            status: "Pending VPSLD",
            approvals: { ...item.approvals, osa: `${user.name} (${today})` },
          };
        }
        if (item.status === "Pending VPSLD") {
          return {
            ...item,
            status: "Approved by VPSLD",
            approvals: { ...item.approvals, vpsld: `${user.name} (${today})` },
          };
        }
        return item;
      })
    );
  };

  // Return / Reject a request at the current approval stage
  const handleReturnRequest = (req) => {
    if (!canActOnRequest(req)) return;
    const reason = window.prompt("Enter reason for returning this budget request:");
    if (reason === null) return;

    setRequests((prev) =>
      prev.map((item) =>
        item.id === req.id
          ? {
              ...item,
              status: `Returned by ${user.role}`,
              remarks: reason.trim() || "Needs revision",
            }
          : item
      )
    );
  };

  // Business Manager can resubmit a returned request back to Adviser
  const handleResubmit = (req) => {
    if (!canCreate) return;
    setRequests((prev) =>
      prev.map((item) =>
        item.id === req.id
          ? {
              ...item,
              status: "Pending Adviser",
              remarks: "",
            }
          : item
      )
    );
  };

  // Scope visible requests by role (Org-level vs University-Wide)
  const scopedRequests = filterByUserScope(requests, user, "orgCode");

  const pendingForMyAction = scopedRequests.filter((r) => canActOnRequest(r)).length;
  const inProgressCount = scopedRequests.filter((r) =>
    r.status.startsWith("Pending")
  ).length;
  const approvedCount = scopedRequests.filter(
    (r) => r.status === "Approved by VPSLD" || r.status === "Disbursed"
  ).length;
  const totalApprovedAmount = scopedRequests
    .filter((r) => r.status === "Approved by VPSLD" || r.status === "Disbursed")
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

  const filteredRequests = scopedRequests.filter((req) => {
    const matchesSearch =
      (req.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (req.orgCode || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (req.requestedBy || "").toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === "All" ||
      (statusFilter === "My Action" && canActOnRequest(req)) ||
      (statusFilter === "Pending" && req.status.startsWith("Pending")) ||
      (statusFilter === "Approved" &&
        (req.status === "Approved by VPSLD" || req.status === "Disbursed")) ||
      (statusFilter === "Returned" && req.status.startsWith("Returned"));

    return matchesSearch && matchesStatus;
  });

  const formatPHP = (num) =>
    `₱${Number(num).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const renderChainBadge = (req, stageIndex, stage) => {
    const stageKeys = ["adviser", "upso", "osa", "vpsld"];
    const isDone = Boolean(req.approvals?.[stageKeys[stageIndex]]);
    const isCurrent = req.status === stage.status;
    const isReturned = req.status === `Returned by ${stage.role}`;

    let cls = "req-step";
    if (isDone) cls += " done";
    else if (isReturned) cls += " returned";
    else if (isCurrent) cls += " current";

    return (
      <span key={stage.role} className={cls}>
        {stage.label}
      </span>
    );
  };

  return (
    <div className="req-container">
      {/* Header */}
      <div className="req-header">
        <div>
          <h1>Budget Requests & Approvals</h1>
          <p>
            {canCreate
              ? `Submit and track budget requests for ${user?.orgCode || "your organization"}`
              : universityWide
              ? "University-wide multi-stage budget request review (Adviser → UPSO → OSA → VPSLD)"
              : `Viewing budget requests for ${user?.orgCode || "your organization"}`}
          </p>
        </div>

        <div>
          {canCreate ? (
            <button
              type="button"
              className="req-primary-btn"
              onClick={() => setIsAdding((prev) => !prev)}
            >
              <Plus size={16} /> {isAdding ? "Close Form" : "New Budget Request"}
            </button>
          ) : (
            <span className="req-readonly-pill">
              <Lock size={14} /> Submission: Business Manager Only ({user?.role})
            </span>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="req-kpi-grid">
        <div className="req-kpi-card">
          <div className="req-kpi-top">
            <span>Awaiting Your Approval</span>
            <Clock size={20} color="#d97706" />
          </div>
          <h2>{pendingForMyAction}</h2>
          <small>Actionable items for {user?.role}</small>
        </div>

        <div className="req-kpi-card">
          <div className="req-kpi-top">
            <span>In Approval Chain</span>
            <FileText size={20} color="#2563eb" />
          </div>
          <h2>{inProgressCount}</h2>
          <small>Adviser → UPSO → OSA → VPSLD</small>
        </div>

        <div className="req-kpi-card">
          <div className="req-kpi-top">
            <span>VPSLD Approved / Released</span>
            <CheckCircle2 size={20} className="text-green" />
          </div>
          <h2 className="text-green">{approvedCount}</h2>
          <small>Forwarded to UBC Disbursements</small>
        </div>

        <div className="req-kpi-card">
          <div className="req-kpi-top">
            <span>Total Approved Budget</span>
            <CheckCircle2 size={20} color="#7c3aed" />
          </div>
          <h2>{formatPHP(totalApprovedAmount)}</h2>
          <small>Cleared for fund withdrawal</small>
        </div>
      </div>

      {/* Business Manager Request Form */}
      {canCreate && isAdding && (
        <div className="req-panel">
          <h3>Submit Budget Request ({user?.orgCode})</h3>
          <form className="req-form" onSubmit={handleCreateRequest}>
            <div className="req-field">
              <label>Activity / Request Title *</label>
              <input
                type="text"
                placeholder="e.g., CITCS General Assembly 2026"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                required
              />
            </div>

            <div className="req-field">
              <label>Expense Category</label>
              <select
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value })
                }
              >
                <option value="Event / Activity">Event / Activity</option>
                <option value="Seminar / Workshop">Seminar / Workshop</option>
                <option value="Office & Supplies">Office & Supplies</option>
                <option value="Competition / Representation">
                  Competition / Representation
                </option>
                <option value="Outreach Program">Outreach Program</option>
              </select>
            </div>

            <div className="req-field">
              <label>Requested Amount (₱) *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                placeholder="e.g., 8500"
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: e.target.value })
                }
                required
              />
            </div>

            <div className="req-field">
              <label>Target Activity Date *</label>
              <input
                type="date"
                value={formData.activityDate}
                onChange={(e) =>
                  setFormData({ ...formData, activityDate: e.target.value })
                }
                required
              />
            </div>

            <div className="req-field full">
              <label>Justification / Breakdown *</label>
              <textarea
                rows={2}
                placeholder="Briefly state the purpose and budget breakdown..."
                value={formData.purpose}
                onChange={(e) =>
                  setFormData({ ...formData, purpose: e.target.value })
                }
                required
              />
            </div>

            <button type="submit" className="req-submit-btn">
              <Send size={16} /> Submit to Adviser
            </button>
          </form>
        </div>
      )}

      {/* Requests & Approval Chain Table */}
      <div className="req-panel">
        <div className="req-toolbar">
          <div className="req-search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search activity title, organization, or requester..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="req-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Requests</option>
            <option value="My Action">Awaiting My Approval</option>
            <option value="Pending">In Progress</option>
            <option value="Approved">VPSLD Approved / Disbursed</option>
            <option value="Returned">Returned</option>
          </select>
        </div>

        <div className="req-table-wrapper">
          <table className="req-table">
            <thead>
              <tr>
                <th>Org</th>
                <th>Activity & Details</th>
                <th>Amount</th>
                <th>Approval Chain</th>
                <th>Current Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="req-empty-row">
                    No budget requests found.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => {
                  const actionable = canActOnRequest(req);
                  const isReturned = req.status.startsWith("Returned");
                  const isApproved = req.status === "Approved by VPSLD";
                  const isDisbursed = req.status === "Disbursed";

                  let pillClass = "pending";
                  if (isApproved) pillClass = "approved";
                  else if (isDisbursed) pillClass = "disbursed";
                  else if (isReturned) pillClass = "returned";

                  return (
                    <tr key={req.id}>
                      <td>
                        <span className="req-org-badge">{req.orgCode}</span>
                      </td>
                      <td>
                        <div className="font-semibold">{req.title}</div>
                        <div className="text-muted">
                          {req.category} • Date: {req.activityDate} • By:{" "}
                          {req.requestedBy}
                        </div>
                        {req.purpose && (
                          <div className="text-muted">{req.purpose}</div>
                        )}
                        {req.remarks && (
                          <div style={{ color: "#b91c1c", fontSize: "0.78rem", marginTop: "2px" }}>
                            <strong>Remarks:</strong> {req.remarks}
                          </div>
                        )}
                      </td>
                      <td className="font-semibold">{formatPHP(req.amount)}</td>
                      <td>
                        <div className="req-chain">
                          {APPROVAL_STAGES.map((stage, idx) => (
                            <React.Fragment key={stage.role}>
                              {renderChainBadge(req, idx, stage)}
                              {idx < APPROVAL_STAGES.length - 1 && (
                                <ArrowRight size={12} color="#9ca3af" />
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span className={`req-status-pill ${pillClass}`}>
                          {req.status}
                        </span>
                      </td>
                      <td>
                        <div className="req-actions">
                          {actionable && (
                            <>
                              <button
                                type="button"
                                className="req-approve-btn"
                                onClick={() => handleApproveStage(req)}
                              >
                                <CheckCircle2 size={14} /> Approve
                              </button>
                              <button
                                type="button"
                                className="req-return-btn"
                                onClick={() => handleReturnRequest(req)}
                              >
                                <XCircle size={14} /> Return
                              </button>
                            </>
                          )}

                          {canCreate && isReturned && (
                            <button
                              type="button"
                              className="req-approve-btn"
                              onClick={() => handleResubmit(req)}
                            >
                              <Send size={14} /> Resubmit
                            </button>
                          )}

                          {!actionable && !(canCreate && isReturned) && (
                            <span className="text-muted">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}