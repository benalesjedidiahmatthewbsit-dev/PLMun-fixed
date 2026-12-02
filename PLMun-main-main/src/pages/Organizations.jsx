import React, { useState, useEffect } from "react";
import {
  Building2,
  Users,
  Wallet,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Search,
  ShieldCheck,
  RotateCcw,
  Lock,
} from "lucide-react";
import "../styles/organizations.css";
import { PERMISSIONS, filterByUserScope, isUniversityWide } from "../utils/permissions";

const STORAGE_KEY = "plmun_membership_fees";

export default function Organizations({ currentUser }) {
  const user =
    currentUser || JSON.parse(localStorage.getItem("plmun_current_user") || "null");

  // True ONLY for UPSO and OSA
  const canManage = PERMISSIONS.canManageOrganizations(user?.role);
  const universityWide = isUniversityWide(user?.role);

  const [organizations, setOrganizations] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Add Organization Form States
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    college: "College of Information Technology and Computer Studies (CITCS)",
    president: "",
    treasurer: "",
    adviser: "",
    targetAmount: "",
    status: "Accredited",
  });

  // Inline Edit States
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    code: "",
    college: "",
    president: "",
    treasurer: "",
    adviser: "",
    targetAmount: "",
    status: "Accredited",
  });

  // Sync automatically to shared localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(organizations));
  }, [organizations]);

  const handleCreateOrg = (e) => {
    e.preventDefault();
    if (!canManage || !formData.name.trim()) return;

    const generatedCode =
      formData.code.trim().toUpperCase() ||
      formData.name
        .trim()
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 6);

    const newOrg = {
      id: `org-${Date.now()}`,
      code: generatedCode,
      name: formData.name.trim(),
      college: formData.college.trim() || "University-Wide",
      president: formData.president.trim() || "TBD",
      treasurer: formData.treasurer.trim() || "TBD",
      adviser: formData.adviser.trim() || "TBD",
      targetAmount: parseFloat(formData.targetAmount) || 0,
      status: formData.status,
      remittances: [],
    };

    setOrganizations((prev) => [newOrg, ...prev]);
    setFormData({
      name: "",
      code: "",
      college: "College of Information Technology and Computer Studies (CITCS)",
      president: "",
      treasurer: "",
      adviser: "",
      targetAmount: "",
      status: "Accredited",
    });
    setIsAdding(false);
  };

  const startEditing = (org) => {
    if (!canManage) return;
    setEditingId(org.id);
    setEditForm({
      name: org.name || "",
      code: org.code || "",
      college: org.college || "University-Wide",
      president: org.president || "",
      treasurer: org.treasurer || "",
      adviser: org.adviser || "",
      targetAmount: org.targetAmount ?? 0,
      status: org.status || "Accredited",
    });
  };

  const saveEdit = (id) => {
    if (!canManage || !editForm.name.trim()) return;

    setOrganizations((prev) =>
      prev.map((org) =>
        org.id === id
          ? {
              ...org,
              name: editForm.name.trim(),
              code: editForm.code.trim().toUpperCase() || org.code,
              college: editForm.college.trim() || "University-Wide",
              president: editForm.president.trim() || "TBD",
              treasurer: editForm.treasurer.trim() || "TBD",
              adviser: editForm.adviser.trim() || "TBD",
              targetAmount: parseFloat(editForm.targetAmount) || 0,
              status: editForm.status,
            }
          : org
      )
    );
    setEditingId(null);
  };

  const handleDeleteOrg = (id) => {
    if (!canManage) return;
    setOrganizations((prev) => prev.filter((org) => org.id !== id));
  };

  const handleZeroOutAll = () => {
    if (!canManage) return;
    localStorage.removeItem(STORAGE_KEY);
    setOrganizations([]);
    setEditingId(null);
    setIsAdding(false);
  };

  // Scope visible organizations based on user's role (Org-level vs University-Wide)
  const scopedOrgs = filterByUserScope(organizations, user, "code");

  // Summary KPIs based on visible scope
  const totalOrgs = scopedOrgs.length;
  const accreditedCount = scopedOrgs.filter(
    (o) => (o.status || "Accredited") === "Accredited"
  ).length;
  const totalCombinedTarget = scopedOrgs.reduce(
    (sum, o) => sum + Number(o.targetAmount || 0),
    0
  );
  const totalCombinedCollected = scopedOrgs.reduce(
    (sum, o) =>
      sum + (o.remittances || []).reduce((s, r) => s + Number(r.amount || 0), 0),
    0
  );

  // Filtered list
  const filteredOrgs = scopedOrgs.filter((org) => {
    const matchesSearch =
      org.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (org.code || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (org.college || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (org.treasurer || "").toLowerCase().includes(searchQuery.toLowerCase());

    const currentStatus = org.status || "Accredited";
    const matchesStatus = statusFilter === "All" || currentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const formatPHP = (num) =>
    `₱${Number(num).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div className="org-container">
      {/* Header */}
      <div className="org-header">
        <div>
          <h1>Student Organizations Registry</h1>
          <p>
            {universityWide
              ? "University-wide directory of accredited PLMun student organizations"
              : `Viewing assigned organization profile (${user?.orgCode || "N/A"}) — Read-Only`}
          </p>
        </div>

        <div className="org-header-actions">
          {canManage ? (
            <>
              <button
                type="button"
                className="org-primary-btn"
                onClick={() => setIsAdding((prev) => !prev)}
              >
                <Plus size={16} /> {isAdding ? "Close Form" : "Register Organization"}
              </button>

              <button
                type="button"
                className="org-reset-btn"
                onClick={handleZeroOutAll}
                title="Clear all organizations"
              >
                <RotateCcw size={16} /> Zero Out All
              </button>
            </>
          ) : (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#f3f4f6",
                color: "#4b5563",
                padding: "8px 14px",
                borderRadius: "8px",
                fontSize: "0.82rem",
                fontWeight: 600,
              }}
            >
              <Lock size={14} /> View-Only ({user?.role || "Guest"})
            </span>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="org-kpi-grid">
        <div className="org-kpi-card">
          <div className="org-kpi-top">
            <span>{universityWide ? "Registered Organizations" : "Assigned Organization"}</span>
            <Building2 size={20} className="icon-blue" />
          </div>
          <h2>{totalOrgs}</h2>
          <small>Synced with Membership Fees</small>
        </div>

        <div className="org-kpi-card">
          <div className="org-kpi-top">
            <span>Accredited Status</span>
            <ShieldCheck size={20} className="icon-green" />
          </div>
          <h2 className="text-green">{accreditedCount} Accredited</h2>
          <small>{totalOrgs - accreditedCount} pending / probationary</small>
        </div>

        <div className="org-kpi-card">
          <div className="org-kpi-top">
            <span>Target Membership Fees</span>
            <Wallet size={20} className="icon-purple" />
          </div>
          <h2>{formatPHP(totalCombinedTarget)}</h2>
          <small>Expected collection target</small>
        </div>

        <div className="org-kpi-card">
          <div className="org-kpi-top">
            <span>Total Remitted Fees</span>
            <Users size={20} className="icon-amber" />
          </div>
          <h2 className="text-green">{formatPHP(totalCombinedCollected)}</h2>
          <small>Recorded by UBC</small>
        </div>
      </div>

      {/* Add Organization Form (UPSO & OSA Only) */}
      {canManage && isAdding && (
        <div className="org-panel org-add-panel">
          <h3>Register New Student Organization</h3>
          <form className="org-form" onSubmit={handleCreateOrg}>
            <div className="org-field">
              <label>Organization Name *</label>
              <input
                type="text"
                placeholder="e.g., Information Technology Society"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                autoFocus
              />
            </div>

            <div className="org-field">
              <label>Acronym *</label>
              <input
                type="text"
                placeholder="e.g., ITS"
                maxLength={10}
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                required
              />
            </div>

            <div className="org-field">
              <label>College / Department</label>
              <select
                value={formData.college}
                onChange={(e) => setFormData({ ...formData, college: e.target.value })}
              >
                <option value="College of Information Technology and Computer Studies (CITCS)">
                  CITCS
                </option>
                <option value="College of Business Administration (CBA)">CBA</option>
                <option value="College of Accountancy (COA)">COA</option>
                <option value="College of Teacher Education (CTE)">CTE</option>
                <option value="College of Criminal Justice (CCJ)">CCJ</option>
                <option value="College of Arts and Sciences (CAS)">CAS</option>
                <option value="University-Wide">University-Wide</option>
              </select>
            </div>

            <div className="org-field">
              <label>Target Membership Fee (₱)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g., 30000"
                value={formData.targetAmount}
                onChange={(e) => setFormData({ ...formData, targetAmount: e.target.value })}
              />
            </div>

            <div className="org-field">
              <label>President</label>
              <input
                type="text"
                placeholder="e.g., Juan Dela Cruz"
                value={formData.president}
                onChange={(e) => setFormData({ ...formData, president: e.target.value })}
              />
            </div>

            <div className="org-field">
              <label>Treasurer</label>
              <input
                type="text"
                placeholder="e.g., Maria Santos"
                value={formData.treasurer}
                onChange={(e) => setFormData({ ...formData, treasurer: e.target.value })}
              />
            </div>

            <div className="org-field">
              <label>Faculty Adviser</label>
              <input
                type="text"
                placeholder="e.g., Prof. Reyes"
                value={formData.adviser}
                onChange={(e) => setFormData({ ...formData, adviser: e.target.value })}
              />
            </div>

            <div className="org-field">
              <label>Accreditation Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="Accredited">Accredited</option>
                <option value="Pending">Pending</option>
                <option value="Probationary">Probationary</option>
              </select>
            </div>

            <button type="submit" className="org-submit-btn">
              <Check size={18} /> Save & Sync Organization
            </button>
          </form>
        </div>
      )}

      {/* Directory Table */}
      <div className="org-panel">
        <div className="org-toolbar">
          <div className="org-search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search organization, acronym, college, or treasurer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="org-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Accredited">Accredited</option>
            <option value="Pending">Pending</option>
            <option value="Probationary">Probationary</option>
          </select>
        </div>

        <div className="org-table-wrapper">
          <table className="org-table">
            <thead>
              <tr>
                <th>Acronym</th>
                <th>Organization & College</th>
                <th>Officers & Adviser</th>
                <th>Target Fee</th>
                <th>Collected</th>
                <th>Status</th>
                {canManage && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredOrgs.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 7 : 6} className="org-empty-row">
                    {canManage
                      ? "No organizations registered yet. Click + Register Organization above."
                      : `No organization profile found for "${user?.orgCode}". Ask UPSO or OSA to register it first.`}
                  </td>
                </tr>
              ) : (
                filteredOrgs.map((org) => {
                  const collected = (org.remittances || []).reduce(
                    (sum, r) => sum + Number(r.amount || 0),
                    0
                  );
                  const currentStatus = org.status || "Accredited";

                  return (
                    <tr key={org.id}>
                      {canManage && editingId === org.id ? (
                        <>
                          <td>
                            <input
                              type="text"
                              className="org-inline-input xs"
                              value={editForm.code}
                              onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
                            />
                          </td>
                          <td>
                            <div className="org-edit-stack">
                              <input
                                type="text"
                                className="org-inline-input"
                                value={editForm.name}
                                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                              />
                              <input
                                type="text"
                                className="org-inline-input"
                                value={editForm.college}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, college: e.target.value })
                                }
                              />
                            </div>
                          </td>
                          <td>
                            <div className="org-edit-stack">
                              <input
                                type="text"
                                className="org-inline-input"
                                value={editForm.president}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, president: e.target.value })
                                }
                              />
                              <input
                                type="text"
                                className="org-inline-input"
                                value={editForm.treasurer}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, treasurer: e.target.value })
                                }
                              />
                              <input
                                type="text"
                                className="org-inline-input"
                                value={editForm.adviser}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, adviser: e.target.value })
                                }
                              />
                            </div>
                          </td>
                          <td>
                            <input
                              type="number"
                              className="org-inline-input sm"
                              value={editForm.targetAmount}
                              onChange={(e) =>
                                setEditForm({ ...editForm, targetAmount: e.target.value })
                              }
                            />
                          </td>
                          <td className="font-semibold text-green">{formatPHP(collected)}</td>
                          <td>
                            <select
                              className="org-inline-select"
                              value={editForm.status}
                              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                            >
                              <option value="Accredited">Accredited</option>
                              <option value="Pending">Pending</option>
                              <option value="Probationary">Probationary</option>
                            </select>
                          </td>
                          <td className="org-actions">
                            <button
                              type="button"
                              className="btn-save-sm"
                              onClick={() => saveEdit(org.id)}
                              title="Save"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              type="button"
                              className="btn-cancel-sm"
                              onClick={() => setEditingId(null)}
                              title="Cancel"
                            >
                              <X size={16} />
                            </button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td>
                            <span className="org-badge">{org.code}</span>
                          </td>
                          <td>
                            <div className="font-semibold">{org.name}</div>
                            <small className="text-muted">{org.college || "University-Wide"}</small>
                          </td>
                          <td>
                            <div className="org-officers-list">
                              <span>
                                <strong>Pres:</strong> {org.president || "TBD"}
                              </span>
                              <span>
                                <strong>Treas:</strong> {org.treasurer || "TBD"}
                              </span>
                              <span>
                                <strong>Adv:</strong> {org.adviser || "TBD"}
                              </span>
                            </div>
                          </td>
                          <td className="font-semibold">{formatPHP(org.targetAmount)}</td>
                          <td className="font-semibold text-green">{formatPHP(collected)}</td>
                          <td>
                            <span className={`org-status-pill ${currentStatus.toLowerCase()}`}>
                              {currentStatus}
                            </span>
                          </td>
                          {canManage && (
                            <td className="org-actions">
                              <button
                                type="button"
                                className="btn-edit-sm"
                                onClick={() => startEditing(org)}
                                title="Edit Organization"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="btn-delete-sm"
                                onClick={() => handleDeleteOrg(org.id)}
                                title="Delete Organization"
                              >
                                <Trash2 size={15} />
                              </button>
                            </td>
                          )}
                        </>
                      )}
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