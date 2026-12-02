import React, { useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Scale,
  Banknote,
  Search,
} from "lucide-react";
import "../styles/incomeExpenses.css";
import { filterByUserScope, isUniversityWide } from "../utils/permissions";

const FEES_KEY = "plmun_membership_fees";
const LIQ_KEY = "plmun_liquidations";
const DISB_KEY = "plmun_disbursements";

const readList = (key) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const formatPHP = (n) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(n) || 0);

export default function IncomeExpenses({ currentUser }) {
  const user =
    currentUser ||
    JSON.parse(localStorage.getItem("plmun_current_user") || "null");
  const universityWide = isUniversityWide(user?.role);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [orgFilter, setOrgFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Everything is rebuilt from the other modules' saved data, so this page
  // always matches Membership Fees, Liquidation and Disbursements.
  const { transactions, cashReleased, unliquidated } = useMemo(() => {
    const orgs = filterByUserScope(readList(FEES_KEY), user, "code");
    const liquidations = filterByUserScope(readList(LIQ_KEY), user);
    const disbursements = filterByUserScope(readList(DISB_KEY), user);

    const income = orgs.flatMap((org) =>
      (org.remittances || []).map((r) => ({
        id: `inc-${org.id}-${r.id}`,
        date: r.date,
        type: "Income",
        orgCode: org.code,
        category: "Membership Fee",
        description: `Remittance from ${r.block}`,
        reference: `${r.studentsPaid || 0} students paid`,
        amount: Number(r.amount) || 0,
      }))
    );

    const expenses = liquidations.flatMap((rec) =>
      (rec.expenses || []).map((e) => ({
        id: `exp-${rec.id}-${e.id}`,
        date: e.date,
        type: "Expense",
        orgCode: rec.orgCode,
        category: e.category,
        description: `${e.description} (${rec.eventName})`,
        reference: e.orNumber,
        amount: Number(e.amount) || 0,
      }))
    );

    const released = disbursements
      .filter((d) => d.status === "Released")
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);

    const unliq = liquidations
      .filter((r) => r.status !== "Liquidated")
      .reduce(
        (sum, r) =>
          sum +
          Math.max(
            0,
            (Number(r.cashAdvance) || 0) -
              (r.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0)
          ),
        0
      );

    const all = [...income, ...expenses].sort((a, b) =>
      String(b.date).localeCompare(String(a.date))
    );
    return { transactions: all, cashReleased: released, unliquidated: unliq };
  }, [user]);

  const orgCodes = [...new Set(transactions.map((t) => t.orgCode))].sort();

  const filtered = transactions.filter((t) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      `${t.description} ${t.reference} ${t.category}`.toLowerCase().includes(q);
    return (
      matchesSearch &&
      (typeFilter === "All" || t.type === typeFilter) &&
      (orgFilter === "All" || t.orgCode === orgFilter) &&
      (!dateFrom || t.date >= dateFrom) &&
      (!dateTo || t.date <= dateTo)
    );
  });

  const totalIncome = filtered
    .filter((t) => t.type === "Income")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpenses = filtered
    .filter((t) => t.type === "Expense")
    .reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpenses;

  return (
    <div className="ie-container">
      <div className="ie-header">
        <div>
          <h1>Income &amp; Expenses</h1>
          <p>
            {universityWide
              ? "All organizations: membership fee income and liquidated expenses"
              : `${user?.orgCode || ""} only: membership fee income and liquidated expenses`}
          </p>
        </div>
      </div>

      <div className="ie-kpi-grid">
        <div className="ie-kpi-card">
          <div className="ie-kpi-top">
            <span>Total Income</span>
            <ArrowDownCircle size={20} className="ie-green" />
          </div>
          <h2 className="ie-green">{formatPHP(totalIncome)}</h2>
          <small>Membership fee remittances</small>
        </div>
        <div className="ie-kpi-card">
          <div className="ie-kpi-top">
            <span>Total Expenses</span>
            <ArrowUpCircle size={20} className="ie-red" />
          </div>
          <h2 className="ie-red">{formatPHP(totalExpenses)}</h2>
          <small>Receipts submitted in Liquidation</small>
        </div>
        <div className="ie-kpi-card">
          <div className="ie-kpi-top">
            <span>Net Balance</span>
            <Scale size={20} />
          </div>
          <h2 className={balance < 0 ? "ie-red" : "ie-green"}>
            {formatPHP(balance)}
          </h2>
          <small>Income minus expenses (filtered)</small>
        </div>
        <div className="ie-kpi-card">
          <div className="ie-kpi-top">
            <span>Cash Advances Released</span>
            <Banknote size={20} />
          </div>
          <h2>{formatPHP(cashReleased)}</h2>
          <small>Unliquidated: {formatPHP(unliquidated)}</small>
        </div>
      </div>

      <div className="ie-panel">
        <div className="ie-filters">
          <div className="ie-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search description, O.R. number, category"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="All">All Types</option>
            <option value="Income">Income</option>
            <option value="Expense">Expense</option>
          </select>
          {universityWide && (
            <select value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
              <option value="All">All Organizations</option>
              {orgCodes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} aria-label="From date" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} aria-label="To date" />
        </div>

        <div className="ie-table-wrapper">
          <table className="ie-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Org</th>
                <th>Category</th>
                <th>Description</th>
                <th>Reference</th>
                <th className="ie-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="ie-empty">
                    No transactions yet. Income appears when membership fee
                    remittances are recorded; expenses appear when receipts are
                    added in Liquidation.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.id}>
                    <td>{t.date}</td>
                    <td>
                      <span className={`ie-pill ${t.type === "Income" ? "ie-pill-in" : "ie-pill-out"}`}>
                        {t.type}
                      </span>
                    </td>
                    <td>{t.orgCode}</td>
                    <td>{t.category}</td>
                    <td>{t.description}</td>
                    <td>{t.reference}</td>
                    <td className={`ie-right ie-bold ${t.type === "Income" ? "ie-green" : "ie-red"}`}>
                      {t.type === "Income" ? "+" : "-"}
                      {formatPHP(t.amount)}
                    </td>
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
