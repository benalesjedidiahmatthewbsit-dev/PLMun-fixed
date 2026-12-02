import React, { useState, useEffect } from "react";
import {
  Banknote,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Trash2,
  Lock,
  Building2,
} from "lucide-react";
import "../styles/disbursements.css";
import {
  PERMISSIONS,
  filterByUserScope,
  isUniversityWide,
} from "../utils/permissions";

const DISBURSEMENT_KEY = "plmun_disbursements";
const ORG_STORAGE_KEY = "plmun_membership_fees";
const REQUEST_STORAGE_KEY = "plmun_budget_requests";

export default function Disbursements({ currentUser }) {
  const user =
    currentUser ||
    JSON.parse(localStorage.getItem("plmun_current_user") || "null");

  // Only UBC can record/release fund withdrawals
  const canWithdraw = PERMISSIONS.canWithdrawFunds(user?.role);
  const universityWide = isUniversityWide(user?.role);

  const [disbursements, setDisbursements] = useState(() => {
    const saved = localStorage.getItem(DISBURSEMENT_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  const [organizations] = useState(() => {
    const saved = localStorage.getItem(ORG_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  // Load any VPSLD-approved budget requests ready for UBC fund withdrawal
  const [approvedRequests, setApprovedRequests] = useState(() => {
    const saved = localStorage.getItem(REQUEST_STORAGE_KEY);
    const all = saved ? JSON.parse(saved) : [];
    return all.filter((req) => req.status === "Approved by VPSLD");
  });

  const [isAdding, setIsAdding] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [formData, setFormData] = useState({
    orgCode: organizations[0]?.code || "ITS",
    voucherNo: "",
    purpose: "",
    payee: "",
    amount: "",
    withdrawalDate: new Date().toISOString().split("T")[0],
    status: "Released",
  });

  useEffect(() => {
    localStorage.setItem(DISBURSEMENT_KEY, JSON.stringify(disbursements));
  }, [disbursements]);

  const handleRecordWithdrawal = (e) => {
    e.preventDefault();
    if (!canWithdraw || !formData.purpose.trim() || !formData.amount) return;

    const matchedOrg = organizations.find(
      (o) => o.code.toUpperCase() === formData.orgCode.toUpperCase()
    );

    const newRecord = {
      id: `disb-${Date.now()}`,
      voucherNo:
        formData.voucherNo.trim() ||
        `CV-${new Date().getFullYear()}-${String(disbursements.length + 1).padStart(3, "0")}`,
      orgCode: formData.orgCode.toUpperCase(),
      orgName: matchedOrg?.name || formData.orgCode.toUpperCase(),
      purpose: formData.purpose.trim(),
      payee: formData.payee.trim() || "Org Treasurer",
      amount: parseFloat(formData.amount) || 0,
      withdrawalDate: formData.withdrawalDate,
      status: formData.status,
      processedBy: user?.name || "UBC Cashier",
    };

    setDisbursements((prev) => [newRecord, ...prev]);
    setFormData({
      orgCode: organizations[0]?.code || "ITS",
      voucherNo: "",
      purpose: "",
      payee: "",
      amount: "",
      withdrawalDate: new Date().toISOString().split("T")[0],
      status: "Released",
    });
    setIsAdding(false);
  };

  // Release funds directly from a VPSLD-approved Budget Request
  const handleReleaseFromRequest = (req) => {
    if (!canWithdraw) return;

    const newRecord = {
      id: `disb-${Date.now()}`,
      voucherNo: `CV-${new Date().getFullYear()}-${String(disbursements.length + 1).padStart(3, "0")}`,
      orgCode: req.orgCode,
      orgName: req.orgName || req.orgCode,
      purpose: req.title || req.purpose,
      payee: req.requestedBy || "Org Treasurer",
      amount: Number(req.amount || 0),
      withdrawalDate: new Date().toISOString().split("T")[0],
      status: "Released",
      processedBy: user?.name || "UBC Cashier",
      requestId: req.id,
    };

    setDisbursements((prev) => [newRecord, ...prev]);

    // Mark the budget request as Disbursed in shared localStorage
    const savedReqs = JSON.parse(
      localStorage.getItem(REQUEST_STORAGE_KEY) || "[]"
    );
    const updatedReqs = savedReqs.map((r) =>
      r.id === req.id ? { ...r, status: "Disbursed" } : r
    );
    localStorage.setItem(REQUEST_STORAGE_KEY, JSON.stringify(updatedReqs));
    setApprovedRequests(
      updatedReqs.filter((r) => r.status === "Approved by VPSLD")
    );
  };

  const handleMarkReleased = (id) => {
    if (!canWithdraw) return;
    setDisbursements((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              status: "Released",
              withdrawalDate: new Date().toISOString().split("T")[0],
            }
          : d
      )
    );
  };

  const handleDelete = (id) => {
    if (!canWithdraw) return;
    setDisbursements((prev) => prev.filter((d) => d.id !== id));
  };

  // Scope visible records by role (Org-level vs University-Wide)
  const scopedDisbursements = filterByUserScope(disbursements, user, "orgCode");
  const scopedApprovedReqs = filterByUserScope(approvedRequests, user, "orgCode");

  const totalReleased = scopedDisbursements
    .filter((d) => d.status === "Released")
    .reduce((sum, d) => sum + Number(d.amount || 0), 0);

  const totalPending = scopedDisbursements
    .filter((d) => d.status === "Pending Release")
    .reduce((sum, d) => sum + Number(d.amount || 0), 0);

  const filteredDisbursements = scopedDisbursements.filter((d) => {
    const matchesSearch =
      (d.voucherNo || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.orgCode || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.purpose || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.payee || "").toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "All" || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const formatPHP = (num) =>
    `₱${Number(num).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div className="disb-container">
      {/* Header */}
      <div className="disb-header">
        <div>
          <h1>Disbursements & Fund Withdrawals</h1>
          <p>
            {canWithdraw
              ? "UBC Cash Disbursement & Fund Release Management"
              : universityWide
              ? "University-wide fund withdrawal monitoring (Read-Only)"
              : `Viewing fund withdrawals for ${user?.orgCode || "your organization"} (Read-Only)`}
          </p>
        </div>

        <div className="disb-header-actions">
          {canWithdraw ? (
            <button
              type="button"
              className="disb-primary-btn"
              onClick={() => setIsAdding((prev) => !prev)}
            >
              <Plus size={16} />{" "}
              {isAdding ? "Close Form" : "Record Fund Withdrawal"}
            </button>
          ) : (
            <span className="disb-readonly-pill">
              <Lock size={14} /> UBC-Only Action ({user?.role})
            </span>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="disb-kpi-grid">
        <div className="disb-kpi-card">
          <div className="disb-kpi-top">
            <span>Total Funds Released</span>
            <Banknote size={20} className="text-green" />
          </div>
          <h2 className="text-green">{formatPHP(totalReleased)}</h2>
          <small>Completed UBC cash withdrawals</small>
        </div>

        <div className="disb-kpi-card">
          <div className="disb-kpi-top">
            <span>For Release (VPSLD Approved)</span>
            <CheckCircle2 size={20} color="#2563eb" />
          </div>
          <h2>{scopedApprovedReqs.length} Requests</h2>
          <small>Ready for UBC fund withdrawal</small>
        </div>

        <div className="disb-kpi-card">
          <div className="disb-kpi-top">
            <span>Pending Voucher Release</span>
            <Clock size={20} color="#d97706" />
          </div>
          <h2>{formatPHP(totalPending)}</h2>
          <small>Scheduled cash pickups</small>
        </div>

        <div className="disb-kpi-card">
          <div className="disb-kpi-top">
            <span>Total Vouchers</span>
            <Building2 size={20} color="#7c3aed" />
          </div>
          <h2>{scopedDisbursements.length}</h2>
          <small>Recorded disbursement entries</small>
        </div>
      </div>

      {/* Queue of VPSLD-Approved Budget Requests Ready for UBC Withdrawal */}
      {scopedApprovedReqs.length > 0 && (
        <div className="disb-panel">
          <h3>VPSLD-Approved Requests Ready for Fund Withdrawal</h3>
          <div className="disb-table-wrapper">
            <table className="disb-table">
              <thead>
                <tr>
                  <th>Organization</th>
                  <th>Activity / Purpose</th>
                  <th>Requested By</th>
                  <th>Approved Amount</th>
                  {canWithdraw && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {scopedApprovedReqs.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <span className="disb-org-badge">{req.orgCode}</span>
                    </td>
                    <td className="font-semibold">{req.title || req.purpose}</td>
                    <td>{req.requestedBy || "Business Manager"}</td>
                    <td className="font-semibold text-green">
                      {formatPHP(req.amount)}
                    </td>
                    {canWithdraw && (
                      <td>
                        <button
                          type="button"
                          className="disb-release-btn"
                          onClick={() => handleReleaseFromRequest(req)}
                        >
                          <CheckCircle2 size={14} /> Release Funds
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* UBC Fund Withdrawal Form */}
      {canWithdraw && isAdding && (
        <div className="disb-panel">
          <h3>Record New Fund Withdrawal (UBC)</h3>
          <form className="disb-form" onSubmit={handleRecordWithdrawal}>
            <div className="disb-field">
              <label>Organization *</label>
              {organizations.length > 0 ? (
                <select
                  value={formData.orgCode}
                  onChange={(e) =>
                    setFormData({ ...formData, orgCode: e.target.value })
                  }
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.code}>
                      {org.code} — {org.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="e.g., ITS"
                  value={formData.orgCode}
                  onChange={(e) =>
                    setFormData({ ...formData, orgCode: e.target.value })
                  }
                  required
                />
              )}
            </div>

            <div className="disb-field">
              <label>Voucher / Check No.</label>
              <input
                type="text"
                placeholder="Auto-generated if blank"
                value={formData.voucherNo}
                onChange={(e) =>
                  setFormData({ ...formData, voucherNo: e.target.value })
                }
              />
            </div>

            <div className="disb-field">
              <label>Activity / Withdrawal Purpose *</label>
              <input
                type="text"
                placeholder="e.g., IT Week Seminar Logistics"
                value={formData.purpose}
                onChange={(e) =>
                  setFormData({ ...formData, purpose: e.target.value })
                }
                required
              />
            </div>

            <div className="disb-field">
              <label>Payee / Claimed By *</label>
              <input
                type="text"
                placeholder="e.g., Maria Santos (Treasurer)"
                value={formData.payee}
                onChange={(e) =>
                  setFormData({ ...formData, payee: e.target.value })
                }
                required
              />
            </div>

            <div className="disb-field">
              <label>Amount Withdrawn (₱) *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                placeholder="e.g., 5000"
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: e.target.value })
                }
                required
              />
            </div>

            <div className="disb-field">
              <label>Withdrawal Date *</label>
              <input
                type="date"
                value={formData.withdrawalDate}
                onChange={(e) =>
                  setFormData({ ...formData, withdrawalDate: e.target.value })
                }
                required
              />
            </div>

            <div className="disb-field">
              <label>Release Status</label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
              >
                <option value="Released">Released</option>
                <option value="Pending Release">Pending Release</option>
              </select>
            </div>

            <button type="submit" className="disb-submit-btn">
              <CheckCircle2 size={16} /> Save Withdrawal
            </button>
          </form>
        </div>
      )}

      {/* Disbursements Ledger Table */}
      <div className="disb-panel">
        <div className="disb-toolbar">
          <div className="disb-search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search voucher no., organization, purpose, or payee..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="disb-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Released">Released</option>
            <option value="Pending Release">Pending Release</option>
          </select>
        </div>

        <div className="disb-table-wrapper">
          <table className="disb-table">
            <thead>
              <tr>
                <th>Voucher No.</th>
                <th>Org</th>
                <th>Purpose</th>
                <th>Payee</th>
                <th>Withdrawal Date</th>
                <th>Amount</th>
                <th>Status</th>
                {canWithdraw && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredDisbursements.length === 0 ? (
                <tr>
                  <td colSpan={canWithdraw ? 8 : 7} className="disb-empty-row">
                    No fund withdrawals recorded yet.
                  </td>
                </tr>
              ) : (
                filteredDisbursements.map((item) => (
                  <tr key={item.id}>
                    <td className="font-semibold">{item.voucherNo}</td>
                    <td>
                      <span className="disb-org-badge">{item.orgCode}</span>
                    </td>
                    <td>{item.purpose}</td>
                    <td>{item.payee}</td>
                    <td>{item.withdrawalDate}</td>
                    <td className="font-semibold">{formatPHP(item.amount)}</td>
                    <td>
                      <span
                        className={`disb-status-pill ${
                          item.status === "Released" ? "released" : "pending"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    {canWithdraw && (
                      <td className="disb-actions">
                        {item.status !== "Released" && (
                          <button
                            type="button"
                            className="disb-release-btn"
                            onClick={() => handleMarkReleased(item.id)}
                          >
                            Release
                          </button>
                        )}
                        <button
                          type="button"
                          className="disb-delete-btn"
                          onClick={() => handleDelete(item.id)}
                          title="Delete Entry"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}